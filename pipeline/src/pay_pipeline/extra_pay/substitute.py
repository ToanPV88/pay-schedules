"""Substitute teacher pay (PLAN 11, đợt 1, D-127).

Districts print substitute teacher pay as a few lines, rarely as a grid: "Substitute Teacher
Daily Rate (60 credits, AA degree, or higher) .... $150.00", "Certified substitute $120 per day",
"Long-term substitute (after 20 consecutive days) $180/day". This reader takes such rate lines from
the substitute pages of a text PDF: a line (or the heading just above it) names a substitute
teacher, the line holds a money amount and says, or its heading says, per day or per hour.
Lines about other substitute jobs (bus driver, food service, para), teachers covering a class in
their planning period, or sick-leave payouts are left out. Both PDF readers must give the same
lines. Rates per day and per hour become two tables.
"""

from __future__ import annotations

import re
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

from pay_pipeline.documents.classify import school_years
from pay_pipeline.extra_pay import read as sr
from pay_pipeline.pdf_pipeline.read import Line, Word, layout_lines, plumber_lines

SCHEDULE_TYPE = "substitute"
DEFAULT_TITLE = "Substitute teacher pay"
READER_HTML = "substitute-html@1"
DAILY_RANGE = (40.0, 800.0)
HOURLY_RANGE = (10.0, 100.0)

_SUB = re.compile(r"\bsub(stitute)?s?\b|\bsubbing\b", re.I)
_TEACHER = re.compile(
    r"teach|certif|degree|bachelor|master|credential|licen[sc]|long[\s-]?term|"
    r"retired|daily rate|\bday\b|classroom|emergency permit|guest teacher|non[\s-]?degree",
    re.I,
)
_OTHER_JOB = re.compile(
    r"bus|driver|food|cafeteria|nutrition|custod|maintenance|secretar|clerical|clerk|para|"
    r"aide|attendant|nurse|lpn|\brn\b|interpreter|monitor|crossing|grounds|warehouse|"
    r"technician|office|health|summer|tutor|homebound|hospital|mentor|after[\s-]?school|"
    r"suspension|technology|administrat|counsel|instructor|adult|coach|athletic|event|"
    r"assistant|cdl|transportation|support|jobs|nurs|principal|classified",
    re.I,
)
_NOT_RATE = re.compile(
    r"internal|plan(ning)? (period|time)|\bprep\b|period|coverage|\bcover|unused|sick|"
    r"\bleave\b|severance|tuition|mileage|minute|increment|per student|stipend|bonus|incentive|"
    r"reimburse|\bmotion\b|seconded|\bfees?\b|fingerprint|\bcosts?\b|\bcharged?\b|\bcourse\b|\btuition\b",
    re.I,
)
_HOURLY = re.compile(r"\bhour|hourly|/\s*hr\b|\bhr\b", re.I)
_DAILY = re.compile(r"\bday\b|daily|/\s*day|half[\s-]?day|full[\s-]?day|per diem", re.I)
_MONEY = re.compile(r"\$\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?")
_PAID = re.compile(
    r"\s*(are|is|will be|shall be|to be|be)?\s*(paid|compensated)?\s*(at)?\s*"
    r"(the|a)?\s*(daily )?(rate|pay)?\s*(of pay)?\s*(is|of|shall be|will be)?\s*$",
    re.I,
)
_PROSE = re.compile(
    r"\b(is|are|will|shall|receive|based|formula|each|following|taking|dividing|who|which|"
    r"employed|individuals|have|has|when|if|compensated|paid|bonus)\b",
    re.I,
)
# A sentence on a web page ("The daily rate for substitute teachers is $155", "Substitutes earn
# $140"): the amount is a rate, but the words before it are not a label to print (D-129).
_SENTENCE = re.compile(
    r"\b(click|link|please|interested|note|current(ly)?|yes|earns?|starting|starts?|"
    r"description|welcome|apply|our|we|you|the|this|eligible|pays|work)\b|rate for|pay rate|"
    r"rates? of pay|"
    r"compensation for|^for\b",
    re.I,
)


def plain_label(label: str) -> str:
    """A short label for a rate printed inside a sentence."""
    label = re.sub(r"\s+(earn|earns|make|makes|start|starts|starting|starting at)$", "", label)
    if not _SENTENCE.search(label):
        return label
    if re.search(r"long[\s-]?term", label, re.I):
        return "Long-term substitute teacher"
    if re.search(r"retire", label, re.I):
        return "Retired teacher substitute"
    if re.search(r"half[\s-]?day", label, re.I):
        return "Substitute teacher, half day"
    if re.search(r"\bnon[\s-]?certi|\buncerti", label, re.I):
        return "Non-certified substitute teacher"
    if re.search(r"\bcertifi|licensed", label, re.I):
        return "Certified substitute teacher"
    return "Substitute teacher"


_LEADER = re.compile(r"[.…_·]{3,}")
_NUMBERING = re.compile(r"^\s*(\(?[0-9a-zA-Z]{1,3}[.)]|[-•*])\s+")


def _basis(text: str) -> str | None:
    hourly, daily = bool(_HOURLY.search(text)), bool(_DAILY.search(text))
    if hourly and not daily:
        return "hourly"
    if daily and not hourly:
        return "daily"
    return None


def rate_line(text: str, heading: str) -> tuple[str, float, str] | None:
    """(label, amount, basis) when the line is a substitute teacher rate, else None."""
    flat = re.sub(r"\s+", " ", text).strip()
    money = list(_MONEY.finditer(flat))
    if not money:
        return None
    first = money[0]
    amount = float(first.group(1).replace(",", "") + (first.group(2) or ""))
    label = _NUMBERING.sub("", _LEADER.sub(" ", flat[: first.start()])).strip(" :.-–=")
    label = re.sub(r"\s+", " ", label)
    label = re.sub(r"^[^A-Za-z(]+", "", label)  # bullets, "■", leading numbers
    label = _PAID.sub("", label).strip(" :.-–=,") if _PAID.search(label) else label
    if not label or _PROSE.search(label) or len(label.split()) > 12:
        return None
    after = flat[first.end() :]
    if not _SUB.search(f"{label} {heading}") or _OTHER_JOB.search(label) or _NOT_RATE.search(flat):
        return None
    if not _SUB.search(label) and not _TEACHER.search(label):
        return None
    # The basis printed right after the amount wins: "$150.00 ($20.00 an hour)" is per day.
    basis = _basis(after.split("(")[0]) or _basis(label) or _basis(heading)
    if basis is None:
        return None
    lo, hi = HOURLY_RANGE if basis == "hourly" else DAILY_RANGE
    if not lo <= amount <= hi or len(sr._LETTER.findall(label)) < 3:
        return None
    label = plain_label(label)
    if not _SUB.search(label):
        label = f"Substitute: {label}"
    return label[:120], amount, basis


def read_rates(
    pages: list[list[Line]], wanted: list[int], reader: str, doc_year: str | None
) -> list[dict[str, Any]]:
    out = []
    for p in wanted:
        if not 1 <= p <= len(pages):
            continue
        texts = [ln.text for ln in pages[p - 1]]
        page_text = "\n".join(texts)
        found: dict[str, list[tuple[str, float]]] = {"daily": [], "hourly": []}
        heading = ""
        for text in texts:
            if _SUB.search(text) and not _MONEY.search(text):
                heading = re.sub(r"\s+", " ", text).strip()
            got = rate_line(text, heading)
            if got is not None:
                label, amount, basis = got
                if label.lower() not in {x.lower() for x, _ in found[basis]}:
                    found[basis].append((label, amount))
        years = school_years(page_text) or ([doc_year] if doc_year else [])
        for basis, rows in found.items():
            if rows:
                out.append({
                    "reader": reader, "page": p, "title": "", "context": heading[-300:],
                    "school_year": years[0] if years else None, "columns": ["Amount"],
                    "pay_basis": basis,
                    "rows": [{"label": lab, "amounts": [amt]} for lab, amt in rows],
                })  # fmt: skip
    return out


def read_document(
    path: Path, pages: list[int]
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    a, b = layout_lines(path), plumber_lines(path)
    year = sr.document_year(a)
    return read_rates(a, pages, sr.READERS[0], year), read_rates(b, pages, sr.READERS[1], year)


def check(answer: dict[str, Any]) -> list[str]:
    problems = []
    if answer.get("pay_basis") != "daily":
        # Hourly lines near "substitute" are mostly other work (tutoring, summer school, aides).
        problems.append("chỉ đăng mức theo ngày")
    rows = answer["rows"]
    if not rows or len(rows) > 12:
        problems.append(f"{len(rows)} dòng mức lương")
    if not answer.get("school_year"):
        problems.append("không thấy năm học")
    named = [r for r in rows if sr._PERSON.match(r["label"]) and not sr._not_person(r["label"])]
    if named:
        problems.append("danh sách tên cá nhân")
    return problems


def title(answer: dict[str, Any]) -> str:
    return f"{DEFAULT_TITLE} (per {'hour' if answer['pay_basis'] == 'hourly' else 'day'})"


_BLOCK = {"p", "br", "li", "tr", "div", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article",
          "header", "footer", "ul", "ol", "table", "dt", "dd", "blockquote", "hr"}  # fmt: skip
_SKIP = {"script", "style", "noscript", "svg", "template", "head", "nav"}


class _Text(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.lines: list[str] = [""]
        self.skip = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in _SKIP:
            self.skip += 1
        elif tag in _BLOCK:
            self.lines.append("")
        elif tag in {"td", "th"}:
            self.lines[-1] += "   "  # cells of one row stay on one line

    def handle_endtag(self, tag: str) -> None:
        if tag in _SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag in _BLOCK:
            self.lines.append("")

    def handle_data(self, data: str) -> None:
        if not self.skip:
            self.lines[-1] += data


def html_lines(html: str) -> list[Line]:
    """The visible text of a web page as lines: one per paragraph, list item or table row."""
    parser = _Text()
    parser.feed(html)
    out = []
    for text in parser.lines:
        words = text.split()
        if words:
            out.append(Line([Word(w, float(i), float(i + 1)) for i, w in enumerate(words)]))
    return out


def read_html(html: str, fetched_year: str) -> list[dict[str, Any]]:
    """Rate tables of a district web page. A page without a school year printed on it is taken
    as the rates in force on the day it was read (the page says what the district pays now)."""
    out = []
    for t in read_rates([html_lines(html)], [1], READER_HTML, fetched_year):
        # Only a year printed with the rates counts: a web page carries dates of all kinds.
        near = " ".join([t["context"], *(r["label"] for r in t["rows"])])
        out.append({**t, "school_year": (school_years(near) or [fetched_year])[0]})
    return out


def mentions_rates(html: str) -> bool:
    lines = html_lines(html)
    heading = ""
    for ln in lines:
        if _SUB.search(ln.text) and not _MONEY.search(ln.text):
            heading = ln.text
        if rate_line(ln.text, heading) is not None:
            return True
    return False
