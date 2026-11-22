"""Nurse pay of state governments: the RN classes of each state's civil-service pay plan (D-130).

A state employs registered nurses in its psychiatric hospitals, prisons, veterans homes and health
departments. Its pay plan (one document or page per state, published by the state personnel
office) gives each job class a salary range. This module downloads the configured documents and
reads the minimum and maximum of every registered-nurse class. Pay of nurses in private
hospitals is not here: these are state employees only.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from pay_pipeline.acquisition.http import FetchError, PoliteFetcher
from pay_pipeline.documents.classify import detect_kind
from pay_pipeline.pdf_pipeline.read import layout_lines


@dataclass(frozen=True)
class StateSource:
    code: str
    state: str
    name: str
    """The employer, as the page will show it ("State of Minnesota")."""
    urls: tuple[str, ...]
    basis: str
    """annual, monthly or hourly: what the amounts read from the document are."""
    pick: tuple[int, int] = (0, 1)
    """Which amounts of a class line are the minimum and the maximum (counted from 0)."""
    grades: int | None = None
    """Graded plans: the index in `urls` of the pay grade table. The other documents then list
    classes with their grade at the end of the line ("Registered Nurse 36")."""
    grade_first: bool = False
    """The class list prints code, grade, title, unit ("02020 30 Registered Nurse 011")."""


SOURCES = (
    StateSource("mn", "MN", "State of Minnesota", (
        "https://mn.gov/mmb-stat/hr-toolbox/002-class-and-compensation/003-compensation/"
        "current-class-and-salary-range-report.pdf",), "annual", (4, 5)),
    StateSource("md", "MD", "State of Maryland", (
        "https://dbm.maryland.gov/employees/Documents/SalaryPlan/"
        "Title_Rate_July_1_2026_Accessible.pdf",), "annual"),
    StateSource("ca", "CA", "State of California", (
        "https://www.calhr.ca.gov/ps_sec_15/",),
        "monthly"),
    StateSource("tx", "TX", "State of Texas", (
        "https://hr.sao.texas.gov/Compensation/JobDescriptions/1752.pdf",
        "https://hr.sao.texas.gov/Compensation/JobDescriptions/1755.pdf",
        "https://hr.sao.texas.gov/Compensation/JobDescriptions/1773.pdf"), "annual"),
    StateSource("ne", "NE", "State of Nebraska", (
        "https://das.nebraska.gov/personnel/docs/NE_DAS_Personnel_Classification_and_"
        "Compensation-Classification_and_Pay_Plan_07_01_2026.pdf",), "hourly", (0, -1)),
    StateSource("de", "DE", "State of Delaware", (
        "https://dhr.delaware.gov/classcomp/pay-tables/fy27/071226/smv-rn.shtml",
        "https://dhr.delaware.gov/classcomp/pay-tables/fy27/071226/AnnualSMV37.5.json"),
        "annual", (0, 2)),
    StateSource("ga", "GA", "State of Georgia", (
        "https://doas.ga.gov/sites/default/files/2026-05/"
        "Job%20Code%20Catalog%20-%20Healthcare%20-%20May%202026.pdf",), "annual", (0, 2)),
    StateSource("ks", "KS", "State of Kansas", (
        "https://admin.ks.gov/media/cms/ED_26606_0fad50b870d14.pdf",
        "https://admin.ks.gov/media/cms/Registered_Nurse_591857c82ecda.pdf"),
        "hourly", (0, -1), grades=0),
    StateSource("ia", "IA", "State of Iowa", (
        "https://das.iowa.gov/media/5720/download",
        "https://das.iowa.gov/media/5575/download"),
        "annual", (0, 1), grades=0, grade_first=True),
    StateSource("wa", "WA", "State of Washington", tuple(
        "https://ofm.wa.gov/state-human-resources/compensation-job-classes/ClassifiedJobListing/"
        f"SalaryRange/{n}" for n in (727, 157, 156)), "annual", (0, -1)),
)  # fmt: skip


def fetch(
    sources: tuple[StateSource, ...], fetcher: PoliteFetcher, docs: Path
) -> list[dict[str, Any]]:
    """Download every document of every source. Returns manifest entries; a failed URL is
    recorded with its error instead of a file."""
    files: list[dict[str, Any]] = []
    for s in sources:
        for i, url in enumerate(s.urls, 1):
            entry: dict[str, Any] = {"url": url, "state_source": s.code, "state": s.state}
            try:
                response = fetcher.get(url)
            except FetchError as exc:
                files.append({**entry, "error": str(exc)[:200]})
                continue
            data = response.content
            ctype = response.headers.get("content-type") or ""
            if detect_kind(data) == "pdf":
                ext = "pdf"
            elif url.endswith(".json") or "json" in ctype:
                ext = "json"
            else:
                ext = "html"
            name = f"state-{s.code}-{i}.{ext}"
            (docs / name).write_bytes(data)
            files.append({
                **entry, "name": name, "final_url": response.final_url,
                "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data),
                "fetched_at": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "content_type": ctype,
            })  # fmt: skip
    return files


def text_lines(path: Path) -> list[str]:
    """The text of a document, one printed line per item (PDF: pdftotext -layout)."""
    if path.suffix == ".pdf":
        return [line.text for page in layout_lines(path) for line in page]
    if path.suffix == ".json":
        return json_lines(path.read_text(encoding="utf-8", errors="replace"))
    from pay_pipeline.extra_pay.substitute import html_lines

    html = path.read_text(encoding="utf-8", errors="replace")
    return [line.text for line in html_lines(html)]


_AMOUNT = re.compile(r"\$?\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,6})?|\d+\.\d{2,6}|\d{4,6})(?![\d,])")


def json_lines(text: str) -> list[str]:
    """A JSON table (Delaware): one line per record, numbers written as dollar amounts."""
    import json

    def cell(v: Any) -> str:
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            return f"${v:,.2f}" if isinstance(v, float) and v != int(v) else f"${int(v):,}"
        return str(v).strip()

    try:
        data = json.loads(text)
    except ValueError:
        return []
    if isinstance(data, dict):
        data = next((v for v in data.values() if isinstance(v, list)), [])
    out = []
    for rec in data if isinstance(data, list) else []:
        if isinstance(rec, dict):
            values = [v for k, v in rec.items() if k.lower() not in {"market", "category", "group"}]
        else:
            values = rec if isinstance(rec, list) else [rec]
        out.append(" ".join(cell(v) for v in values))
    return out


_RN = re.compile(
    r"registered nurse|\bnurse\s+(?:[1-6]|I{1,3}|IV|V|VI)\b|public health nurse|psychiatric nurse|"
    r"\bnurse (?:practitioner|consultant|supervisor|manager|educator|clinician|specialist|"
    r"surveyor|evaluator|anesthetist|administrator|coordinator|epidemiologist)|"
    r"\bnursing (?:supervisor|director|administrator|manager|coordinator|consultant)|"
    r"^nurse$|^nurse (?:senior|sr|lead|staff)\b|\bnurse(?:\s+(?:[1-6]|I{1,3}|IV|V|VI))?$",
    re.I,
)
_NOT_RN = re.compile(
    r"practical|vocational|\blpn|\blvn|\baides?\b|assistant\b|technician|\btechs?\b|attendant|"
    r"board of nursing|student|trainee\b|\bcna\b",
    re.I,
)
_SENTENCE_WORDS = re.compile(r"\b(or position|equivalent|experience|lower[\s-]level)\b", re.I)
_MONEY = re.compile(r"\$\s?\d[\d,]*(?:\.\d+)?|\b\d{1,3}(?:,\d{3})+(?:\.\d+)?|\b\d+\.\d{2,6}\b")
_ROMAN = re.compile(r"^(?:I{1,3}|IV|V|VI{0,3}|IX|X)$")
_STOP_WORDS = {"exempt", "nonexempt", "non-exempt", "-", "–", "|"}
_LIMITS = {"annual": (25_000, 450_000), "monthly": (2_000, 40_000), "hourly": (12, 220)}
MIN_CLASSES = 2


def amounts(text: str) -> list[float]:
    return [
        float(m.group().replace("$", "").replace(",", "").strip()) for m in _MONEY.finditer(text)
    ]


def class_title(prefix: str) -> str:
    """The class title of a pay plan line, without its code, grade and other columns."""
    text = re.sub(r"-\d{3,}\b.*$", "", prefix)  # "REGISTERED NURSE-6017 G SS STD" (Maryland)
    words = text.replace("|", " ").split()
    while words and re.search(r"\d", words[0]):
        words.pop(0)  # the class code before the title
    title: list[str] = []
    for w in words:
        plain = w.strip(",;:")
        short_code = plain.isupper() and plain.isalpha() and len(plain) <= 3
        if (re.search(r"\d", plain) and not re.fullmatch(r"\(?[1-6]\)?", plain)) or (
            plain.lower() in _STOP_WORDS
            or (short_code and not _ROMAN.match(plain) and plain not in {"RN", "SR"} and title)
        ):
            break
        title.append(w)
    return tidy(" ".join(title).strip(" ,-–"))


def tidy(title: str) -> str:
    if title != title.upper():
        return title
    out = []
    for w in title.split():
        core = w.strip("(),")
        if _ROMAN.match(core) or core in {"RN", "APRN", "DHS", "DOC"}:
            out.append(w)
        else:
            out.append(w.lower().title() if not w.startswith("(") else "(" + w[1:].lower().title())
    return " ".join(out).replace(" Of ", " of ").replace(" And ", " and ")


def is_rn_class(title: str) -> bool:
    return bool(_RN.search(title)) and not _NOT_RN.search(title)


_MONTHS = ("january", "february", "march", "april", "may", "june", "july", "august",
           "september", "october", "november", "december")  # fmt: skip
_DATE_NEAR = re.compile(
    r"(?:effective|as of|revised|updated|rev\.?|pay plan\s*\()\s*:?\s*(?:date\s*:?\s*)?"
    r"(?:(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2}\b)|(\d{4})-(\d{2})-(\d{2})|"
    r"(" + "|".join(_MONTHS) + r")\s+(\d{1,2}),?\s+(\d{4}))",
    re.I,
)


def effective_date(lines: list[str], url: str) -> str | None:
    """The latest effective / as-of / revised date printed near the top of the document."""
    found: list[str] = []
    for text in [*lines[:400], url.replace("_", " ")]:
        for m in _DATE_NEAR.finditer(text):
            g = m.groups()
            if g[2]:
                y, mo, d = int(g[2]), int(g[0]), int(g[1])
                y += 2000 if y < 100 else 0
            elif g[3]:
                y, mo, d = int(g[3]), int(g[4]), int(g[5])
            else:
                y, mo, d = int(g[8]), _MONTHS.index(g[6].lower()) + 1, int(g[7])
            if 1 <= mo <= 12 and 1 <= d <= 31 and 2000 <= y <= 2100:
                found.append(f"{y:04d}-{mo:02d}-{d:02d}")
    if not found:  # "July 1 2026" in a file name
        named = re.search(r"(" + "|".join(_MONTHS) + r")[ _-]+(\d{1,2})[ _,-]+(20\d\d)", url, re.I)
        if named:
            month = _MONTHS.index(named[1].lower()) + 1
            found.append(f"{named[3]}-{month:02d}-{int(named[2]):02d}")
    return max(found) if found else None


def read_lines(lines: list[str], source: StateSource) -> list[dict[str, Any]]:
    """RN classes of one document: title, minimum and maximum (in the source's basis)."""
    out: list[dict[str, Any]] = []
    i = 0
    while i < len(lines):
        text = lines[i]
        first = _MONEY.search(text)
        prefix = text[: first.start()] if first else text
        title = class_title(prefix)
        # A class title starts the line and is short; a sentence that mentions a class
        # ("experience as a Registered Nurse (HCP073)") is not one.
        if (
            not title
            or title[0].islower()
            or len(title.split()) > 8
            or _SENTENCE_WORDS.search(prefix)
            or not is_rn_class(title)
        ):
            i += 1
            continue
        values = amounts(text[first.start() :]) if first else []
        if len(values) >= 2:
            out.append(_row(title, values, source))
            i += 1
            continue
        # The amounts on the next lines (California: one line per alternate range, "A $..").
        j = i + 1
        ranges: list[tuple[str, list[float]]] = []
        while j < len(lines) and j <= i + 8:
            nxt = lines[j].strip()
            m = re.match(r"^(?:Annual\s+|([A-Z])\s+)?(\$?[\d,]+(?:\.\d+)?\s.*)$", nxt)
            if not m or len(amounts(m[2])) < 2:
                if ranges:
                    break
                j += 1
                continue
            ranges.append((m[1] or "", amounts(m[2])))
            j += 1
        for letter, vals in ranges:
            label = f"{title}, range {letter}" if letter and len(ranges) > 1 else title
            out.append(_row(label, vals, source))
        i = j if ranges else i + 1
    return out


def _row(title: str, values: list[float], source: StateSource) -> dict[str, Any]:
    lo, hi = source.pick
    low = values[lo] if -len(values) <= lo < len(values) else 0.0
    high = values[hi] if -len(values) <= hi < len(values) else 0.0
    return {"title": title, "min": low, "max": high}


def check(rows: list[dict[str, Any]], basis: str) -> list[str]:
    low, high = _LIMITS[basis]
    problems = []
    for r in rows:
        if not (low <= r["min"] <= high and low <= r["max"] <= high):
            problems.append(f"{r['title']}: {r['min']}–{r['max']} ngoài khoảng {basis}")
        elif r["max"] < r["min"] or r["max"] > r["min"] * 3.5:
            problems.append(f"{r['title']}: tối thiểu {r['min']} / tối đa {r['max']} lạ")
    return problems


def grade_table(lines: list[str], source: StateSource) -> dict[str, tuple[float, float]]:
    """Grade -> (minimum, maximum) of a pay grade table: lines "42 39.25 40.24 ... 74.46"."""
    out: dict[str, tuple[float, float]] = {}
    for text in lines:
        # "42 39.25 40.24 ..." or, with the pay plan first, "014 30 $61,256.00 $90,688.00 ...".
        m = re.match(r"^\s*(?:\d{3}\s+(?=\d{1,3}\s+\$))?([A-Z]?\d{1,3}[A-Z]?)\s+(\$?\d.*)$", text)
        if not m or m[1] in out:
            continue
        values = amounts(m[2])
        if len(values) >= 2:
            r = _row("", values, source)
            out[m[1]] = (r["min"], r["max"])
    return out


def read_graded(
    lines: list[str], grades: dict[str, tuple[float, float]], grade_first: bool = False
) -> list[dict[str, Any]]:
    """RN classes of a class list whose lines end with the pay grade (or, with ``grade_first``,
    print code, grade, title and unit)."""
    out = []
    for text in lines:
        if grade_first:
            g = re.match(r"^\s*\d{4,5}\s+(\d{1,3})\s+([A-Za-z].*?)\s+\d{3}\s*$", text)
            m = (g[2], g[1]) if g else None
        else:
            e = re.match(r"^(.*\S)\s+([A-Z]?\d{1,3}[A-Z]?)\s*$", text)
            m = (e[1], e[2]) if e else None
        if not m or m[1] not in grades:
            continue
        title = class_title(m[0])
        if title and is_rn_class(title):
            low, high = grades[m[1]]
            out.append({"title": title, "min": low, "max": high})
    return out


def read_source(source: StateSource, docs: Path, entries: list[dict[str, Any]]) -> dict[str, Any]:
    """Every class of one state's documents, with the checks that decide whether it is shown."""
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    dates: list[str] = []
    used: list[dict[str, Any]] = []
    grades: dict[str, tuple[float, float]] = {}
    grade_entry: dict[str, Any] | None = None
    if source.grades is not None:
        grade_url = source.urls[source.grades]
        grade_entry = next((e for e in entries if e["url"] == grade_url), None)
        if grade_entry is None:
            return {"source": source, "rows": [], "effective": None,
                    "problems": ["thiếu bảng bậc lương"]}  # fmt: skip
        lines = text_lines(docs / grade_entry["name"])
        grades = grade_table(lines, source)
        date = effective_date(lines, grade_url)
        if date:
            dates.append(date)
    for e in entries:
        if e is grade_entry:
            continue
        lines = text_lines(docs / e["name"])
        if grade_entry is None:
            date = effective_date(lines, e["url"])
            if date:
                dates.append(date)
        found = (
            read_graded(lines, grades, source.grade_first)
            if grade_entry
            else read_lines(lines, source)
        )
        for r in found:
            key = r["title"].lower()
            if key in seen:
                continue  # the same class again (an hourly copy of the table, another unit)
            seen.add(key)
            rows.append({**r, "entry": grade_entry or e})
        used.append(e)
    problems = check(rows, source.basis)
    effective = max(dates) if dates else None
    if effective is None:
        problems.append("không thấy ngày hiệu lực")
    elif effective < "2025-01-01":
        problems.append(f"ngày hiệu lực cũ: {effective}")
    if len(rows) < MIN_CLASSES:
        problems.append(f"chỉ {len(rows)} ngạch y tá")
    return {"source": source, "rows": rows, "effective": effective, "problems": problems}


def build(
    docs: Path, manifest: Path, release_tag: str, sources: tuple[StateSource, ...] = SOURCES
) -> tuple[list[str], list[str]]:
    """SQL for the states whose documents pass every check, and a report line per state. A state
    that fails keeps whatever it had before (nothing is deleted for it)."""
    import json

    from pay_pipeline.catalog.d1sql import batched_insert

    files = [f for f in json.loads(manifest.read_text()).get("files", []) if "state_source" in f]
    sql: list[str] = []
    report: list[str] = []
    for s in sources:
        entries = [f for f in files if f["state_source"] == s.code and (docs / f["name"]).exists()]
        if not entries:
            continue
        result = read_source(s, docs, entries)
        names = ", ".join(r["title"] for r in result["rows"])
        if result["problems"]:
            report.append(f"- {s.state}: bỏ — {'; '.join(result['problems'][:4])} ({names})")
            continue
        report.append(f"- {s.state}: {len(result['rows'])} ngạch, {result['effective']}: {names}")
        sql.append(f"DELETE FROM state_nurse_classes WHERE state = '{s.state}'")
        sql += batched_insert(
            "INSERT INTO state_nurse_classes (state, employer, position, class_title, pay_basis,"
            " min_cents, max_cents, effective, source_url, source_sha256, release_tag,"
            " asset_name, fetched_at)",
            [
                (s.state, s.name, k, r["title"], s.basis, round(r["min"] * 100),
                 round(r["max"] * 100), result["effective"], r["entry"]["url"],
                 r["entry"]["sha256"], release_tag, r["entry"]["name"], r["entry"]["fetched_at"])
                for k, r in enumerate(result["rows"], 1)
            ],
        )  # fmt: skip
    return sql, report
