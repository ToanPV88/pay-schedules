"""Read coaching / extra-duty stipend tables from a district document (PLAN 11, đợt 1).

A stipend table is a list of positions ("Football – Head Varsity") with one amount, or one amount
per experience column ("Year 1" … "Year 6"). Rows are found line by line: a label of words, then
amounts. A small integer before the first amount is a count of positions ("HS FOOTBALL ASST 7
3,250") and is dropped; words after the amounts ("+13 days") are notes and are dropped. When a
row prints any amount with "$", only "$" amounts count, so position codes ("1302") are not read
as money. "N/A" or a dash in an amount column is an empty cell.

Two readers see the same page (``pdftotext -layout`` and pdfplumber words, the readers of the
teacher pipeline); a table is trusted only when both give the same rows and amounts (D-036).
"""

from __future__ import annotations

import datetime as dt
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from pay_pipeline.documents.classify import school_years
from pay_pipeline.extra_pay.survey import _ACTIVITY_RE, STIPEND_RANGE
from pay_pipeline.pdf_pipeline.read import Line, Word, _cluster, layout_lines, plumber_lines

READERS = ("stipend-layout@4", "stipend-plumber@4")

_NUM = re.compile(
    r"^\(?(\$)?\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?\)?\**"
    r"(?:/(?:year|yr|season|sport|event|game|activity|semester))?$",
    re.I,
)
_EMPTY = {"n/a", "na", "-", "–", "—", "--"}
_LETTER = re.compile(r"[A-Za-z]")
_NOT_A_ROW = re.compile(r"^(total|subtotal|page \d|step|years?|column|level)\b", re.I)
MIN_ROWS = 5
HEADER_REACH = 4  # lines above the first row searched for column headers
COLUMN_GAP = {"stipend-layout@4": 3.0, "stipend-plumber@4": 9.0}


@dataclass
class Amount:
    x0: float
    x1: float
    value: float | None  # None: printed empty ("N/A", "-")


@dataclass
class StipendRow:
    label: str
    amounts: list[Amount]
    line_index: int


@dataclass
class StipendTable:
    page: int
    rows: list[StipendRow]
    columns: list[str] = field(default_factory=list)
    grid: list[list[float | None]] = field(default_factory=list)
    context: str = ""


def _number(word: str) -> tuple[bool, float] | None:
    m = _NUM.match(word)
    if not m:
        return None
    value = float(m.group(2).replace(",", "") + ("." + m.group(3) if m.group(3) else ""))
    return (m.group(1) == "$", value)


def _cell_follows(words: list[Word], k: int) -> bool:
    """A dash is an empty cell only when a number, another dash or nothing follows it; in
    "Baseball - Head" it joins two words of the label."""
    rest = words[k + 1 :]
    return not rest or _number(rest[0].text) is not None or rest[0].text.lower() in _EMPTY


# A level letter under a sport heading: "A", "B Girls", "A Middle School" under "BASKETBALL".
_LEVEL_LETTER = re.compile(
    r"^[A-E](?:\s+(?:girls|boys|men|women|middle school|elementary|high school|varsity|jv))?$",
    re.I,
)
_LEVEL_END = re.compile(r"\blevel\s+(?:[ivx]{1,4}|\d{1,2})$", re.I)
_LEVEL_ROW = re.compile(r"^level\s+(?:[ivx]{1,4}|\d{1,2})$", re.I)
_STEP_LABEL = re.compile(r"^(?:step|level|lane|year|yr)\s*[\w.]{1,4}$", re.I)


def parse_row(line: Line, index: int, heading: str = "") -> StipendRow | None:
    words = line.words
    label: list[Word] = []
    nums: list[tuple[Word, bool, float | None]] = []
    split_sign = False
    for k, w in enumerate(words):
        if nums:
            n = _number(w.text)
            if n is not None and split_sign and not n[0] and words[k - 1].text != "$":
                break  # "$ 500 $ 1,000 2": with every amount after a "$", a bare number is a count
            if n is not None:
                nums.append((w, n[0], n[1]))
            elif w.text.lower() in _EMPTY:
                nums.append((w, False, None))
            elif (
                split_sign
                and w.text == "$"
                and _number(words[k + 1].text if k + 1 < len(words) else "")
            ):
                continue  # "$ 4,528 $ 3,280": the sign printed apart from every amount
            else:
                break  # notes after the amounts
            continue
        n = _number(w.text)
        if n is not None and label and (n[0] or "," in w.text or n[1] >= STIPEND_RANGE[0]):
            nums.append((w, n[0], n[1]))
            split_sign = label[-1].text.endswith("$")
        elif n is not None and label and n[1] < STIPEND_RANGE[0] and not n[0]:
            continue  # a count of positions before the first amount
        elif w.text.lower() in _EMPTY and label and _cell_follows(words, k):
            nums.append((w, False, None))
        else:
            label.append(w)
    if len(nums) >= 2 and not nums[0][1] and "," not in nums[0][0].text and nums[1][1]:
        nums = nums[1:]  # "64 $2,230": a line number or count before a dollar amount
    text = " ".join(w.text for w in label).strip(" :.-–")
    if heading and _LEVEL_LETTER.match(text):
        sport = heading.title() if heading.isupper() else heading
        text = f"{sport} {text}"  # "A Girls" under "BASKETBALL": "Basketball A Girls"
    one_dollar_amount = len(nums) == 1 and nums[0][1]
    if heading and _STEP_LABEL.match(text) and not (_LEVEL_ROW.match(text) and one_dollar_amount):
        text = f"{heading} {text}"  # "Step 2" under "Head Varsity Football"
    # "LEVEL II  $4,136" heads a list of positions paid that amount: a row, unlike a "Level"
    # header line over several columns.
    level_row = bool(_LEVEL_ROW.match(text)) and one_dollar_amount
    if len(_LETTER.findall(text)) < 3 or _FOOTER.search(text):
        return None
    if _NOT_A_ROW.match(text) and not level_row:
        return None
    if any(dollar for _, dollar, _ in nums):
        nums = [(w, d, v) for w, d, v in nums if d or v is None]
    amounts = [Amount(w.x0, w.x1, v) for w, _, v in nums]
    if not any(a.value is not None for a in amounts):
        return None
    return StipendRow(text, amounts, index)


_ROLE_ONLY = re.compile(
    r"^(head|asst\.?|assistant|varsity|jv|junior varsity|freshman|9th grade|middle school|"
    r"ms|hs|high school|coach|sponsor|advisor|director|co-?head)"
    r"(\s+(head|asst\.?|assistant|varsity|jv|coach|sponsor|advisor|director|\d+(\.\d+)?))*$",
    re.I,
)
_HEADING = re.compile(r"^[A-Za-z][A-Za-z/&'.\- ]{2,40}$")


def _amounts_only(line: Line) -> bool:
    return bool(line.words) and all(
        _number(w.text) is not None or w.text.lower() in _EMPTY for w in line.words
    )


def column_split(lines: list[Line]) -> float | None:
    """Where the second of two side-by-side lists starts ("Baseball - Head Coach 7,215" then
    "Softball - Head Coach - Girls 7,215" on the same line): the left edge of the label that
    follows a row's amounts, when at least three lines have one at about the same place."""
    starts: list[float] = []
    for i, line in enumerate(lines):
        row = parse_row(line, i) if line.words else None
        if row is None:
            continue
        end = row.amounts[-1].x1
        rest = [w for w in line.words if w.x0 > end]
        if rest and parse_row(Line(rest), i) is not None:
            starts.append(rest[0].x0)
    if len(starts) < 3:
        return None
    starts.sort()
    mid = starts[len(starts) // 2]
    near = [x for x in starts if abs(x - mid) <= 0.05 * max(mid, 1.0)]
    return min(near) if len(near) * 2 >= len(starts) else None


def find_tables(lines: list[Line], page: int, min_rows: int = MIN_ROWS) -> list[StipendTable]:
    """Stipend tables of a page; two lists printed side by side are read one after the other."""
    split = column_split(lines)
    if split is None:
        return _find_runs(lines, page, min_rows)
    left = [Line([w for w in ln.words if w.x0 < split]) for ln in lines]
    right = [Line([w for w in ln.words if w.x0 >= split]) for ln in lines]
    return _find_runs(left, page, min_rows) + _find_runs(right, page, min_rows)


def _find_runs(lines: list[Line], page: int, min_rows: int = MIN_ROWS) -> list[StipendTable]:
    """Runs of stipend rows on a page; a run may skip up to two non-row lines (section titles).
    A short heading line ("Football") names the rows under it that only give a role ("Head",
    "Asst."): those become "Football Head", "Football Asst."."""
    tables: list[StipendTable] = []
    run: list[StipendRow] = []
    gap = 0
    heading = ""
    label_line: Line | None = None
    level: str | None = None
    for i, line in enumerate(lines):
        row = parse_row(line, i, heading) if line.words else None
        if (
            row is None
            and label_line is not None
            and _amounts_only(line)
            and any("$" in w.text or "," in w.text for w in line.words)
        ):
            # A label wrapped onto its own line above its amounts: "Head Baseball / Softball (1"
            # then "$6,500 $6,550 $6,600".
            row = parse_row(Line(label_line.words + line.words), i)
            if row is not None:
                gap = max(0, gap - 1)
        if row is not None and level is not None and len(row.amounts) == 1:
            # "LEVEL VIII" on its own line, its amount printed beside the first position under it.
            row.label = level
        level = line.text.strip() if row is None and _LEVEL_ROW.match(line.text.strip()) else None
        label_line = line if row is None and line.words and not _amounts_only(line) else None
        if row is not None:
            if heading and _ROLE_ONLY.match(row.label):
                row.label = f"{heading} {row.label}"
            run.append(row)
            gap = 0
            continue
        text = line.text.strip() if line.words else ""
        if text and _HEADING.match(text) and len(text.split()) <= 4:
            heading = re.sub(r"\s+", " ", text)
        if line.words:
            gap += 1
        if run and gap > 2:
            tables.append(StipendTable(page, run))
            run, gap = [], 0
    if run:
        tables.append(StipendTable(page, run))
    return [t for t in _join_runs(tables, lines, min_rows) if len(t.rows) >= min_rows]


def _prose(line: Line) -> bool:
    words = [w.text for w in line.words]
    lower = sum(w[:1].islower() for w in words) * 2 >= len(words)
    return lower and (len(words) >= 5 or line.text.rstrip().endswith("."))


def _join_runs(
    tables: list[StipendTable], lines: list[Line], min_rows: int, reach: int = 7
) -> list[StipendTable]:
    """The last rows of a table cut off by a long wrapped description (three to six lines of
    prose in a middle column): a run too short to be a table that starts within ``reach`` lines,
    after prose only, with its amounts ending where the table's do, continues the table."""
    out: list[StipendTable] = []
    for t in tables:
        prev = out[-1] if out else None
        start, end = (prev.rows[-1].line_index, t.rows[0].line_index) if prev else (0, 0)
        between = [ln for ln in lines[start + 1 : end] if ln.words]
        # A list by level ("LEVEL II $4,136" over the positions paid that) runs on one row
        # per level, each after its list of positions.
        levels = (
            prev is not None
            and _LEVEL_END.search(prev.rows[-1].label) is not None
            and all(_LEVEL_END.search(r.label) for r in t.rows)
            and end - start <= 3 * reach
        )
        prose = end - start <= reach and bool(between) and all(_prose(ln) for ln in between)
        if prev is not None and len(t.rows) < min_rows and (levels or prose):
            a, b = prev.rows[-1].amounts, t.rows[0].amounts
            width = max(a[-1].x1 - a[-1].x0, 1.0)
            if len(a) == len(b) and abs(a[-1].x1 - b[-1].x1) <= max(1.0, width):
                prev.rows.extend(t.rows)
                continue
        out.append(t)
    return out


def build(table: StipendTable, lines: list[Line], reader: str) -> StipendTable | None:
    """Columns from the amounts' right edges; headers from the lines just above the first row."""
    edges = [a.x1 for r in table.rows for a in r.amounts]
    columns = _cluster(edges, COLUMN_GAP[reader])
    if len(columns) > 8:
        return None
    grid: list[list[float | None]] = []
    for r in table.rows:
        cells: list[float | None] = [None] * len(columns)
        for a in r.amounts:
            k = min(range(len(columns)), key=lambda j: abs(columns[j] - a.x1))
            if cells[k] is not None:
                return None  # two amounts in one column: the columns are not clear
            cells[k] = a.value
        grid.append(cells)
    first = table.rows[0].line_index
    header = lines[max(0, first - HEADER_REACH) : first]
    spans = []
    for k, edge in enumerate(columns):
        xs = [a.x0 for r in table.rows for a in r.amounts if abs(a.x1 - edge) <= COLUMN_GAP[reader]]
        spans.append((min(xs) - COLUMN_GAP[reader], edge + COLUMN_GAP[reader]))
        del k
    labels = []
    for lo, hi in spans:
        words = [w.text for ln in header for w in ln.words if w.x1 > lo and w.x0 < hi]
        labels.append(" ".join(words).strip())
    if len(columns) == 1:
        labels = [labels[0] or "Amount"]
    elif not all(labels) or len(set(labels)) < len(labels):
        labels = [f"Column {k + 1}" for k in range(len(columns))]
    table.columns = labels
    table.grid = grid
    table.context = "\n".join(ln.text for ln in lines[max(0, first - 8) : first])
    return table


_RUNNING_HEADER = re.compile(
    r"school district|\bISD\b|\bCISD\b|public schools|unified|compensation (plan|manual)|"
    r"salary (schedule|handbook)|^page \d+",
    re.IGNORECASE,
)


def title_of(context: str) -> str:
    """Lines printed above the table, without its column header line: "Campus Stipends — Dawson
    High School". At most three lines, each squeezed to single spaces."""
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in context.split("\n")]
    lines = [ln for ln in lines if _LETTER.search(ln)]
    lines = lines[-4:-1] if len(lines) > 1 else lines
    # The running header of the document (district name, plan name) says nothing about the table.
    lines = [ln for ln in lines if not _RUNNING_HEADER.search(ln)]
    return " — ".join(lines)[:200]


_EFFECTIVE = re.compile(r"\beffective:?\s+(\d{1,2})/(\d{1,2})/(20\d\d)\b", re.I)


def _effective_year(text: str) -> str | None:
    found = []
    for m in _EFFECTIVE.finditer(text):
        month, year = int(m.group(1)), int(m.group(3))
        if 1 <= month <= 12:
            start = year if month >= 7 else year - 1
            found.append(f"{start}-{(start + 1) % 100:02d}")
    return max(found) if found else None


def to_answer(
    table: StipendTable | None, page_text: str, reader: str, doc_year: str | None = None
) -> dict[str, Any]:
    if table is None:
        return {"reader": reader, "rows": []}
    years = (
        school_years(table.context) or school_years(page_text) or ([doc_year] if doc_year else [])
    )
    effective = _effective_year(page_text)
    if effective and (not years or effective > years[0]):
        # "Effective 7/1/2026" over a list revised from "2025/2026": the schedule in force from
        # that date is for the school year starting then.
        years = [effective]
    return {
        "title": title_of(table.context),
        "context": re.sub(r"\s+", " ", table.context)[-300:],
        "reader": reader,
        "page": table.page,
        "school_year": years[0] if years else None,
        "columns": table.columns,
        "rows": [
            {"label": r.label, "amounts": g} for r, g in zip(table.rows, table.grid, strict=True)
        ],
    }


def read_pages(
    pages: list[list[Line]], wanted: list[int], reader: str, min_rows: int = MIN_ROWS
) -> list[dict[str, Any]]:
    out = []
    doc_year = document_year(pages)
    headers: dict[int, list[str]] = {}  # column headers last seen, by number of columns
    for p in wanted:
        if not 1 <= p <= len(pages):
            continue
        lines = pages[p - 1]
        text = "\n".join(ln.text for ln in lines)
        for t in find_tables(lines, p, min_rows):
            built = build(t, lines, reader)
            if built is None:
                continue
            n = len(built.columns)
            if n > 1 and all(_unnamed(c) for c in built.columns) and n in headers:
                # A table continued from an earlier page prints its column headers only once.
                built.columns = list(headers[n])
            elif n > 1 and not any(_unnamed(c) for c in built.columns):
                headers[n] = list(built.columns)
            out.append(to_answer(built, text, reader, doc_year))
    return out


def _unnamed(column: str) -> bool:
    return bool(re.fullmatch(r"Column \d+", column) or re.search(r"\$\s*\d", column))


def document_year(pages: list[list[Line]]) -> str | None:
    """The school year the document is for, when a table's page does not print one: the first
    year on the first three pages (the cover), else the year printed on the most pages."""
    texts = ["\n".join(ln.text for ln in lines) for lines in pages]
    for text in texts[:3]:
        years = school_years(text)
        if years:
            return years[0]
    counts: dict[str, int] = {}
    for text in texts:
        for y in set(school_years(text)):
            counts[y] = counts.get(y, 0) + 1
    return max(counts, key=lambda y: (counts[y], y)) if counts else None


def read_document(
    path: Path, pages: list[int], min_rows: int = MIN_ROWS
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Both readers' tables on the given pages of a text PDF."""
    return (
        read_pages(layout_lines(path), pages, READERS[0], min_rows),
        read_pages(plumber_lines(path), pages, READERS[1], min_rows),
    )


def _key(answer: dict[str, Any]) -> tuple[Any, ...]:
    # Spaces are left out of the label: one reader prints "AssistantVarsity", the other
    # "Assistant Varsity" for the same printed words.
    return tuple(
        (re.sub(r"\s+", "", r["label"]).lower(), tuple(r["amounts"])) for r in answer["rows"]
    )


def agreed(a: list[dict[str, Any]], b: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Tables both readers read the same, rows and amounts (column labels may differ)."""
    keys = {(x["page"], _key(x)) for x in b}
    return [x for x in a if (x["page"], _key(x)) in keys]


_GENERIC_COLUMN = re.compile(r"^Column \d+$")
_MONEY_IN = re.compile(r"\$\s*\d|\d[\d,]*\.\d\d\b")


_FOOTER = re.compile(
    r"\b(board approved|approved (?:by|on)|revised|effective|adopted|updated)\b|^page\b|"
    r"\b(january|february|march|april|may|june|july|august|september|october|november|"
    r"december)\s+\d{1,2},?$",
    re.I,
)
_FRAGMENT = re.compile(r"\b(are|is|will|shall|must|may be|be paid|per the)\b", re.I)
_HEADER_WORDS = re.compile(
    r"\b(amount|position|assignment|stipend type|number|rate|activity|description)\b", re.I
)


def _title_part(part: str) -> bool:
    """A heading, not prose or a column header: starts with a capital or digit, no amount,
    no column-header words, does not end a sentence, at most ten words."""
    part = part.strip()
    return bool(
        part
        and (part[0].isupper() or part[0].isdigit())
        and not _MONEY_IN.search(part)
        and not _HEADER_WORDS.search(part)
        and not part.endswith(".")
        and len(part.split()) <= 10
    )


def year_columns(answer: dict[str, Any], today: dt.date) -> dict[str, Any]:
    """Columns headed by school years ("FY 25 FY 26 FY 27", "2024-25 2025-26"): the table is one
    amount per position for each year. Only the column of the year in force is kept."""
    cols = answer["columns"]
    years = [school_years(c) for c in cols]
    if len(cols) < 2 or any(len(y) != 1 for y in years) or len({y[0] for y in years}) < len(cols):
        return answer
    now = today.year if today.month >= 7 else today.year - 1
    starts = [int(y[0][:4]) for y in years]
    usable = [j for j, s in enumerate(starts) if s <= now]
    if not usable:
        return answer
    j = max(usable, key=lambda k: starts[k])
    rows = [{**r, "amounts": [r["amounts"][j]]} for r in answer["rows"]]
    rows = [r for r in rows if r["amounts"][0] is not None]
    return {**answer, "columns": ["Amount"], "rows": rows, "school_year": years[j][0]}


_MINOR_WORD = re.compile(r"^(?:and|or|of|the|for|per|in|at|to|&)$")


def _footnote(label: str) -> bool:
    """A starred line that reads as a sentence, not a starred position title."""
    if not re.match(r"^[*†‡]", label):
        return False
    words = re.sub(r"^[*†‡]+\s*", "", label).split()
    return len(words) >= 6 or any(w[:1].islower() and not _MINOR_WORD.match(w) for w in words)


def clean(
    answer: dict[str, Any], today: dt.date | None = None, low: float = STIPEND_RANGE[0]
) -> dict[str, Any]:
    """Tidy one agreed table before the checks: columns no row fills are dropped (a stray "$" or
    a percentage printed apart), a lone column is "Amount", labels lose a trailing "$", and a
    column header or title line that holds an amount (a data row read as a header) is dropped."""
    answer = year_columns(answer, today or dt.datetime.now(dt.UTC).date())
    rows = [
        # A footnote mark before the label ("*Bus Duty") is not part of it; a footnote
        # ("* Secondary Combo receives 1/5 of") is no row.
        {**r, "label": re.sub(r"[\s$]+$", "", re.sub(r"^[*†‡]+\s*", "", r["label"]))}
        for r in answer["rows"]
        if not _FOOTER.search(r["label"]) and not _footnote(r["label"])
    ]
    # Sentences and the wrapped tail of a label read as rows: "Teachers are compensated 187".
    fragments = [r for r in rows if _FRAGMENT.search(r["label"]) or not r["label"][:1].isalnum()
                 or r["label"][:1].islower()]  # fmt: skip
    rows = [r for r in rows if r not in fragments]
    lo = low
    small = [r for r in rows if any(v is not None and v < lo for v in r["amounts"])]
    if small and len(small) <= 0.25 * len(rows):
        # Per-game or hourly rates printed among season stipends: left out, the rest kept.
        rows = [r for r in rows if r not in small]
    cols = list(answer["columns"])
    keep = [j for j in range(len(cols)) if any(r["amounts"][j] is not None for r in rows)]
    cols = [cols[j] for j in keep]
    rows = [{**r, "amounts": [r["amounts"][j] for j in keep]} for r in rows]
    unnamed = all(_GENERIC_COLUMN.match(c) or _MONEY_IN.search(c) for c in cols)
    if (
        len(cols) > 1
        and unnamed
        and all(sum(v is not None for v in r["amounts"]) == 1 for r in rows)
    ):
        # One amount per row, landing in different columns: the "$" or a cent part printed apart.
        cols = ["Amount"]
        rows = [{**r, "amounts": [next(v for v in r["amounts"] if v is not None)]} for r in rows]
    if len(cols) == 1:
        cols = ["Amount"]
    parts = [p for p in answer.get("title", "").split(" — ") if _title_part(p)]
    title = " — ".join(parts)
    return {**answer, "columns": cols, "rows": rows, "title": title, "dropped": len(fragments)}


_DUTY_RE = re.compile(
    r"\b(sponsor|advisor|adviser|club|coordinator|department chair|grade level chair|"
    r"student council|national honor society|mentor|newspaper|academic decathlon|"
    r"science fair|spelling bee|math|chess|esports|orchestra|theat(?:er|re)|speech|"
    r"forensics|scholastic|quiz bowl|destination imagination|ffa|fbla|deca|hosa|skills ?usa)",
    re.I,
)


_PERSON = re.compile(r"^([A-Z][A-Za-z'\-]+(?:[ -][A-Z][A-Za-z'\-]+)?),\s*([A-Z][A-Za-z'\-]+)\b")
_ROLE_WORD = re.compile(
    r"\b(head|assistant|asst|varsity|jv|coach|director|sponsor|advisor|chair|coordinator|"
    r"club|team|grade|school|elementary|middle|high|freshman|level|class|program|band|choir|"
    r"boys|girls|men|women|coed|co-ed|offensive|defensive|lead|chief|senior|junior|"
    r"fall|winter|spring|summer|per|each|all|ms|hs|es|jh|sr|jr)\b",
    re.I,
)


def _not_person(label: str) -> bool:
    """A comma after an activity or a role ("Softball, JV", "Class Sponsor, 10th") is no name."""
    head, _, rest = label.partition(",")
    first = rest.strip().split(" ", 1)[0] if rest.strip() else ""
    return bool(
        _ACTIVITY_RE.search(head) or _DUTY_RE.search(head) or _ROLE_WORD.search(head)
        or _ROLE_WORD.fullmatch(first.strip(".()")) or not first[:1].isalpha()
    )  # fmt: skip


_PLACE_WORDS = re.compile(
    r"^(hs|ms|es|jh|jhs|elem|elementary|middle|high|junior|senior|intermediate|primary|"
    r"district|campus|building|school|head|assistant|asst|varsity|jv|boys|girls|men|women|"
    r"coordinator|director|advisor|adviser|sponsor|coach|fall|winter|spring|summer|grade|"
    r"level|lead|chair|day|night|weekend|season|event|game|meet|tournament|elementaries|"
    r"secondary|k|pk|prek|all|each|per|both|other|team|club|program|freshman|sophomore)$",
    re.I,
)


def _maybe_name_after_dash(label: str) -> bool:
    """ "Art - Barry": one capitalised word after a dash that is no place, level or role."""
    m = re.search(r"[-–]\s*([A-Z][a-z]{2,})\s*\$?$", label.strip())
    if not m:
        return False
    word = m.group(1)
    return not (
        _PLACE_WORDS.match(word) or _ACTIVITY_RE.search(word) or _DUTY_RE.search(word)
        or _ROLE_WORD.search(word)
    )  # fmt: skip


def check(answer: dict[str, Any]) -> list[str]:
    """Reasons a stipend table is not published; empty when it passes."""
    problems = []
    rows = answer["rows"]
    if answer.get("dropped", 0) > 0.2 * (len(rows) + answer.get("dropped", 0)):
        problems.append("nhiều dòng là câu văn hoặc nhãn bị ngắt dòng")
    if len(rows) < MIN_ROWS:
        problems.append(f"chỉ có {len(rows)} hàng")
    acts = {m.group(1).lower() for r in rows for m in _ACTIVITY_RE.finditer(r["label"])}
    acts |= {m.group(1).lower() for r in rows for m in _DUTY_RE.finditer(r["label"])}
    if len(acts) < 2:
        problems.append("ít hơn 2 môn hoặc hoạt động")
    lo, hi = STIPEND_RANGE
    bad = [v for r in rows for v in r["amounts"] if v is not None and not lo <= v <= hi]
    if bad:
        problems.append(f"số tiền ngoài khoảng ${lo:,}–${hi:,}: {bad[:3]}")
    if not answer.get("school_year"):
        problems.append("không thấy năm học")
    cols = answer["columns"]
    if len(cols) > 1 and any(_GENERIC_COLUMN.match(c) or _MONEY_IN.search(c) for c in cols):
        problems.append("nhiều cột nhưng không đọc được tiêu đề cột")
    if any(all(v is None for v in r["amounts"]) for r in rows):
        problems.append("có hàng không có số tiền")
    cells = [v for r in rows for v in r["amounts"]]
    # A named second column that only some positions have ("Head" for all, "Assistant" for the
    # sports) is not a misread: every row still has its first amount.
    first_full = len(cols) > 1 and all(r["amounts"][0] is not None for r in rows)
    if cells and sum(v is not None for v in cells) < 0.9 * len(cells) and not first_full:
        problems.append("bảng nhiều cột thiếu quá 10% ô")
    named = [r for r in rows if _PERSON.match(r["label"]) and not _not_person(r["label"])]
    if named:
        # A list of employees by name ("ALLISON, HEATHER ..."): never published (privacy).
        problems.append("danh sách tên cá nhân")
    elif sum(1 for r in rows if _maybe_name_after_dash(r["label"])) >= 2:
        # "Art - Barry", "Art - Smith": a duty followed by who holds it.
        problems.append("có thể là tên người sau dấu gạch")
    labels = [re.sub(r"\W+", " ", r["label"]).strip().lower() for r in rows]
    if rows and len(set(labels)) < 0.8 * len(labels):
        problems.append("nhiều hàng trùng tên (thiếu tên môn)")
    if any(_PERCENT.search(r["label"]) for r in rows):
        problems.append("phụ cấp tính theo phần trăm lương")
    return problems


_PERCENT = re.compile(r"\d\s*%")
