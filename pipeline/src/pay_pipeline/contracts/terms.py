"""Read a few terms from a teacher collective bargaining agreement (deterministic, no AI; D-022).

Input is the text of the contract, one string per page (``pdftotext -layout`` pages split on form
feed). Each term found carries the sentence it came from and its page, so the site can show the
contract's own words next to the figure. A term that is not found, or found with conflicting
values, is left out: a missing figure is better than a wrong one.

Terms read (pilot on Ohio contracts):

* ``term_start`` / ``term_end`` - dates the agreement is in effect;
* ``work_days`` - days in the teacher work year;
* ``sick_days_per_year`` - sick leave earned per year (1 1/4 days a month counts as 15);
* ``sick_days_max`` - most sick leave that can be accumulated (``None`` value = unlimited);
* ``personal_days`` - personal leave days per year.
"""

from __future__ import annotations

import datetime as dt
import re
from collections import Counter
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

# ---------------------------------------------------------------------------------------- numbers

_UNITS = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7,
    "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14,
    "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
}  # fmt: skip
_TENS = {
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70,
    "eighty": 80, "ninety": 90,
}  # fmt: skip
_WORD = "|".join([*_UNITS, *_TENS, "hundred", "and"])
_FIRST = "|".join([*_UNITS, *_TENS])
WORDS = rf"(?:\b(?:{_FIRST})\b(?:[\s-]+(?:{_WORD})\b)*)"
# "fifteen (15)", "(15)", "15", "fifteen", "three hundred twenty (320)"
# Bare digits must not be part of a decimal or fraction ("3.5 personal days", "1/2 day").
NUM = (
    rf"(?:(?:{WORDS})\s*\(\s*\d{{1,3}}\s*\)|\(\s*\d{{1,3}}\s*\)"
    rf"|(?<![\d.,/])\b\d{{1,3}}\b(?![.,/]\d)|{WORDS})"
)


def words_to_int(text: str) -> int | None:
    total = 0
    current = 0
    seen = False
    for word in re.split(r"[\s-]+", text.lower().strip()):
        if word in ("", "and"):
            continue
        if word in _UNITS:
            current += _UNITS[word]
        elif word in _TENS:
            current += _TENS[word]
        elif word == "hundred":
            current = max(current, 1) * 100
        else:
            return None
        seen = True
    total += current
    return total if seen else None


def to_int(text: str) -> int | None:
    """Digits win over words ("fifteen (15)" → 15); words alone are converted."""
    digits = re.search(r"\d{1,3}", text)
    if digits:
        return int(digits.group())
    return words_to_int(text)


# ------------------------------------------------------------------------------------------ pages

_DOT_LEADERS = re.compile(r"\.{6,}|(?:\. ){6,}")
_LINE_NO = re.compile(r"^\s{0,12}\d{1,4}(?:\s{2,}|\s*$)")


def _strip_line_numbers(page: str) -> str:
    """Contracts printed with line numbers in the margin: drop them when most lines have one."""
    lines = page.splitlines()
    numbered = [ln for ln in lines if ln.strip() and _LINE_NO.match(ln)]
    if len(numbered) < 10 or len(numbered) < 0.5 * sum(1 for ln in lines if ln.strip()):
        return page
    return "\n".join(_LINE_NO.sub("", ln, count=1) for ln in lines)


@dataclass(frozen=True)
class Page:
    number: int
    text: str  # whitespace collapsed to single spaces
    toc: bool  # table of contents (dot leaders): not used for terms


def prepare(pages: Sequence[str]) -> list[Page]:
    out = []
    for i, raw in enumerate(pages, 1):
        # zero-width spaces and soft hyphens from Google Docs exports
        raw = re.sub("[\u200b\u200c\u200d\u2060\ufeff\u00ad]", "", raw)
        text = re.sub(r"\s+", " ", _strip_line_numbers(raw)).strip()
        # "exceed184 days", "of1 ,335": words glued to numbers by the PDF
        text = re.sub(r"(?<=[a-z])(?=\d)", " ", text)
        text = re.sub(rf"\b(of|to)(?=(?:{_WORD})\b)", r"\1 ", text, flags=re.I)  # "oftwo hundred"
        # a table of contents has many dot leaders; a cover page may have a stray one
        out.append(Page(i, text, len(_DOT_LEADERS.findall(raw)) >= 3))
    return out


def split_pages(text: str) -> list[str]:
    return text.split("\f")


def sentence_at(text: str, start: int, end: int, limit: int = 320) -> str:
    """The sentence around ``text[start:end]``, cut to ``limit`` characters."""
    left = max(text.rfind(". ", 0, start), text.rfind("; ", 0, start))
    left = 0 if left < 0 else left + 2
    if start - left > limit // 2:
        left = start - limit // 2
    right = text.find(". ", end)
    right = len(text) if right < 0 else right + 1
    if right - end > limit // 2:
        right = end + limit // 2
    return text[left:right].strip()


# ------------------------------------------------------------------------------------------ terms

# Inside a clause: any character but a sentence end; "a." / "4." list markers do not end it.
FILL = r"(?:[^.;]|(?<=\b[A-Za-z0-9])\.(?=\s))"


@dataclass(frozen=True)
class Term:
    field: str
    value: int | str | None  # None only for sick_days_max = unlimited
    quote: str
    page: int


@dataclass(frozen=True)
class _Hit:
    value: int | str | None
    page: int
    start: int
    end: int
    rank: int  # lower is a stronger pattern


def _hits(pages: Sequence[Page], pattern: re.Pattern[str]) -> Iterator[tuple[Page, re.Match[str]]]:
    for page in pages:
        if page.toc:
            continue
        for m in pattern.finditer(page.text):
            yield page, m


def _choose(field: str, pages: Sequence[Page], hits: list[_Hit]) -> Term | None:
    """Best rank wins; within it, the most frequent value; a tie between values is no answer."""
    if not hits:
        return None
    best = min(h.rank for h in hits)
    top = [h for h in hits if h.rank == best]
    counts = Counter(h.value for h in top)
    ranked = counts.most_common()
    if len(ranked) > 1 and ranked[0][1] == ranked[1][1]:
        return None
    value = ranked[0][0]
    hit = next(h for h in top if h.value == value)
    text = pages[hit.page - 1].text
    return Term(field, value, sentence_at(text, hit.start, hit.end), hit.page)


def _context(page: Page, m: re.Match[str], before: int = 160, after: int = 160) -> str:
    return page.text[max(0, m.start() - before) : m.end() + after]


def _near(page: Page, m: re.Match[str], before: int = 70, after: int = 70) -> str:
    """Text close to a match, cut at sentence ends: for exclusions that must be about this
    figure, not about the next rule in a long run-on sentence."""
    left = page.text[max(0, m.start() - before) : m.start()]
    right = page.text[m.end() : m.end() + after]
    left = re.split(r"(?<=[.;:])\s", left)[-1]
    right = re.split(r"(?<=[.;:])\s", right)[0]
    return f"{left}{m.group()}{right}"


# Sick leave -------------------------------------------------------------------------------------

_SICK_YEAR = re.compile(
    rf"(?P<n>{NUM})\s*(?:work(?:ing)?\s+|calendar\s+)?days?['’]?\s+(?:of\s+)?sick\s+leave"
    r"(?:,?\s+with\s+(?:full\s+)?pay,?)?[^.;]{0,60}?\b(?:per|each|a|for\s+each|every)\s+"
    r"(?:school\s+|contract\s+|calendar\s+|service\s+)?year"
    rf"|sick\s+(?:leave|days?)[^.;]{{0,160}}?\b(?:total|maximum|rate)\s+of\s+(?P<n2>{NUM})\s*(?:work(?:ing)?\s+)?days?\s+"
    r"(?:per|each|a)\s+(?:school\s+|contract\s+|calendar\s+)?year"
    # "Employees in continuous service will accumulate fifteen (15) days per year" (sick leave
    # named in the sentence before)
    rf"|(?:accumulate|earn|accrue)\s+(?P<n3>{NUM})\s*days?\s+(?:per|each)\s+year"
    # "ten (10) paid sick days per year", "twelve (12) days of personal sick leave per year",
    # "13 sick leave days each school year", "10 illness days" (New York)
    rf"|(?P<n4>{NUM})\s*(?:paid\s+|school\s+|work(?:ing)?\s+)?(?:days?['’]?\s+(?:of\s+)?"
    r"(?:paid\s+)?(?:personal\s+)?(?:sick|illness)\s+leave|(?:paid\s+)?(?:sick|"
    r"illness)\s+(?:leave\s+)?days?)"
    r"(?:,?\s+with\s+(?:full\s+)?pay,?)?\s+(?:(?:per|each|a|every)\s+(?:school\s+|contract\s+|"
    r"work\s+)?year"
    r"|annually)",
    re.I,
)
_QUARTER = (
    r"(?:one\s*(?:\(1\)\s*)?and\s+(?:one[- ])?(?:fourth|quarter)(?:\s*\(1/4\))?"
    r"|1\s*[- ]?\s*1/4|1\s*¼|1¼|1\.25|11/4)"
)
_SICK_MONTH = re.compile(
    rf"{_QUARTER}\s*\)?\s*(?:\([^)]{{0,12}}\)\s*)?(?:sick\s+(?:leave\s+)?)?(?:work\s*)?days?\s+"
    r"(?:of\s+sick\s+leave\s+)?(?:per|for\s+each|each|a)\s+(?:calendar\s+)?month",
    re.I,
)
_NOT_REGULAR = re.compile(
    r"minimum\s+of|famil|funeral|extended|unrestricted|exchange|beginning|first\s+\w+\s+years|"
    r"exhausted|newly|foster|illness\s+of|assistant|COTA|therapist|probationary|additional|"
    r"contribut|"
    r"\bextra\b|use\s+up\s+to|trade|\bESPs?\b|tutors?\b|title\s+(?:one|i)\b|identified\s+in\s+section|"
    r"with\s+the\s+exception|hired\s+on\s+or\s+after|\bbank\b|matched|care\s*giv|re-?employ|"
    r"counselor|psycholog|"
    r"secretar|clerk|custodian|bus\s|aides?\b|(?:twelve|eleven)\s*(?:\(\d+\)\s*)?[- ]?months?|"
    r"1[12][- ]?months?|grandfather|first\s*(?:\(\d\)\s*)?years?\s+of\s+employ|"
    r"retire[ed]? (?:teacher|employee)|"
    r"\bPRTs?\b|part[- ]time|substitute|new (?:teacher|employee)s? (?:to|shall have)|"
    r"advance|donat|bank|bereave|death|transfer|previously accumulated",
    re.I,
)


_PERSONAL_AND_FAMILY = re.compile(
    r"personal\s*(?:and|or|&|/)\s*(?:immediate\s+)?family|family\s+(?:and|or)\s+personal", re.I
)


def sick_days_per_year(pages: Sequence[Page]) -> Term | None:
    hits = []
    for page, m in _hits(pages, _SICK_YEAR):
        n = to_int(m.group("n") or m.group("n2") or m.group("n3") or m.group("n4"))
        sentence = sentence_at(page.text, m.start(), m.end())
        if m.group("n3") and not re.search(r"sick", _context(page, m, 250, 0), re.I):
            continue
        # State laws grant at least 10 days a year (Ohio 15, New York and New Jersey 10); smaller
        # figures are advances or limits on a particular use.
        # "for personal and family illness" is the regular grant, not a limit on family use.
        sentence = _PERSONAL_AND_FAMILY.sub(" ", sentence)
        if n is not None and 10 <= n <= 30 and not _NOT_REGULAR.search(sentence):
            hits.append(_Hit(n, page.number, m.start(), m.end(), 0))
    for page, m in _hits(pages, _SICK_MONTH):
        ctx = _context(page, m)
        sentence = sentence_at(page.text, m.start(), m.end())
        if re.search(r"sick", ctx, re.I) and not _NOT_REGULAR.search(sentence):
            hits.append(_Hit(15, page.number, m.start(), m.end(), 1))
    return _choose("sick_days_per_year", pages, hits)


_SICK_MAX = re.compile(
    rf"(?:accumulat\w*|accru\w*|cumulative|accumulation)[^.;]{{0,90}}?"
    rf"(?:to|of|up\s+to|maximum\s+of|not\s+(?:to\s+)?exceed|limit\s+of|shall\s+be|total\s+of|at)\s+"
    rf"(?:a\s+)?(?:maximum\s+(?:of\s+)?|total\s+of\s+)?(?P<n>{NUM})\s*(?:work(?:ing)?\s+)?days"
    rf"|maximum\s+(?:sick\s+leave\s+)?accumulation[^.;]{{0,40}}?(?P<n2>{NUM})\s*(?:work(?:ing)?\s+)?days"
    # "may be accumulated to two hundred fifty (250)" with "days" missing from the PDF
    rf"|accumulat\w*\s+(?:to|up\s+to)\s+(?P<n3>{WORDS}\s*\(\s*\d{{2,3}}\s*\))"
    # "fifteen (15) days per year, up to a total of two hundred twenty-five (225) days"
    rf"|days?\s+per\s+year,?\s+up\s+to\s+(?:a\s+)?(?:total|maximum)\s+of\s+(?P<n4>{NUM})\s*days",
    re.I,
)
_UNLIMITED = re.compile(
    r"unlimited\s+(?:accumulation|number\s+of\s+(?:days|sick)|sick)|(?:accumulat|"
    r"cumulat)\w*[^.;]{0,60}?"
    r"(?:unlimited|without\s+limit)|no\s+(?:limit|maximum|cap)\s+on\s+(?:the\s+)?(?:accumulation|"
    r"number)",
    re.I,
)
_NOT_CAP = re.compile(
    r"severance|retire|payment|paid|pay\s+for|donat|bank|advance|transfer|"
    r"credited\s+with\s+a\s+maximum|"
    r"previously|personal\s+(?:leave|day)|merit|incentive|re-?employ|PRT|upon\s+(?:proper|"
    r"employment)|"
    r"new\s+(?:teacher|employee|to)|buy-?back|exceed\s+a\s+total|\$|dollars|part[- ]time|"
    r"daily\s+(?:substitute\s+)?rate|last\s+year\s+of\s+employment|"
    r"hired\s+(?:prior|before|after|on\s+or)|this\s+provision|for\s+(?:this|the)\s+purpose",
    re.I,
)
# "Maximum accumulation for this provision will be 400 days" after a sentence about retiree
# insurance: the figure belongs to the benefit, not to the sick leave cap.
_BENEFIT_BEFORE = re.compile(r"retire|severance|insurance|coverage", re.I)


def sick_days_max(pages: Sequence[Page]) -> Term | None:
    hits = []
    for page, m in _hits(pages, _SICK_MAX):
        sentence = sentence_at(page.text, m.start(), m.end())
        if not re.search(r"sick", _context(page, m, 200, 40), re.I) or _NOT_CAP.search(sentence):
            continue
        if re.search(r"this\s+provision|purpose", sentence, re.I) and _BENEFIT_BEFORE.search(
            page.text[max(0, m.start() - 400) : m.start()]
        ):
            continue
        n = to_int(m.group("n") or m.group("n2") or m.group("n3") or m.group("n4"))
        if n is not None and 60 <= n <= 600:
            hits.append(_Hit(n, page.number, m.start(), m.end(), 0))
    for page, m in _hits(pages, _UNLIMITED):
        sentence = sentence_at(page.text, m.start(), m.end())
        # "is not designed to give unlimited sick leave"
        negated = re.search(r"\bnot\b[^.;]{0,60}?(?:unlimited|without\s+limit)", sentence, re.I)
        if re.search(r"sick", sentence, re.I) and not _NOT_CAP.search(sentence) and not negated:
            hits.append(_Hit(None, page.number, m.start(), m.end(), 0))
    return _choose("sick_days_max", pages, hits)


# Work year --------------------------------------------------------------------------------------

_WORK_YEAR = re.compile(
    rf"(?:teacher(?:['’]?s)?\s+)?(?:work|contract|school|duty|teacher)\s+(?:year|calendar|days)\b{FILL}{{0,90}}?"
    rf"(?:consist\s+of|be|is|not\s+exceed|include|total|of)\b{FILL}{{0,40}}?(?P<n>{NUM})\s*"
    r"(?:\w+\s+){0,2}?(?:days|workdays)"
    rf"|(?P<n2>{NUM})\s*(?:contract(?:ual|ed)?|work(?:ing)?|duty|teacher|service)\s+days"
    # "(186) Total number of days in teacher contract year", "the 186-day work year"
    r"|"
    r"\(?(?P<n3>\d{3})\)?\s*total\s+(?:number\s+of\s+)?days\s+in\s+(?:the\s+)?teacher\s+contract\s+year"
    r"|(?P<n4>\d{3})\s*-\s*day\s+(?:work|contract|teacher)\s+year"
    # "2. School Year 182 days"
    r"|school\s+year\s+(?P<n5>\d{3})\s+days"
    # "a regular teacher's contract is one hundred eighty-three (183) days", "the term of this
    # contract shall be 184 days", "Teachers shall be paid for 183 days of work" (Indiana)
    rf"|(?:teacher['’]?s\s+contract|term\s+of\s+(?:this|the)\s+contract)\s+(?:is|shall\s+be)\s+(?P<n6>{NUM})\s*days"
    rf"|paid\s+for\s+(?P<n7>{NUM})\s*days\s+of\s+work",
    re.I,
)
_NOT_TEACHER_YEAR = re.compile(
    r"classified|bus\s|secretar|custodian|tutor|counselor|psycholog|nurse|librarian|ISGI|"
    r"assistant|aide|"
    r"para-?(?:professional|educator)|"
    r"per\s+diem|divided\s+by|"
    r"extended|supplemental|summer|seniority|accrue|accumulat|leave|buy-?out|present\s+value|"
    r"specialist|coordinator|expul|suspen|holidays|no\s+longer\s+than|acting|"
    r"instructional\s+year|identified\s+in\s+section|substitute|days\s+students|students\s+are|"
    r"2023-2024|2022-2023|maximum\s+use|use\s+in\s+any|sick",
    re.I,
)
# "180 days of instruction", "178 days with pupils in attendance": days with students, not the
# teacher work year.
_STUDENT_DAYS_AFTER = re.compile(
    r"\s*\)?\s*(?:\w+\s+)?(?:days?\s+)?(?:(?:of|with)\s+(?:student\s+|pupil\s+)?"
    r"(?:direct\s+)?(?:instruction|students?|pupils?)|instructional|in\s+session"
    r"|(?:student|pupil)\s+(?:contact\s+|attendance\s+|instructional\s+)?days)",
    re.I,
)
_TOTAL_AFTER = re.compile(
    rf"^{FILL}{{0,160}}?\bfor\s+a\s+total\s+of\s+(?P<t>{NUM})\s*(?:\w+\s+)?days", re.I
)
_PLUS_AFTER = re.compile(
    rf"^\s*(?:\w+\s+){{0,6}}?(?:plus\s+(?P<p>{NUM})\s*(?:\w+\s+){{0,2}}?days"
    rf"|and\s+(?P<q>{NUM})\s*(?:additional\s+)?days?\s+(?:of\s+)?(?:teacher|professional|in-?service|staff|work|training))",
    re.I,
)
_RETURNING_AFTER = re.compile(
    rf"^{FILL}{{0,40}}?\bwith\s+(?:{WORDS}\s+(?=\d))?(?P<r>{NUM})\s*days\s+for\s+returning", re.I
)


def _adjust_work_days(text: str, end: int, n: int) -> int:
    """ "180 days plus three (3) teacher days", "... for a total of 185 days", "188 days, with
    184 days for returning employees": the teacher year is the total, or the returning figure."""
    after = text[end : end + 240]
    if (
        (m := _TOTAL_AFTER.match(after))
        and (t := to_int(m.group("t"))) is not None
        and 175 <= t <= 200
    ):
        return t
    if (
        (m := _RETURNING_AFTER.match(after))
        and (r := to_int(m.group("r"))) is not None
        and 175 <= r <= 200
    ):
        return r
    if (
        (m := _PLUS_AFTER.match(after))
        and (p := to_int(m.group("p") or m.group("q"))) is not None
        and 1 <= p <= 15
    ):
        return n + p
    return n


def work_days(pages: Sequence[Page]) -> Term | None:
    hits = []
    for page, m in _hits(pages, _WORK_YEAR):
        raw = (
            m.group("n")
            or m.group("n3")
            or m.group("n4")
            or m.group("n5")
            or m.group("n6")
            or m.group("n7")
        )
        n = to_int(raw or m.group("n2"))
        if n is None or not 170 <= n <= 200 or _NOT_TEACHER_YEAR.search(_near(page, m)):
            continue
        group = next(g for g in ("n", "n2", "n3", "n4", "n5", "n6", "n7") if m.group(g))
        # "their 184 or 185 contracted days": no single figure.
        before = page.text[max(0, m.start(group) - 12) : m.start(group)]
        if re.search(r"\bor\s*$|\d\s*[-–]\s*$", before) or re.match(
            r"\s*(?:or\s+|[-–]\s*)\d", page.text[m.end(group) :]
        ):
            continue
        # Two-column scans interleave clauses: "the title 'Acting' for no longer than one hundred
        # ... eighty (180) work days" belongs to an acting appointment, not the work year.
        if re.search(r"\bActing\b|no\s+longer\s+than", sentence_at(page.text, m.start(), m.end())):
            continue
        adjusted = _adjust_work_days(page.text, m.end(), n)
        # Days with students only count when the clause goes on to give the total.
        if adjusted == n and _STUDENT_DAYS_AFTER.match(page.text, m.end(group)):
            continue
        n = adjusted
        # A teacher year past 195 days counts holidays or a twelve-month calendar.
        if not 175 <= n <= 195:
            continue
        # "183 days for returning teachers and 184 days for new teachers"
        close = page.text[max(0, m.start(group) - 60) : m.end(group) + 40]
        if re.search(
            r"new\s+(?:\w+\s+)?(?:hires?|teachers?|employees?)|first\s+year\s+of\s+(?:teaching|"
            r"employment)"
            r"|(?:teachers?|employees?)\s+new\s+to",
            close,
            re.I,
        ) and not re.search(r"returning|except\s+for\s+new", close, re.I):
            continue
        hits.append(_Hit(n, page.number, m.start(), m.end(), 0 if raw else 1))
    return _choose("work_days", pages, hits)


# Personal leave ---------------------------------------------------------------------------------

_PERSONAL = re.compile(
    rf"(?P<n>{NUM})\s*(?:[\w*-]+\s+){{0,3}}?(?:days?['’]?\s+(?:of\s+)?(?:[\w*-]+\s+){{0,2}}?(?:leave\s+)?(?:with\s+pay\s+)?(?:for\s+)?"
    r"personal\s+(?:leave|business)|personal\s+(?:leave\s+)?days?)"
    rf"|personal\s+leave{FILL}{{0,60}}?(?:not\s+exceed|up\s+to|of|granted|receive|entitled\s+to)\s+"
    rf"(?:not\s+more\s+than\s+|up\s+to\s+)?(?P<n2>{NUM})\s*(?:\w+\s+){{0,2}}?days?"
    # "three (3) working days per year with pay for personal leave", "four (4) days with pay for
    # personal leave", "three (3) days per school year of personal leave"
    rf"|(?P<n3>{NUM})\s*(?:work(?:ing)?\s+)?days?\s+(?:(?:per|each)\s+(?:school\s+)?year\s+)?"
    r"(?:(?:with\s+pay\s+)?for|of)\s+personal",
    re.I,
)
_NOT_PERSONAL_GRANT = re.compile(
    r"carr(?:y|ied)\s*over|carryover|roll\s*over|rollover|(?<!non-)(?<!non)accumulat|"
    r"maximum\s+of|available|after\s+"
    r"(?:April|March|May)|employed\s+after|prorat|part[- ]time|only|in\s+advance|prior\s+to|notice|"
    r"consecutive|convert|unused|before|after|per\s+day|teachers\s+per|percent|%|stipend|\$|"
    r"remaining|(?<!not\s)more\s+than|in\s+excess|for\s+each\s+requested|required\s+to\s+use|"
    r"instead\s+of|"
    r"association|union\b|president|representative|\busing\b|\bor\s+(?:two|three|more)\b|advance|"
    r"additional|exchange|contribut|half|emergency|extend|field\s+trip|bonus|refund|tutor|"
    r"religious|"
    r"in\s+addition|\bearn|rate\s+of|apply|may\s+use|use\s+up\s+to|in\s+lieu|sick\s+day|"
    r"reduction|interview|lay-?off|borrow|substitute|pro-?rat|fewer\s+days|per\s+week|part[- ]time|"
    r"identified\s+in\s+section|with\s+the\s+exception|\baddition\b|bereave|funeral|death|"
    r"in\s+a\s+row|consecutive|adoption|"
    r"first\s*(?:\(\d\)\s*)?year|illness|trade|maximum\s+allowed|coordinator|director|supervisor|"
    r"administrator|principal|secretar|clerk|custodian|\baides?\b|nurse",
    re.I,
)


_OTHER_POSITION = re.compile(
    r"substitute|coordinator|director|supervisor|administrator|principal|secretar|clerk|custodian|"
    r"\baides?\b|nurse|para(?:professional|educator)|assistant|athletic\s+trainer|tutor",
    re.I,
)


def personal_days(pages: Sequence[Page]) -> Term | None:
    hits = []
    for page, m in _hits(pages, _PERSONAL):
        n = to_int(m.group("n") or m.group("n2") or m.group("n3"))
        near = _near(page, m)
        if n is None or not 1 <= n <= 10 or _NOT_PERSONAL_GRANT.search(near):
            continue
        # The grant may belong to another position named earlier in the sentence ("The permanent
        # substitute shall receive ... and will be entitled to two (2) personal days").
        if _OTHER_POSITION.search(sentence_at(page.text, m.start(), m.end(), 500)):
            continue
        yearly = re.search(
            r"\b(?:per|each|a|any|every|during\s+(?:the|each))\s+(?:school\s+|contract\s+|"
            r"service\s+)?year|annually",
            near,
            re.I,
        )
        grant = re.search(
            r"entitled|grant|receive|allow|shall\s+(?:have|be\s+provided)|provided|credited|"
            r"permitted|"
            r"personal\s+leave\s+shall\s+not\s+exceed",
            near,
            re.I,
        )
        if not grant:
            continue
        hits.append(_Hit(n, page.number, m.start(), m.end(), 0 if yearly else 1))
    return _choose("personal_days", pages, hits)


# Agreement term ---------------------------------------------------------------------------------

_MONTHS = {
    m: i
    for i, m in enumerate(
        ["january", "february", "march", "april", "may", "june", "july", "august", "september",
         "october", "november", "december"],
        1,
    )
}  # fmt: skip
DATE = (
    r"(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)"
    r"\s+\d{1,2}\s*,?\s*20\d\d|\d{1,2}/\d{1,2}/20\d\d)"
)
_RANGE = re.compile(
    rf"(?P<a>{DATE})(?:[^.;$]|(?<=\d)\s*:|(?<=[ap])\.(?=m)|(?<=m)\.){{0,80}}?(?:through|thru|until|to|and\s+(?:ending|expiring|shall\s+"
    rf"(?:expire|terminate|end))(?:\s+on)?|[—–-])\s*(?:midnight,?\s*|12:00\s*\w*\s*,?\s*(?:midnight,?\s*)?)?"
    rf"(?:\d{{1,2}}\s*:\s*\d\d\s*[ap]\.?\s*m\.?,?\s*)?(?:on\s+)?(?P<b>{DATE})",
    re.I,
)
_END_ONLY = re.compile(rf"effective\s+through\s+(?P<b>{DATE})", re.I)
_NOT_TERM = re.compile(
    r"coverage\s+period|salary|base|\$|stipend|insurance|premium|plan\s+year|calendar|tuition|"
    r"school\s+year\s+is|for\s+the\s+period|excerpts",
    re.I,
)


def parse_date(text: str) -> dt.date | None:
    text = re.sub(r"\s+", " ", text.strip())
    m = re.fullmatch(r"([A-Za-z]+) (\d{1,2}) ?,? ?(20\d\d)", text)
    try:
        if m:
            return dt.date(int(m.group(3)), _MONTHS[m.group(1).lower()], int(m.group(2)))
        m = re.fullmatch(r"(\d{1,2})/(\d{1,2})/(20\d\d)", text)
        if m:
            return dt.date(int(m.group(3)), int(m.group(1)), int(m.group(2)))
    except (KeyError, ValueError):
        return None
    return None


def agreement_term(pages: Sequence[Page]) -> tuple[Term | None, Term | None]:
    """Start and end dates. Several ranges appear (old duration clauses left in, salary years,
    insurance plan years); the agreement is the range from the cover or a duration clause that
    ends latest, lasts one to five years and is not about pay or insurance."""
    candidates: list[tuple[dt.date, dt.date | None, Page, re.Match[str]]] = []
    for page in pages:
        if page.toc and page.number > 2:  # a cover page may carry stray dot leaders
            continue
        for start in re.finditer(DATE, page.text, re.I):
            m = _RANGE.match(page.text, start.start())
            if not m or re.search(DATE, page.text[m.end("a") : m.start("b")], re.I):
                continue
            a, b = parse_date(m.group("a")), parse_date(m.group("b"))
            if not a or not b or not (300 <= (b - a).days <= 5 * 366 + 2):
                continue
            ctx = _context(page, m, 120, 60)
            cover = page.number <= 2
            clause = re.search(
                r"agreement|contract|effect|duration|term\b|expire|terminat", ctx, re.I
            )
            if (cover or clause) and not _NOT_TERM.search(
                sentence_at(page.text, m.start(), m.end())
            ):
                candidates.append((b, a, page, m))
        if page.number <= 2:
            for m in _END_ONLY.finditer(page.text):
                b = parse_date(m.group("b"))
                if b:
                    candidates.append((b, None, page, m))
    if not candidates:
        return None, None
    latest = max(c[0] for c in candidates)
    top = [c for c in candidates if c[0] == latest]
    starts = Counter(c[1] for c in top if c[1] is not None)
    end_c = top[0]
    end = Term(
        "term_end",
        latest.isoformat(),
        sentence_at(end_c[2].text, end_c[3].start(), end_c[3].end()),
        end_c[2].number,
    )
    if not starts:
        return None, end
    ranked = starts.most_common()
    if len(ranked) > 1 and ranked[0][1] == ranked[1][1]:
        return None, end
    start_date = ranked[0][0]
    sc = next(c for c in top if c[1] == start_date)
    start_term = Term(
        "term_start",
        start_date.isoformat(),
        sentence_at(sc[2].text, sc[3].start(), sc[3].end()),
        sc[2].number,
    )
    return start_term, end


# --------------------------------------------------------------------------------------------- all

FIELDS = (
    "term_start",
    "term_end",
    "work_days",
    "sick_days_per_year",
    "sick_days_max",
    "personal_days",
)


def read_terms(raw_pages: Sequence[str]) -> dict[str, Term]:
    pages = prepare(raw_pages)
    start, end = agreement_term(pages)
    found = {
        "term_start": start,
        "term_end": end,
        "work_days": work_days(pages),
        "sick_days_per_year": sick_days_per_year(pages),
        "sick_days_max": sick_days_max(pages),
        "personal_days": personal_days(pages),
    }
    return {k: v for k, v in found.items() if v is not None}
