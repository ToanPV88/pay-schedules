"""Automatic checks run before a schedule may be published (PLAN Công đoạn 5, bước Validate).

Every check returns a list of :class:`Issue`; an empty list from :func:`validate` means the
schedule may be published. Any issue sends it to ``review_queue`` with the issue messages as
reasons. The checks:

1. ``monotonic_step``: within a lane, pay never falls as the step rises;
   ``monotonic_lane``: at a step, pay never falls from a lane to one with a higher
   qualification (D-024: when most lane labels read as degree and units, e.g. ``BA+30`` or
   ``BA+45 OR MA``, only lanes of the same track whose qualification clearly dominates are
   compared; otherwise lanes are compared in source order). A cell carrying a note is an
   accepted exception, and a fall of at most ``TOLERANCE_CENTS`` is rounding in the source.
2. ``cell_count``: every step × lane has a cell; a blank cell must carry a note.
3. ``range``: every amount is plausible for the pay basis (annual pay is not hourly or daily).
4. ``school_year``: readable, not after next school year, and (unless the source is an
   authoritative history, D-018) not older than the schedule already published.
5. ``double_extraction``: two independent extractions agree cell by cell
   (:func:`compare_extractions`; not applicable to deterministic state files).
6. ``start_change``: starting pay moved more than 20 % against the previous school year.
7. ``staff``: the title or a column heading names administrators (D-195).
"""

from __future__ import annotations

import datetime as dt
import re
from collections.abc import Iterable
from dataclasses import dataclass
from itertools import pairwise

from pay_pipeline.schedules.model import ScheduleDraft, school_year_start

# Plausible amounts per pay basis, in cents. Annual: below any state minimum for a full-time
# teacher is not an annual figure (an hourly or daily rate slipped in); above any known
# district maximum needs a human look.
RANGES: dict[str, tuple[int, int]] = {
    "annual": (15_000_00, 250_000_00),
    "monthly": (1_250_00, 30_000_00),
    "daily": (75_00, 1_500_00),
    "hourly": (10_00, 250_00),
}
MAX_ANNUAL_SPREAD_RATIO = 4.0
"""Annual schedules whose top cell exceeds 4× their bottom cell are held for review (D-191): real
teacher scales span roughly 1.2×–3.0×; larger ratios usually signal an OCR extra digit or an
administrator/total-compensation column glued onto the grid."""
START_CHANGE_LIMIT = 0.20
TOLERANCE_CENTS = 10_00
"""A fall of at most $10 is rounding in the source (Kentucky pays to the cent: $91,493.01 then
$91,493.00), not a reading error (D-024)."""
LANE_RANK_SHARE = 0.75
"""Share of lane labels that must read as degree and units before lanes are compared by rank."""


@dataclass(frozen=True)
class Issue:
    code: str
    message: str


def _fmt(cents: int) -> str:
    return f"${cents / 100:,.2f}"


# One word of a lane label that states degree and units: "BA", "BA+30", "BA<45", "<BA",
# "BA+75+MA+PHD", "MA+60+17", "BA+CRED". CRED/PRELIM after "+" only say the credential is held.
# A bare number ("195 DAYS", "Column 3") is not units: it stays in the track.
_EDU_WORD = re.compile(r"^<?(BA|MA|2MA|PHD)(<\d+)?(\+(BA|MA|2MA|PHD|CRED|PRELIM|\d+))*$")
_DEGREE = {"BA": 1.0, "MA": 2.0, "2MA": 2.5, "PHD": 3.0}
# Words that do not make a separate track: a credentialed lane is the regular lane.
_NEUTRAL_WORDS = frozenset({"CRED", "PRELIM", "DEGREE"})
_NEUTRAL_PHRASES = ("FULL STEP", "WHOLE YR")


@dataclass(frozen=True)
class LaneRank:
    """Qualification read from a lane label, and the track the lane belongs to.

    ``degree`` is None when the label has no degree to read ("Rank II", "Column 3", "NON-CRED").
    ``units`` counts from ``base``, the degree the label starts with: "MA+30" is 30 units past
    the MA, "BA+75+MA" 75 units past the BA, so units are only compared between labels with the
    same base. ``units`` is None for "BA<45" (fewer than 45 units: not a number to compare).
    The track is what is left of the label once degree and units are removed: "NON-CRED",
    "SPED", "195 DAYS", "INTERN/ EMERG"... Lanes of different tracks are separate schedules
    printed side by side (a non-credentialed lane may pay more than the first credentialed one),
    so they are never compared with each other.
    """

    degree: float | None
    units: int | None
    base: str
    track: str

    def dominates(self, other: LaneRank) -> bool:
        """Clearly a higher qualification than the other lane, in the same track."""
        if self.degree is None or other.degree is None or self.track != other.track:
            return False
        if self.units is None or other.units is None:
            return False
        if self.base == other.base:
            at_least = self.degree >= other.degree and self.units >= other.units
            return at_least and (self.degree, self.units) != (other.degree, other.units)
        # Different bases ("MA+30" and "BA+45"): only bare degrees compare (PHD > MA > BA).
        return self.units == other.units == 0 and self.degree > other.degree


# Spelled-out degrees and hours (Oklahoma's state book: "Bach.+ 15 Hrs", "NBCT Mast. Degree",
# "Master's + National Board Certification") read as the short forms above.
_SPELLED = (
    (re.compile(r"\bBACH(?:ELOR)?(?:'?S)?\.?(?=\W|$)"), "BA"),
    (re.compile(r"\bMAST(?:ER)?(?:'?S)?\.?(?=\W|$)"), "MA"),
    (re.compile(r"\bDOCT(?:OR(?:'?S|ATE)?)?\.?(?=\W|$)"), "PHD"),
    (re.compile(r"\s*\+\s*(\d+)\s*(?:HRS|HOURS)\b"), r"+\1"),
    (re.compile(r"(?:\+\s*)?NATIONAL BOARD CERTIFI\w*"), " NBCT"),
)


def lane_rank(label: str) -> LaneRank:
    text = " ".join(label.upper().split())
    for phrase in _NEUTRAL_PHRASES:
        text = text.replace(phrase, " ")
    for pattern, short in _SPELLED:
        text = pattern.sub(short, text)
    first: str | None = None
    alternative = False
    track: list[str] = []
    for word in text.split():
        if word == "OR":
            alternative = True
        elif _EDU_WORD.match(word):
            # "BA+45 OR MA": the alternatives are equivalent; the first one is read.
            if first is None and not alternative:
                first = word
        elif word not in _NEUTRAL_WORDS:
            track.append(word)
    key = re.sub(r"[^A-Z0-9]", "", "".join(track))
    if first is None:
        return LaneRank(None, 0, "", key)
    below = first.startswith("<")  # "<BA": less than a bachelor's degree
    parts = first.lstrip("<").split("+")
    base = parts[0].split("<")[0]
    degree = 0.0 if below else _DEGREE[base]
    units: int | None = None if "<" in parts[0] else 0
    for part in parts[1:]:
        if part in _DEGREE:
            degree = max(degree, _DEGREE[part])
        elif part.isdigit() and units is not None:
            units += int(part)
    return LaneRank(degree, units, ("<" if below else "") + base, key)


def _falls(before: int, after: int) -> bool:
    return after < before - TOLERANCE_CENTS


def _lanes_by_rank(s: ScheduleDraft, ranks: list[LaneRank]) -> list[Issue]:
    issues: list[Issue] = []
    for step in range(len(s.steps)):
        for low in range(len(s.lanes)):
            for high in range(len(s.lanes)):
                if not ranks[high].dominates(ranks[low]):
                    continue
                a, b = s.cells.get((step, low)), s.cells.get((step, high))
                if a is None or b is None or a.amount_cents is None or b.amount_cents is None:
                    continue
                if a.note or b.note or not _falls(a.amount_cents, b.amount_cents):
                    continue
                issues.append(
                    Issue(
                        "monotonic_lane",
                        f"Lương giảm khi lên lane trình độ cao hơn: bậc {s.steps[step].label_raw},"
                        f" {s.lanes[low].label_raw!r} {_fmt(a.amount_cents)}"
                        f" → {s.lanes[high].label_raw!r} {_fmt(b.amount_cents)}",
                    )
                )
    return issues


def _lanes_in_order(s: ScheduleDraft) -> list[Issue]:
    # Lanes are usually printed lowest qualification first; some schedules (Kentucky ranks,
    # "Doctorate" first) print them highest first. Highest-first is accepted only when it is
    # clearly the pattern (at least 3 falling pairs and 3x more falling than rising pairs);
    # every pair must then follow that direction.
    issues: list[Issue] = []
    rising = falling = 0
    for step in range(len(s.steps)):
        row = [a for ln in range(len(s.lanes)) if (a := s.amount(step, ln)) is not None]
        rising += sum(y > x for x, y in pairwise(row))
        falling += sum(y < x for x, y in pairwise(row))
    sign = -1 if falling >= 3 and falling >= 3 * rising else 1
    for step in range(len(s.steps)):
        prev: tuple[int, int] | None = None
        for lane in range(len(s.lanes)):
            cell = s.cells.get((step, lane))
            if cell is None or cell.amount_cents is None:
                continue
            if prev is not None and not cell.note:
                before, after = (prev[1], cell.amount_cents)
                if sign < 0:
                    before, after = after, before
                if _falls(before, after):
                    issues.append(
                        Issue(
                            "monotonic_lane",
                            f"Lương đổi chiều giữa hai lane: bậc {s.steps[step].label_raw},"
                            f" {s.lanes[prev[0]].label_raw!r} {_fmt(prev[1])}"
                            f" → {s.lanes[lane].label_raw!r} {_fmt(cell.amount_cents)}",
                        )
                    )
            prev = (lane, cell.amount_cents)
    return issues


def check_monotonic(s: ScheduleDraft) -> list[Issue]:
    issues: list[Issue] = []
    for lane in s.lane_indexes():
        prev: tuple[int, int] | None = None
        for step in range(len(s.steps)):
            cell = s.cells.get((step, lane))
            if cell is None or cell.amount_cents is None:
                continue
            if prev is not None and _falls(prev[1], cell.amount_cents) and not cell.note:
                where = s.lanes[lane].label_raw if lane is not None else "(no lane)"
                issues.append(
                    Issue(
                        "monotonic_step",
                        f"Lương giảm khi tăng bậc: lane {where!r}, bậc"
                        f" {s.steps[prev[0]].label_raw} {_fmt(prev[1])}"
                        f" → bậc {s.steps[step].label_raw} {_fmt(cell.amount_cents)}",
                    )
                )
            prev = (step, cell.amount_cents)
    if s.lanes:
        ranks = [lane_rank(ln.label_raw) for ln in s.lanes]
        readable = sum(r.degree is not None for r in ranks)
        if readable >= LANE_RANK_SHARE * len(ranks):
            issues += _lanes_by_rank(s, ranks)
        else:
            issues += _lanes_in_order(s)
    return issues


def check_cell_count(s: ScheduleDraft) -> list[Issue]:
    issues: list[Issue] = []
    if not s.steps:
        return [Issue("cell_count", "Bảng không có bậc nào")]
    expected = {(st, ln) for st in range(len(s.steps)) for ln in s.lane_indexes()}
    missing = expected - set(s.cells)
    extra = set(s.cells) - expected
    unmarked = [k for k, c in s.cells.items() if c.amount_cents is None and not c.note]
    if missing:
        issues.append(
            Issue("cell_count", f"Thiếu {len(missing)} ô trên {len(expected)} (bậc × lane)")
        )
    if extra:
        issues.append(Issue("cell_count", f"{len(extra)} ô nằm ngoài lưới bậc × lane"))
    if unmarked:
        issues.append(Issue("cell_count", f"{len(unmarked)} ô trống không có ghi chú"))
    if all(c.amount_cents is None for c in s.cells.values()):
        issues.append(Issue("cell_count", "Bảng không có ô nào có số tiền"))
    return issues


_MONEY_IN_LABEL = re.compile(r"\$?\d{1,3},\d{3}")


def check_labels(s: ScheduleDraft) -> list[Issue]:
    """Lane labels must read as headings: no amounts in them, not a sentence."""
    issues = []
    bad = [
        ln.label_raw
        for ln in s.lanes
        if _MONEY_IN_LABEL.search(ln.label_raw) or len(ln.label_raw) > 90
    ]
    if bad:
        issues.append(Issue("lane_label", f"Nhãn lane không giống tiêu đề cột: {bad[0][:80]!r}"))
    labels = [" ".join(ln.label_raw.lower().split()) for ln in s.lanes]
    dupes = sorted({x for x in labels if labels.count(x) > 1})
    if dupes:
        issues.append(Issue("lane_label", f"Nhiều lane cùng nhãn {dupes[0]!r}: thiếu tiêu đề cột"))
    bare = [x for x in labels if x in _BARE_LABELS]
    if bare == ["salary"] and len(labels) == 1:
        bare = []  # one salary column and no lanes (New York contracts, D-068)
    if bare:
        # "RANK" alone: the lane's own name (DR, II, MA...) was lost from the heading.
        issues.append(Issue("lane_label", f"Nhãn lane thiếu tên: {bare[0]!r}"))
    return issues


_BARE_LABELS = frozenset({"rank", "class", "lane", "column", "step", "schedule", "salary"})


_STEP_NUMBER = re.compile(r"^\D{0,6}(\d{1,2})")
_DOUBLED_STEP = re.compile(r"^(\d)\1$")


def check_steps(s: ScheduleDraft) -> list[Issue]:
    """A table that starts at a high step may have lost its first rows.

    A first row the source itself marks as the entry level (Hawaii: "(ENTRY LEVEL) 4") is the
    start of the table, whatever its number. Also catches PDF double-rendered bold step labels
    such as ``00, 11, 22, 33...`` (D-194).
    """
    issues: list[Issue] = []
    if not s.steps:
        return issues
    labels = [st.label_raw.strip() for st in s.steps]
    doubled = [_DOUBLED_STEP.match(lb) for lb in labels[:6]]
    if len(doubled) >= 4 and all(m is not None for m in doubled):
        digits = [int(m.group(1)) for m in doubled if m is not None]
        if all(b == a + 1 for a, b in pairwise(digits)):
            issues.append(
                Issue(
                    "step_start",
                    f"Nhãn bậc bị lặp chữ số ({', '.join(labels[:4])}…): lỗi đọc chữ in đậm PDF",
                )
            )
    if "ENTRY" in s.steps[0].label_raw.upper():
        return issues
    m = _STEP_NUMBER.match(s.steps[0].label_raw)
    if m and int(m.group(1)) > 2:
        issues.append(
            Issue("step_start", f"Bảng bắt đầu ở bậc {s.steps[0].label_raw}: có thể thiếu hàng đầu")
        )
    return issues


_ADMIN_WORDS = re.compile(
    r"superintendent|principal|\bdirectors?\b|\bchief\b|\bmanagement\b|\bcabinet\b|administrator",
    re.I,
)


def check_staff(s: ScheduleDraft) -> list[Issue]:
    """A title or column heading naming administrators is not a teacher schedule (D-195)."""
    if s.schedule_type != "teacher":
        return []
    for text in [s.title, *(ln.label_raw for ln in s.lanes)]:
        if _ADMIN_WORDS.search(text):
            return [
                Issue("staff", f"Có vẻ là bảng lương quản lý, không phải giáo viên: {text[:80]!r}")
            ]
    return []


def check_range(s: ScheduleDraft) -> list[Issue]:
    low, high = RANGES[s.pay_basis]
    amounts = [c.amount_cents for c in s.cells.values() if c.amount_cents is not None]
    issues: list[Issue] = []
    out = [a for a in amounts if not low <= a <= high]
    if out:
        issues.append(
            Issue(
                "range",
                f"{len(out)} ô ngoài khoảng hợp lý cho lương {s.pay_basis}"
                f" ({_fmt(low)}–{_fmt(high)}), vd. {_fmt(min(out))} / {_fmt(max(out))}",
            )
        )
    elif s.pay_basis == "annual" and len(amounts) >= 2:
        lo, hi = min(amounts), max(amounts)
        if lo > 0 and hi / lo > MAX_ANNUAL_SPREAD_RATIO:
            issues.append(
                Issue(
                    "range",
                    f"Biên độ lương năm quá lớn ({hi / lo:.1f}×, {_fmt(lo)} → {_fmt(hi)}):"
                    " cần kiểm tra tay trước khi publish",
                )
            )
    return issues


def current_school_year_start(today: dt.date) -> int:
    """School years start on 1 July (the fiscal year used by state finance offices)."""
    return today.year if today.month >= 7 else today.year - 1


def check_school_year(
    s: ScheduleDraft,
    today: dt.date,
    published_year: str | None = None,
    allow_history: bool = False,
) -> list[Issue]:
    try:
        start = school_year_start(s.school_year)
    except ValueError as exc:
        return [Issue("school_year", str(exc))]
    issues = []
    if start > current_school_year_start(today) + 1:
        issues.append(Issue("school_year", f"Năm học {s.school_year} ở quá xa trong tương lai"))
    current = current_school_year_start(today)
    # A published table of a coming year (a multi-year contract read before D-070) does not make
    # the table of the year in force an "older" one: compare with the year in force instead.
    published_start = school_year_start(published_year) if published_year else None
    if published_start is not None and published_start > current:
        published_start = current
    if published_start is not None and not allow_history and start < published_start:
        issues.append(
            Issue(
                "school_year",
                f"Năm học {s.school_year} cũ hơn bảng đang published ({published_year})",
            )
        )
    return issues


def start_salary(s: ScheduleDraft) -> int | None:
    """Pay at the first step, in the lowest lane that has an amount there."""
    if not s.steps:
        return None
    for lane in s.lane_indexes():
        amount = s.amount(0, lane)
        if amount is not None:
            return amount
    return None


def check_start_change(s: ScheduleDraft, previous_start_cents: int | None) -> list[Issue]:
    current = start_salary(s)
    if current is None or not previous_start_cents:
        return []
    change = (current - previous_start_cents) / previous_start_cents
    if abs(change) <= START_CHANGE_LIMIT:
        return []
    return [
        Issue(
            "start_change",
            f"Lương khởi điểm đổi {change:+.1%} so với năm trước"
            f" ({_fmt(previous_start_cents)} → {_fmt(current)})",
        )
    ]


def _label(text: str) -> str:
    return "".join(text.lower().split())


def compare_extractions(a: ScheduleDraft, b: ScheduleDraft) -> list[Issue]:
    """Cell-by-cell agreement of two independent readings of the same document.

    Lane headers may be grouped differently by two readers, so only their number is compared;
    step labels (spaces ignored) and every cell must match.
    """
    issues: list[Issue] = []
    if a.school_year != b.school_year:
        issues.append(
            Issue("double_extraction", f"Năm học lệch: {a.school_year} / {b.school_year}")
        )
    same_steps = [_label(x.label_raw) for x in a.steps] == [_label(x.label_raw) for x in b.steps]
    if len(a.lanes) != len(b.lanes) or not same_steps:
        issues.append(Issue("double_extraction", "Hai lần trích ra lưới bậc × lane khác nhau"))
        return issues
    differ = [k for k in set(a.cells) | set(b.cells) if a.cells.get(k) != b.cells.get(k)]
    if differ:
        issues.append(Issue("double_extraction", f"{len(differ)} ô lệch giữa hai lần trích"))
    return issues


def validate(
    s: ScheduleDraft,
    *,
    today: dt.date,
    previous_start_cents: int | None = None,
    published_year: str | None = None,
    allow_history: bool = False,
    second_extraction: ScheduleDraft | None = None,
) -> list[Issue]:
    issues: list[Issue] = []
    issues += check_cell_count(s)
    issues += check_monotonic(s)
    issues += check_labels(s)
    issues += check_staff(s)
    issues += check_steps(s)
    issues += check_range(s)
    issues += check_school_year(s, today, published_year, allow_history)
    issues += check_start_change(s, previous_start_cents)
    if second_extraction is not None:
        issues += compare_extractions(s, second_extraction)
    return issues


def summarize(issues: Iterable[Issue], limit: int = 3) -> list[str]:
    """One review reason per check: the first ``limit`` messages and how many more there are."""
    by_code: dict[str, list[str]] = {}
    for issue in issues:
        by_code.setdefault(issue.code, []).append(issue.message)
    reasons = []
    for code, messages in by_code.items():
        text = "; ".join(messages[:limit])
        if len(messages) > limit:
            text += f" (và {len(messages) - limit} chỗ khác)"
        reasons.append(f"[{code}] {text}")
    return reasons
