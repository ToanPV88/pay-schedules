"""Intake of a researcher-provided list of pay-document links (e.g. from Gemini) (D-166).

Input is one CSV with the columns in :data:`COLUMNS`. Output is (1) a source manifest that the
existing ``pay-pipeline fetch-sources`` workflow downloads through ``PoliteFetcher`` (robots.txt,
rate limit, SHA-256, GitHub Release), (2) ``targets.json`` linking each URL to its employers and
occupations (the future ``employer_document_candidates`` rows, method ``seed``), and (3) a list of
skipped rows with the reason. Nothing here touches the network and no URL is invented: a row is kept
only if the provider listed it and it passes the rules (AGENTS.md §2.1, §3).
"""

from __future__ import annotations

import csv
import hashlib
import io
import re
from collections import defaultdict
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlsplit

COLUMNS = (
    "employer_name",
    "state",
    "employer_type",
    "occupation",
    "document_type",
    "url",
    "landing_page_url",
    "document_title",
    "effective_date_or_fiscal_year",
    "file_format",
    "pay_basis_seen",
    "hours_basis_text",
    "shared_url",
    "employer_note",
    "notes",
)

KEEP_TYPES = frozenset({"PAY_PLAN", "CBA_MOU", "UNION_WAGE_PAGE", "BUDGET_APPENDIX"})
OCCUPATIONS = {
    "police": ("police",),
    "fire": ("firefighters",),
    "police_and_fire": ("police", "firefighters"),
}
PAY_BASES = frozenset(
    {
        "hourly",
        "weekly",
        "biweekly",
        "semimonthly",
        "monthly",
        "annual",
        "mixed",
        "daily",
        "stipend",
    }
)

# Aggregators, job boards and social sites are never a source (the prompt forbids them too).
BLOCKED_HOSTS = (
    "glassdoor.",
    "indeed.",
    "salary.com",
    "payscale.",
    "ziprecruiter.",
    "simplyhired.",
    "governmentjobs.com",
    "linkedin.com",
    "reddit.com",
    "facebook.com",
    "wikipedia.org",
)

_US_STATES = frozenset(
    [
        "AL",
        "AK",
        "AZ",
        "AR",
        "CA",
        "CO",
        "CT",
        "DE",
        "DC",
        "FL",
        "GA",
        "HI",
        "ID",
        "IL",
        "IN",
        "IA",
        "KS",
        "KY",
        "LA",
        "ME",
        "MD",
        "MA",
        "MI",
        "MN",
        "MS",
        "MO",
        "MT",
        "NE",
        "NV",
        "NH",
        "NJ",
        "NM",
        "NY",
        "NC",
        "ND",
        "OH",
        "OK",
        "OR",
        "PA",
        "RI",
        "SC",
        "SD",
        "TN",
        "TX",
        "UT",
        "VT",
        "VA",
        "WA",
        "WV",
        "WI",
        "WY",
    ]
)
_EXTENSIONS = {"pdf", "xlsx", "xls", "docx", "doc", "csv", "html"}


@dataclass(frozen=True)
class Skipped:
    line: int
    employer: str
    url: str
    reason: str


@dataclass(frozen=True)
class SeedRow:
    line: int
    employer: str
    state: str
    employer_type: str
    occupations: tuple[str, ...]
    document_type: str
    url: str
    landing_page: str
    title: str
    effective: str
    file_format: str
    pay_basis: str
    hours_text: str
    shared: bool
    note: str


def employer_slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def _blocked(host: str) -> bool:
    return any(b in host for b in BLOCKED_HOSTS)


def _validate(line: int, rec: dict[str, str]) -> SeedRow | Skipped:
    employer = rec["employer_name"].strip()
    url = rec["url"].strip()

    def skip(reason: str) -> Skipped:
        return Skipped(line, employer, url, reason)

    doc_type = rec["document_type"].strip().upper()
    if doc_type not in KEEP_TYPES:
        return skip(f"document_type {doc_type or '(empty)'}")
    state = rec["state"].strip().upper()
    if state not in _US_STATES:
        return skip(f"state {state or '(empty)'}")
    occ = OCCUPATIONS.get(rec["occupation"].strip().lower())
    if occ is None:
        return skip(f"occupation {rec['occupation'].strip() or '(empty)'}")
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.netloc:
        return skip("not an https URL")
    if _blocked(parts.netloc.lower()):
        return skip("aggregator, job board or social host")
    if not employer:
        return skip("employer_name empty")
    basis = rec["pay_basis_seen"].strip().lower()
    return SeedRow(
        line=line,
        employer=employer,
        state=state,
        employer_type=rec["employer_type"].strip().lower(),
        occupations=occ,
        document_type=doc_type,
        url=url,
        landing_page=rec["landing_page_url"].strip(),
        title=rec["document_title"].strip(),
        effective=rec["effective_date_or_fiscal_year"].strip(),
        file_format=rec["file_format"].strip().lower(),
        pay_basis=basis if basis in PAY_BASES else "",
        hours_text=rec["hours_basis_text"].strip(),
        shared=rec["shared_url"].strip().upper() == "YES",
        note=rec["notes"].strip(),
    )


def parse_csv(text: str) -> tuple[list[SeedRow], list[Skipped]]:
    reader = csv.DictReader(io.StringIO(text.strip()))
    missing = [c for c in COLUMNS if c not in (reader.fieldnames or [])]
    if missing:
        raise ValueError(f"Thiếu cột: {', '.join(missing)}")
    rows: list[SeedRow] = []
    skipped: list[Skipped] = []
    seen: set[tuple[str, str, tuple[str, ...]]] = set()
    for i, rec in enumerate(reader, start=2):
        rec = {c: (rec.get(c) or "") for c in COLUMNS}
        result = _validate(i, rec)
        if isinstance(result, Skipped):
            skipped.append(result)
            continue
        key = (result.state + "/" + employer_slug(result.employer), result.url, result.occupations)
        if key in seen:
            skipped.append(Skipped(i, result.employer, result.url, "duplicate row"))
            continue
        seen.add(key)
        rows.append(result)
    return rows, skipped


def _file_name(row: SeedRow) -> str:
    ext = row.file_format if row.file_format in _EXTENSIONS else ""
    if not ext:
        suffix = urlsplit(row.url).path.rsplit(".", 1)[-1].lower()
        ext = suffix if suffix in _EXTENSIONS else "html"
    digest = hashlib.sha256(row.url.encode()).hexdigest()[:10]
    return f"{row.state.lower()}-{employer_slug(row.employer)[:40]}-{digest}.{ext}"


def build_outputs(
    rows: list[SeedRow], release_prefix: str, description: str
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Return (fetch-sources manifest, targets: one entry per URL with employers, occupations)."""
    by_url: dict[str, list[SeedRow]] = defaultdict(list)
    for row in rows:
        by_url[row.url].append(row)
    files: list[dict[str, Any]] = []
    targets: list[dict[str, Any]] = []
    names: set[str] = set()
    for url, group in by_url.items():
        first = group[0]
        name = _file_name(first)
        if name in names:  # same employer and extension hash collision is practically impossible
            raise ValueError(f"Tên tệp trùng: {name}")
        names.add(name)
        # Optional: a missing file must not abort the batch; the report lists what failed.
        files.append({"name": name, "url": url, "optional": True, "note": first.document_type})
        targets.append(
            {
                "file": name,
                "url": url,
                "shared": len(group) > 1 or any(r.shared for r in group),
                "document_type": first.document_type,
                "employers": sorted({f"{r.state}/{employer_slug(r.employer)}" for r in group}),
                "occupations": sorted({o for r in group for o in r.occupations}),
                "effective": first.effective,
                "pay_basis_seen": first.pay_basis,
                "hours_basis_text": first.hours_text,
                "method": "seed",
            }
        )
    manifest = {"release_prefix": release_prefix, "description": description, "files": files}
    return manifest, {"targets": targets}


def skipped_csv(skipped: list[Skipped]) -> str:
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["line", "employer", "url", "reason"])
    for s in skipped:
        writer.writerow([s.line, s.employer, s.url, s.reason])
    return out.getvalue()
