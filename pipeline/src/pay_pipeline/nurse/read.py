"""Read RN hourly wage scales from nurse contracts (PLAN 11, đợt 2, D-128).

A nurse wage scale is a grid: rows are steps of experience ("Base", "Step 1", "1", "2 years",
"Year 14"), columns are the dates the rates take effect (or nurse levels), cells are hourly rates
("$52.12"). This reader finds runs of such rows on a page, places the rates in columns by their
x-position, and takes the column headers from the lines above. Both PDF readers (pdftotext layout
and pdfplumber words) must give the same rows and rates. A table is kept only when every rate is
an hourly rate ($20–$200), every row has a rate in every column, and rates do not fall as steps
rise. The page shows the table as printed; nothing is converted to annual pay here.
"""

from __future__ import annotations

import re
import statistics
from dataclasses import dataclass
from itertools import pairwise
from pathlib import Path
from typing import Any

from pay_pipeline.pdf_pipeline.read import Line, Word, layout_lines, plumber_lines

READERS = ("nurse-layout@1", "nurse-plumber@1")
RATE_RANGE = (20.0, 200.0)
MIN_ROWS = 8
MAX_COLUMNS = 10

_STEP = re.compile(
    r"^(?:base(?: starting)?(?: rate)?|start(?:ing)?|entry|hire|new grad(?:uate)?|"
    r"(?:step|level|year|yr)s?\s*\d{1,2}\+?|"
    r"\d{1,2}\s*(?:\+|-\s*\d{1,2}\+?|[-–]|years?|yrs?|year\+|st|nd|rd|th)?(?:\s*(?:years?|yrs?))?|"
    r"[ivx]{1,4}|top|max(?:imum)?|staff|minimum)$",
    re.I,
)
_RATE = re.compile(r"^\$?(\d{2,3}\.\d{2})$")
_DOLLAR = re.compile(r"^\$$")
_PERCENT = re.compile(r"^[+(]?\d{1,2}(\.\d{1,2})?%\)?$|^n/?a$", re.I)


def _step_label(text: str) -> bool:
    """A step label ("Base", "Step 3", "2 years"), or two side by side ("Step 12 Year 12")."""
    if _STEP.match(text):
        return True
    parts = text.split(" ")
    return any(
        _STEP.match(" ".join(parts[:i])) and _STEP.match(" ".join(parts[i:]))
        for i in range(1, len(parts))
    )


def _merge_split(words: list[Word]) -> list[Word]:
    """ "$82." "16" printed apart is one rate."""
    out: list[Word] = []
    for w in words:
        if out and re.fullmatch(r"\$?\d{2,3}\.", out[-1].text) and re.fullmatch(r"\d{2}", w.text):
            out[-1] = Word(out[-1].text + w.text, out[-1].x0, w.x1)
        else:
            out.append(w)
    return out


@dataclass
class StepRow:
    label: str
    rates: list[tuple[float, float]]  # (x centre, value)
    index: int


def parse_row(line: Line, index: int) -> StepRow | None:
    """A step label then only hourly rates (a lone "$" may stand before a rate)."""
    words = [w for w in line.words if not _DOLLAR.match(w.text) and not _PERCENT.match(w.text)]
    words = _merge_split(words)
    label: list[Word] = []
    rates: list[tuple[float, float]] = []
    for w in words:
        m = _RATE.match(w.text.replace(",", ""))
        if m:
            rates.append(((w.x0 + w.x1) / 2, float(m.group(1))))
        elif rates:
            return None  # a word after the rates: another table beside this one, or a note
        else:
            label.append(w)
    text = re.sub(r"\s+", " ", " ".join(w.text for w in label)).strip(" .:-–")
    if not rates or not _step_label(text):
        return None
    if not all(RATE_RANGE[0] <= v <= RATE_RANGE[1] for _, v in rates):
        return None
    return StepRow(text, rates, index)


def _columns(rows: list[StepRow]) -> list[float] | None:
    counts = [len(r.rates) for r in rows]
    k = statistics.mode(counts)
    if k > MAX_COLUMNS or sum(c != k for c in counts) > 0:
        return None
    return [statistics.median(r.rates[j][0] for r in rows) for j in range(k)]


_DATE = re.compile(
    r"\b(\d{1,2})[/.](\d{1,2})[/.](\d{2}|\d{4})\b|"
    r"\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b",
    re.I,
)
_MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]


def header_date(text: str) -> str | None:
    """The effective date in a column header, ISO: "7/1/26" -> "2026-07-01"."""
    m = _DATE.search(text)
    if not m:
        return None
    if m.group(1):
        month, day, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
    else:
        month = _MONTHS.index(m.group(4).lower()[:3]) + 1
        day, year = int(m.group(5)), int(m.group(6))
    year = year + 2000 if year < 100 else year
    if not (1 <= month <= 12 and 1 <= day <= 31 and 2015 <= year <= 2035):
        return None
    return f"{year:04d}-{month:02d}-{day:02d}"


def column_label(text: str) -> str:
    """What a column header says, short: its effective date, "Upon ratification", "Current",
    or the header itself when it is short (a nurse level: "RN II")."""
    date = header_date(text)
    if date:
        y, m, d = date.split("-")
        return f"Effective {int(m)}/{int(d)}/{y}"
    low = text.lower()
    if "ratification" in low:
        return "Upon ratification"
    if re.search(r"\bcurrent\b", low):
        return "Current"
    words = text.split()
    if 0 < len(words) <= 4 and re.search(r"[A-Za-z0-9]", text):
        return text
    return ""


def _header(lines: list[Line], start: int, centres: list[float], width: float) -> list[str]:
    """Words of up to six lines above the first row that sit over a column, joined per column."""
    gaps = [b - a for a, b in pairwise(centres)]
    reach = min([width, *(g / 2 for g in gaps)])
    parts: list[list[str]] = [[] for _ in centres]
    for line in reversed(lines[max(0, start - 6) : start]):
        placed = False
        if any(_RATE.match(w.text.replace(",", "")) for w in line.words):
            break  # a line of rates above: the end of another table, not a header
        for w in line.words:
            c = (w.x0 + w.x1) / 2
            j = min(range(len(centres)), key=lambda k: abs(centres[k] - c))
            if abs(centres[j] - c) <= reach:
                parts[j].insert(0, w.text)
                placed = True
        if not placed and any(parts):
            break
    return [column_label(re.sub(r"\s+", " ", " ".join(p)).strip()) for p in parts]


_HEAD_TOKEN = re.compile(_DATE.pattern + r"|\bratification\b|\bcurrent\b", re.I)


def context_columns(context: str, k: int) -> list[str] | None:
    """Column labels from the dates printed in the lines just above the table, in order, when
    there are exactly as many as columns ("04/21/2025 – 04/01/2026 – 04/01/2027")."""
    labels = [column_label(m.group(0)) for m in _HEAD_TOKEN.finditer(context[-300:])]
    labels = [lab for lab in labels if lab]
    if len(labels) == k and len(set(labels)) == k:
        return labels
    return None


def find_tables(lines: list[Line], page: int, width: float) -> list[dict[str, Any]]:
    tables: list[dict[str, Any]] = []
    run: list[StepRow] = []

    def close() -> None:
        if len(run) >= MIN_ROWS:
            centres = _columns(run)
            if centres is not None:
                start = run[0].index
                context = [ln.text for ln in lines[max(0, start - 10) : start]]
                flat = re.sub(r"\s+", " ", " ".join(context))
                columns = _header(lines, start, centres, width)
                dated = all(c.startswith(("Effective", "Upon", "Current")) for c in columns)
                if len(columns) > 1 and not dated:
                    columns = context_columns(flat, len(columns)) or columns
                tables.append({
                    "page": page, "columns": columns,
                    "rows": [{"label": r.label, "rates": [v for _, v in r.rates]} for r in run],
                    "context": flat[-400:],
                })  # fmt: skip
        run.clear()

    for i, line in enumerate(lines):
        row = parse_row(line, i) if line.words else None
        if row is not None:
            run.append(row)
        elif line.words:
            close()
    close()
    return tables


def read_pages(pages: list[list[Line]], reader: str, width: float) -> list[dict[str, Any]]:
    out = []
    for p, lines in enumerate(pages, start=1):
        text = " ".join(ln.text for ln in lines)
        if len(re.findall(r"\b\d{2,3}\.\d{2}\b", text)) < MIN_ROWS:
            continue
        for t in find_tables(lines, p, width):
            out.append({**t, "reader": reader})
    return out


def _key(t: dict[str, Any]) -> tuple[Any, ...]:
    return (t["page"], tuple((r["label"].lower(), tuple(r["rates"])) for r in t["rows"]))


def read_document(path: Path) -> list[dict[str, Any]]:
    """Tables both readers read the same, with the layout reader's column headers."""
    a = read_pages(layout_lines(path), READERS[0], width=12.0)
    b = read_pages(plumber_lines(path), READERS[1], width=45.0)
    keys = {_key(t) for t in b}
    return [t for t in a if _key(t) in keys]


def check(t: dict[str, Any]) -> list[str]:
    problems = []
    rows = t["rows"]
    if len(rows) < MIN_ROWS:
        problems.append(f"{len(rows)} hàng")
    k = len(t["columns"])
    for j in range(k):
        col = [r["rates"][j] for r in rows]
        if any(b < a - 0.005 for a, b in pairwise(col)):
            problems.append(f"cột {j + 1} giảm khi bậc tăng")
            break
    labels = [r["label"].lower() for r in rows]
    if len(set(labels)) < len(labels):
        problems.append("bậc trùng tên")
    cols = t["columns"]
    if len(cols) > 1 and (not all(cols) or len(set(cols)) < len(cols)):
        problems.append("không đọc được tiêu đề cột")
    return problems
