"""Find hospital nurse contracts on nurse union websites (PLAN 11, đợt 2, D-128).

Nurse unions publish one page per bargaining unit (a hospital) with its contract and wage scale,
e.g. the Washington State Nurses Association: ``wsna.org/union/<unit>/document-library``. This
crawler reads a union's index of units, each unit's pages, and downloads the contract PDFs most
likely to hold the RN wage scale. Same polite fetcher as the school crawl: robots.txt, a delay
per host, a size limit. No login wall is crossed: pages that need one are simply not reached.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import html as htmllib
import json
import re
import subprocess
import time
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

import httpx

from pay_pipeline.acquisition.http import FetchError, PoliteFetcher
from pay_pipeline.acquisition.policy import CrawlPolicy
from pay_pipeline.catalog.slugs import slugify
from pay_pipeline.discover.crawl import Link, extract_links, same_site
from pay_pipeline.documents.classify import detect_kind

MAX_DOC_BYTES = 40 * 1024 * 1024
DOCS_PER_UNIT = 2


@dataclass(frozen=True)
class Union:
    code: str
    name: str
    state: str
    index_url: str
    unit_pattern: str
    """Regex on a link URL; group 1 is the unit slug."""
    unit_pages: tuple[str, ...] = ("{unit}",)
    """Pages of a unit to read for documents, from the unit URL."""


@dataclass(frozen=True)
class Site:
    """A union site without one page per unit: the crawler walks the site (pages whose link text
    or URL has contract or unit words first) and names each contract's employer from its cover."""

    code: str
    name: str
    state: str
    seeds: tuple[str, ...]
    max_pages: int = 300
    max_docs: int = 80


SITES = (
    Site("mna-ma", "Massachusetts Nurses Association", "MA",
         ("https://www.massnurses.org/", "https://www.massnurses.org/contracts/")),
    Site("mna-mn", "Minnesota Nurses Association", "MN",
         ("https://mnnurses.org/", "https://mnnurses.org/contracts/")),
    Site("ona", "Oregon Nurses Association", "OR", ("https://www.oregonrn.org/",)),
    Site("nysna", "New York State Nurses Association", "NY", ("https://www.nysna.org/",)),
    Site("hpae", "Health Professionals and Allied Employees", "NJ", ("https://www.hpae.org/",)),
    Site("pasnap", "Pennsylvania Association of Staff Nurses and Allied Professionals", "PA",
         ("https://www.pasnap.org/",)),
    Site("mna-mi", "Michigan Nurses Association", "MI", ("https://www.minurses.org/",)),
)  # fmt: skip

PAGE_WORDS = ("contract", "agreement", "bargaining", "unit", "local", "hospital", "medical",
              "health", "wage", "chapter", "facility", "facilities", "members")  # fmt: skip

UNIONS = (
    Union(
        "wsna", "Washington State Nurses Association", "WA", "https://www.wsna.org/union",
        r"^https://www\.wsna\.org/union/([a-z0-9][a-z0-9-]+)/?$",
        ("{unit}", "{unit}/document-library"),
    ),
)  # fmt: skip

GOOD = ("contract", "agreement", "cba", "wage", "scale", "salary", "salaries", "appendix")
WAGE = ("wage", "scale", "salary", "salaries", "pay rates", "rates")
BAD = ("summary", "explainer", "mou", "lou", "letter of", "proposal", "nomination", "form",
       "rules", "staffing", "minutes", "flyer", "newsletter", "bylaws", "consent", "survey",
       "ballot", "presentation", "faq", "petition", "encrypted", "redline", "highlights",
       "handbook", "pledge", "complaint")  # fmt: skip
YEAR = re.compile(r"(20[1-3]\d)")


def _text(link: Link) -> str:
    raw = f"{link.text} {link.url}".replace("%20", " ")
    return re.sub(r"[-_+]+", " ", raw).lower()


def score_doc(link: Link) -> float:
    t = _text(link)
    score = 3.0 * any(w in t for w in GOOD) + 2.0 * any(w in t for w in WAGE)
    score -= 5.0 * sum(1 for w in BAD if re.search(rf"\b{re.escape(w)}", t))
    years = [int(y) for y in YEAR.findall(t)]
    return score + (max(years) - 2020) * 0.2 if years else score


@dataclass
class UnitResult:
    union: str
    state: str
    slug: str
    name: str
    url: str
    status: str = "ok"  # ok | no_documents | error
    candidates: list[str] = field(default_factory=list)
    files: list[dict[str, object]] = field(default_factory=list)


_H1 = re.compile(r"<h1[^>]*>(.*?)</h1>", re.I | re.S)
_TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.I | re.S)


def page_name(html: str) -> str:
    m = _H1.search(html) or _TITLE.search(html)
    if not m:
        return ""
    text = htmllib.unescape(re.sub(r"<[^>]+>", " ", m.group(1)))
    return re.sub(r"\s+", " ", text).strip().split(" | ")[0][:150]


def _is_pdf_link(url: str) -> bool:
    return url.lower().split("?")[0].endswith(".pdf")


def crawl_union(
    union: Union, fetcher: PoliteFetcher, docs: Path, limit: int | None = None
) -> list[UnitResult]:
    index = fetcher.get(union.index_url)
    pattern = re.compile(union.unit_pattern)
    units: dict[str, str] = {}
    for link in extract_links(index.content.decode("utf-8", "replace"), index.final_url):
        m = pattern.match(link.url)
        if m and m.group(1) not in units:
            units[m.group(1)] = link.url.rstrip("/")
    out = []
    for slug, url in list(units.items())[:limit]:
        result = UnitResult(union.code, union.state, slug, "", url)
        links: dict[str, Link] = {}
        try:
            for template in union.unit_pages:
                page = fetcher.get(template.format(unit=url))
                html = page.content.decode("utf-8", "replace")
                result.name = result.name or page_name(html)
                for link in extract_links(html, page.final_url):
                    if _is_pdf_link(link.url):
                        links.setdefault(link.url, link)
        except FetchError as exc:
            result.status = "error"
            result.candidates = [str(exc)[:200]]
            out.append(result)
            continue
        ranked = sorted(links.values(), key=score_doc, reverse=True)
        result.candidates = [f"{score_doc(c):.1f} {c.url}"[:200] for c in ranked[:8]]
        for link in [c for c in ranked if score_doc(c) >= 3][:DOCS_PER_UNIT]:
            try:
                response = fetcher.get(link.url)
            except FetchError:
                continue
            data = response.content
            if detect_kind(data) != "pdf":
                continue
            sha = hashlib.sha256(data).hexdigest()
            name = f"{union.code}-{slug}-{sha[:12]}.pdf"[:120]
            (docs / name).write_bytes(data)
            result.files.append({
                "name": name, "url": link.url, "final_url": response.final_url, "sha256": sha,
                "bytes": len(data), "anchor": link.text[:200],
                "fetched_at": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "content_type": response.headers.get("content-type"),
                "unit": {"union": union.code, "state": union.state, "slug": slug,
                         "name": result.name, "url": url},
            })  # fmt: skip
        if not result.files:
            result.status = "no_documents"
        out.append(result)
    return out


_BETWEEN = re.compile(
    r"(?:by\s+and\s+)?between\s+(?:the\s+)?(.{3,140}?)\s*(?:,?\s*\(?(?:hereinafter|the\s+\"?"
    r"(?:hospital|employer|medical center)).{0,80}?\)?)?\s+and\s+(?:the\s+)?(.{3,140}?)"
    r"(?:\s*(?:,|\(|hereinafter|effective|for the period|\d{4}|$))",
    re.I | re.S,
)
_NURSE_UNION = re.compile(
    r"nurses|association|union|seiu|afl|aft\b|federation|professionals|allied|\bpasnap\b|UNION|"
    r"\bhpae\b|nysna|local\s+\d",
    re.I,
)


_KIND = r"hospital|medical cent(?:er|re)|health(?:care)?|health system|clinic|cent(?:er|re)"
_SMALL = {"of", "and", "the", "at", "for", "in", "on"}


def _tidy(name: str) -> str | None:
    name = re.sub(r"^.*?\bbetween\s+(?:the\s+)?", "", name, flags=re.I)
    name = re.sub(r"^(?:and|&)\s+(?:the\s+)?", "", name, flags=re.I)
    name = re.split(
        r"\s+(?:registered nurses?|rn|bargaining|professional unit|technical unit|"
        r"unit\b|local\s+\d|for the period|effective|"
        r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d)",
        name,
        flags=re.I,
    )[0]
    name = re.sub(r"^(?:nursing contract|collective bargaining agreement|agreement|contract)\s+",
                  "", name, flags=re.I)  # fmt: skip
    name = re.sub(r"\s*\(.*$|,?\s*(inc|llc)\.?$", "", name, flags=re.I).strip(" ,.")
    # "Pullman Regional Hospital Pullman": the town after the name goes.
    m = re.match(rf"(.*\b(?:{_KIND}))\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)$", name, re.I)
    if m and not re.search(_KIND + r"|campus|unit|division|pavilion", m.group(2), re.I):
        name = m.group(1)
    if not (3 <= len(name) <= 90) or not re.search(_KIND, name, re.I):
        return None
    if _NURSE_UNION.search(name):
        return None
    if name.isupper() or name.islower():
        words = name.lower().split(" ")
        name = " ".join(
            w if i and w in _SMALL else re.sub(r"(^|-)[a-z]", lambda c: c.group(0).upper(), w)
            for i, w in enumerate(words)
        )
    return name


_UNION_NAME = re.compile(
    r"health professionals,? and allied employees|aft\s*/\s*afl[\s-]*cio|afl[\s-]*cio|"
    r"(?:\b(?!and\b|&|hospital\b|cent(?:er|re)\b|health\b)[A-Za-z]+\s+){0,3}nurses association|"
    r"pennsylvania association of staff nurses and allied professionals",
    re.I,
)


def employer_from_cover(text: str) -> str | None:
    """The employer named on a contract's cover: "Agreement between Baystate Franklin Medical
    Center and Massachusetts Nurses Association" gives "Baystate Franklin Medical Center". Only
    names of hospitals, health systems, clinics and centers are kept."""
    flat = re.sub(r"\s+", " ", text)[:4000]
    # Union names hold "and" ("Health Professionals and Allied Employees"): one word for them.
    flat = _UNION_NAME.sub("UNION", flat)
    flat = re.sub(r"UNION(?:[\s,/-]*(?:UNION|local\s*\d+))*", "UNION", flat, flags=re.I)
    for m in _BETWEEN.finditer(flat):
        a, b = m.group(1).strip(" ,.:"), m.group(2).strip(" ,.:")
        name = _tidy(b if _NURSE_UNION.search(a) and not _NURSE_UNION.search(b) else a)
        if name:
            return name
    before = _BEFORE_UNION.search(flat)
    return _tidy(before.group(1)) if before else None


_BEFORE_UNION = re.compile(
    r"([A-Z][A-Za-z.&'’ -]{3,90}?(?:hospital|medical center|health(?:care)?|center|clinic))\s+"
    r"(?:and|&)\s+(?:the\s+)?UNION",
    re.I,
)


def _cover_text(path: Path) -> str:
    try:
        out = subprocess.run(  # noqa: S603
            ["pdftotext", "-l", "3", "-enc", "UTF-8", str(path), "-"],  # noqa: S607
            capture_output=True, timeout=60, check=False,
        )  # fmt: skip
    except (OSError, subprocess.SubprocessError):
        return ""
    return out.stdout.decode("utf-8", "replace")


def page_score(link: Link) -> float:
    t = _text(link)
    return 2.0 * any(w in t for w in PAGE_WORDS) - 3.0 * any(
        w in t for w in ("news", "event", "press", "blog", "donate", "store", "login", "calendar")
    )


def crawl_site(site: Site, fetcher: PoliteFetcher, docs: Path) -> list[UnitResult]:
    """Walk a union site, download contract PDFs, name each one's employer from its cover."""
    frontier: list[tuple[float, str]] = [(10.0, u) for u in site.seeds]
    seen = set(site.seeds)
    pdfs: dict[str, Link] = {}
    pages = 0
    home = site.seeds[0]
    while frontier and pages < site.max_pages:
        frontier.sort(key=lambda x: -x[0])
        _, url = frontier.pop(0)
        try:
            page = fetcher.get(url)
        except FetchError:
            continue
        pages += 1
        if "html" not in page.headers.get("content-type", "html"):
            continue
        for link in extract_links(page.content.decode("utf-8", "replace"), page.final_url):
            if _is_pdf_link(link.url):
                pdfs.setdefault(link.url, link)
            elif same_site(link.url, home) and link.url not in seen:
                seen.add(link.url)
                frontier.append((page_score(link), link.url))
    ranked = sorted((c for c in pdfs.values() if score_doc(c) >= 3), key=score_doc, reverse=True)
    by_employer: dict[str, UnitResult] = {}
    tried: list[str] = []
    for link in ranked[: site.max_docs]:
        try:
            response = fetcher.get(link.url)
        except FetchError as exc:
            tried.append(f"lỗi {exc}"[:160] + f" {link.url}"[:200])
            continue
        data = response.content
        if detect_kind(data) != "pdf":
            tried.append(f"không phải PDF {link.url}"[:200])
            continue
        sha = hashlib.sha256(data).hexdigest()
        tmp = docs / f"tmp-{sha[:12]}.pdf"
        tmp.write_bytes(data)
        cover = _cover_text(tmp)
        employer = employer_from_cover(cover)
        if not employer:
            flat = re.sub(r"\s+", " ", cover)[:160]
            tried.append(f"không rõ tên: {link.url} | {flat}"[:400])
            tmp.unlink()
            continue
        tried.append(f"{employer}: {link.url}"[:300])
        slug = slugify(employer)[:80]
        unit = by_employer.setdefault(
            slug, UnitResult(site.code, site.state, slug, employer, link.url)
        )
        if len(unit.files) >= DOCS_PER_UNIT:
            tmp.unlink()
            continue
        name = f"{site.code}-{slug}-{sha[:12]}.pdf"[:120]
        tmp.rename(docs / name)
        unit.files.append({
            "name": name, "url": link.url, "final_url": response.final_url, "sha256": sha,
            "bytes": len(data), "anchor": link.text[:200],
            "fetched_at": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "content_type": response.headers.get("content-type"),
            "unit": {"union": site.code, "state": site.state, "slug": slug, "name": employer,
                     "url": link.url, "union_name": site.name},
        })  # fmt: skip
    results = list(by_employer.values())
    # One line per site, with what each tried PDF turned out to be: to tune the next run.
    head = f"{pages} trang, {len(pdfs)} PDF, {len(ranked)} ứng viên"
    results.append(UnitResult(site.code, site.state, "", "", home, "site_log", [head, *tried]))
    return results


def crawl(
    out: Path,
    user_agent: str,
    *,
    unions: tuple[Union, ...] = UNIONS,
    sites: tuple[Site, ...] = SITES,
    limit: int | None = None,
    only: set[str] | None = None,
    transport: httpx.BaseTransport | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> list[UnitResult]:
    docs = out / "docs"
    docs.mkdir(parents=True, exist_ok=True)
    policy = CrawlPolicy(
        user_agent=user_agent, min_delay_seconds=2.0, max_requests_per_host_per_run=800
    )
    results: list[UnitResult] = []
    for site in sites:
        if only and site.code not in only:
            continue
        with PoliteFetcher(
            policy, transport=transport, sleep=sleep, max_bytes=MAX_DOC_BYTES, max_retries=1
        ) as fetcher:
            try:
                results += crawl_site(site, fetcher, docs)
            except FetchError as exc:
                results.append(UnitResult(site.code, site.state, "", "", site.seeds[0],
                                          "error", [str(exc)[:200]]))  # fmt: skip
    state_files: list[dict[str, Any]] = []
    if only and "state" in only:  # state pay plans (D-130): only when asked for
        from pay_pipeline.nurse import state

        with PoliteFetcher(
            policy, transport=transport, sleep=sleep, max_bytes=MAX_DOC_BYTES, max_retries=1
        ) as fetcher:
            state_files = state.fetch(state.SOURCES, fetcher, docs)
        for f in state_files:
            print(f"{f['state_source']}: {f.get('name') or f.get('error')} {f['url']}")
    for union in unions:
        if only and union.code not in only:
            continue
        with PoliteFetcher(
            policy, transport=transport, sleep=sleep, max_bytes=MAX_DOC_BYTES, max_retries=1
        ) as fetcher:
            try:
                results += crawl_union(union, fetcher, docs, limit)
            except FetchError as exc:
                results.append(UnitResult(union.code, union.state, "", "", union.index_url,
                                          "error", [str(exc)[:200]]))  # fmt: skip
    files = [f for r in results for f in r.files] + [f for f in state_files if "name" in f]
    manifest = {"release_prefix": "docs-nurse", "description": "Hợp đồng y tá (PLAN 11, D-128)",
                "files": files, "failed": []}  # fmt: skip
    (docs / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    (out / "units.json").write_text(
        json.dumps([asdict(r) for r in results], indent=1) + "\n", encoding="utf-8"
    )
    return results
