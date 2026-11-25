"""Job listings from school districts' own AppliTrack (Frontline) boards (D-137).

Two steps, both polite (robots.txt, per-host delay):

1. ``discover_board``: look at a district website (home page, then a few Employment / HR pages)
   for a link to its AppliTrack board, ``https://www.applitrack.com/<client>/onlineapp``.
2. ``fetch_board``: read the board's public listing feed
   (``<board>/jobpostings/Output.asp?all=1``, the script districts embed on their own sites;
   applitrack.com robots.txt only disallows ``/*/onlineapp/admin``) and keep teacher, coach and
   nurse openings.

Only a summary of each opening is kept: title, school, dates, a salary when the posting states
one, and the link to the posting. Descriptions, contact names and attachments are not stored.
Nothing here calls a model.
"""

from __future__ import annotations

import datetime as dt
import html as htmllib
import re
import threading
import time
from collections.abc import Callable, Iterable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlsplit

import httpx

from pay_pipeline.acquisition.http import FetchError, PoliteFetcher
from pay_pipeline.acquisition.policy import CrawlPolicy
from pay_pipeline.acquisition.shared import SharedPoliteFetcher, SharedThrottle
from pay_pipeline.catalog.d1sql import batched_insert, quote
from pay_pipeline.discover.crawl import extract_links, same_site
from pay_pipeline.pdf_pipeline.gather import reachable_website

BOARD_RE = re.compile(
    r"https?:(?:\\?/){2}((?:[a-z0-9-]+\.)?applitrack\.com)(?:\\?/)([A-Za-z0-9_-]{2,40})(?:\\?/)onlineapp",
    re.I,
)
# Not a district's board: AppliTrack's own demo and help clients.
NOT_BOARDS = {"devtt", "olacommon", "onlineapp", "jobpostings"}
JOB_PAGE_WORDS = ("employment", "careers", "career", "jobs", "job openings", "job postings",
                  "vacanc", "join our team", "work for", "work with us", "human resources",
                  "human-resources", "/hr", "personnel", "apply")  # fmt: skip
MAX_PAGES = 8


def board_url(host: str, client: str) -> str:
    return f"https://{host.lower()}/{client.lower()}/onlineapp"


def boards_in(text: str) -> list[str]:
    """AppliTrack board addresses written anywhere in a page (links, iframes, scripts)."""
    out: list[str] = []
    for m in BOARD_RE.finditer(text):
        host, client = m.group(1).lower(), m.group(2).lower()
        if client in NOT_BOARDS:
            continue
        url = board_url(host, client)
        if url not in out:
            out.append(url)
    return out


def _job_score(text: str, url: str) -> int:
    t = f"{text} {url}".lower().replace("-", " ").replace("_", " ")
    return sum(1 for w in JOB_PAGE_WORDS if w.replace("-", " ") in t)


@dataclass
class Discovery:
    district_id: int
    board: str | None
    found_on: str | None
    pages: int
    status: str  # found | none | no_website | unreachable | error


def discover_board(district_id: int, website: str | None, fetcher: PoliteFetcher) -> Discovery:
    """The district's AppliTrack board, from its home page or a few employment pages."""
    if not website:
        return Discovery(district_id, None, None, 0, "no_website")
    site = reachable_website(fetcher, website)
    if not site:
        return Discovery(district_id, None, None, 0, "unreachable")
    if not urlsplit(site).path:
        site += "/"
    frontier: list[tuple[int, str]] = [(100, site)]
    seen = {site}
    pages = 0
    fetched_any = False
    while frontier and pages < MAX_PAGES:
        frontier.sort(key=lambda x: -x[0])
        _, url = frontier.pop(0)
        try:
            page = fetcher.get(url)
        except FetchError:
            continue
        pages += 1
        fetched_any = True
        if "html" not in (page.headers.get("content-type") or "html"):
            continue
        html = page.content.decode("utf-8", "replace")
        found = boards_in(html)
        if found:
            return Discovery(district_id, found[0], page.final_url, pages, "found")
        for link in extract_links(html, page.final_url):
            if link.url in seen or not same_site(link.url, site):
                continue
            score = _job_score(link.text, link.url)
            if score > 0:
                seen.add(link.url)
                frontier.append((score, link.url))
    return Discovery(district_id, None, None, pages, "none" if fetched_any else "unreachable")


def discover(
    queue: list[dict[str, Any]],
    user_agent: str,
    *,
    workers: int = 16,
    deadline_seconds: float = 60 * 60,
    transport: httpx.BaseTransport | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> list[Discovery]:
    throttle = SharedThrottle(
        CrawlPolicy(user_agent=user_agent, min_delay_seconds=2.0), sleep=sleep
    )
    start = time.monotonic()
    results: dict[int, Discovery] = {}
    lock = threading.Lock()

    def run(row: dict[str, Any]) -> None:
        did = int(row["id"])
        if time.monotonic() - start > deadline_seconds:
            return
        with SharedPoliteFetcher(throttle, transport=transport, sleep=sleep, max_retries=1,
                                 max_bytes=5 * 1024 * 1024) as fetcher:  # fmt: skip
            try:
                r = discover_board(did, row.get("website") or None, fetcher)
            except Exception as exc:  # one district must not stop the batch
                r = Discovery(did, None, None, 0, "error")
                r.found_on = f"{exc}"[:200]
        with lock:
            results[did] = r

    with ThreadPoolExecutor(max_workers=workers) as pool:
        list(pool.map(run, queue))
    return [results[int(r["id"])] for r in queue if int(r["id"]) in results]


def boards_sql(found: Iterable[Discovery], checked_at: str) -> list[str]:
    """Upsert one row per checked district (board NULL when none was found, so it is not
    checked again until the row is old). Errors are not recorded."""
    rows = [
        (d.district_id, "applitrack" if d.board else None, d.board, d.found_on, checked_at)
        for d in found
        # Unreachable or no-website districts are recorded too (board NULL), so the daily run
        # retries them after 30 days instead of every day. Errors are not recorded.
        if d.status in ("found", "none", "unreachable", "no_website")
    ]
    head = ("INSERT INTO district_job_boards (district_id, provider, board, found_on, "
            "checked_at)")  # fmt: skip
    tail = (" ON CONFLICT (district_id) DO UPDATE SET provider = excluded.provider, "
            "board = excluded.board, found_on = excluded.found_on, "
            "checked_at = excluded.checked_at")  # fmt: skip
    return [s + ";" for s in batched_insert(head, rows, tail)]


# ---------------------------------------------------------------------------- listing feed


@dataclass
class RawPosting:
    job_id: str
    title: str
    position_type: str
    posted: str | None
    location: str
    closes: str | None
    district: str
    description: str


def _clean(fragment: str) -> str:
    text = re.sub(r"<br\s*/?>|</p>|</li>", " ", fragment, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    return " ".join(htmllib.unescape(text).replace("\xa0", " ").split())


def _field(chunk: str, label: str) -> str:
    m = re.search(
        rf"<span class=[\"']label[\"'][^>]*>\s*{label}:\s*</span>(.*?)(?:</li>|<br\s*/?>\s*<br)",
        chunk, re.I | re.S,
    )  # fmt: skip
    return _clean(m.group(1)) if m else ""


def _date(value: str) -> str | None:
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", value)
    if not m:
        return None
    try:
        return dt.date(int(m.group(3)), int(m.group(1)), int(m.group(2))).isoformat()
    except ValueError:
        return None


def feed_html(js: str) -> str:
    """The HTML the Output.asp script writes: join its ``document.write('...')`` pieces."""
    body = re.sub(r"'\);\s*document\.write\('", "", js)
    return body.replace("\\'", "'").replace('\\"', '"').replace("\\\\", "\\")


def parse_feed(js: str) -> list[RawPosting]:
    html = feed_html(js)
    out: list[RawPosting] = []
    parts = re.split(r"<ul class='postingsList' id='p", html)
    for chunk in parts[1:]:
        m = re.match(r"(\d+)_", chunk)
        title = re.search(r"id='wrapword'[^>]*>(.*?)</td>", chunk, re.S)
        if not m or not title:
            continue
        desc = re.search(r"id='DescriptionText\d+_'[^>]*>(.*?)(?:AppliTrackJobPostingAttachments|"
                         r"Email To A Friend|$)", chunk, re.S)  # fmt: skip
        out.append(
            RawPosting(
                job_id=m.group(1),
                title=_clean(title.group(1)),
                position_type=_field(chunk, "Position Type"),
                posted=_date(_field(chunk, "Date Posted")),
                location=_field(chunk, "Location"),
                closes=_date(_field(chunk, "Closing Date")),
                district=_field(chunk, "District"),
                description=_clean(desc.group(1)) if desc else "",
            )
        )
    return out


NOT_TEACHING = re.compile(
    r"\b(substitute|sub\b|student teach|teach(?:er|ing)? (?:assistant|aide|associate)|"
    r"para|aide|assistant teacher|intern|tutor)", re.I)  # fmt: skip
NOT_SPORT_COACH = re.compile(
    r"\b(instructional|academic|literacy|math|mathematics|reading|technology|learning|data|"
    r"behavior|behaviour|curriculum|teacher|instruction|life|career|college|graduation|"
    r"success|equity|esl|ell|stem|science|writing|digital|mentor|implementation|job|"
    r"tutoring|virtual|intervention|wellness|family|transition|attendance|sped)\s+coach",
    re.I,
)


# A coach opening names a sport or a team level; "ECE Implementation Coach", "Job Coach",
# "Virtual Coach" or "Tutoring Coach" do not.
SPORT_WORDS = re.compile(
    r"football|basketball|baseball|softball|soccer|volleyball|track|cross country|tennis|golf|"
    r"wrestling|swim|diving|lacrosse|cheer|poms?\b|dance|archery|bowling|hockey|rugby|"
    r"gymnastic|esports|athletic|spirit|bass fishing|rodeo|rifle|skiing|water polo|"
    r"\b(?:head|assistant|asst\.?|jv|varsity|freshman|sophomore)\b.{0,25}coach|"
    r"coach.{0,25}\b(?:head|assistant|jv|varsity)\b",
    re.I,
)


def occupation(p: RawPosting) -> str | None:
    """teacher / coach / nurse, from the title and position type; None for other jobs."""
    title = p.title
    both = f"{p.title} {p.position_type}"
    if re.search(r"\b(?:nurse|nursing)\b", title, re.I) or re.search(r"\b(?:RN|LPN|LVN)\b", title):
        return None if re.search(r"\b(aide|assistant)\b", title, re.I) else "nurse"
    if re.search(r"\bcoach(?:es|ing)?\b", title, re.I):
        sport = SPORT_WORDS.search(title) or re.search(r"athletic|sport", p.position_type, re.I)
        if sport and not NOT_SPORT_COACH.search(title):
            return "coach"
        return None
    if re.search(r"\bnurse\b", p.position_type, re.I) and not re.search(
        r"aide|assistant|\bCNA\b", title, re.I
    ):
        return "nurse"
    if re.search(r"\bteacher\b|\bteaching\b|\binstructor\b", both, re.I):
        if NOT_TEACHING.search(title) or re.search(r"substitute", p.position_type, re.I):
            return None
        if re.search(r"swim|lifeguard|aquatic|fitness|driv(?:er|ing)", title, re.I):
            return None
        return "teacher" if re.search(r"teach|instructor", title, re.I) else None
    return None


SALARY_RE = re.compile(
    r"(?:salary|pay range|pay rate|starting pay|starting salary|compensation|wage)[^$]{0,60}"
    r"\$\s?(\d{1,3}(?:,\d{3})+|\d{2,6})(?:\.(\d{2}))?"
    r"(?:\s*(?:-|–|to)\s*\$?\s?(\d{1,3}(?:,\d{3})+|\d{2,6})(?:\.(\d{2}))?)?"
    r"([^$]{0,30})",
    re.I,
)


def salary(description: str) -> tuple[int | None, int | None, str | None]:
    """(min cents, max cents, 'year' | 'hour') when the posting states a salary plainly."""
    m = SALARY_RE.search(description)
    if not m:
        return None, None, None

    def cents(whole: str | None, frac: str | None) -> int | None:
        if not whole:
            return None
        return int(whole.replace(",", "")) * 100 + int(frac or 0)

    lo, hi = cents(m.group(1), m.group(2)), cents(m.group(3), m.group(4))
    tail = (m.group(5) or "").lower()
    if lo is None or (hi is not None and hi < lo):
        return None, None, None
    if "hour" in tail or "hr" in tail:
        period = "hour" if lo <= 150_00 else None
    elif lo >= 20_000_00:
        period = "year" if lo <= 400_000_00 else None
    else:
        period = None  # daily rates, stipends: not shown
    if period is None:
        return None, None, None
    return lo, hi, period


def posting_url(board: str, job_id: str) -> str:
    return (f"{board}/default.aspx?AppliTrackJobId={job_id}&AppliTrackLayoutMode=detail"
            "&AppliTrackViewPosting=1")  # fmt: skip


@dataclass
class BoardResult:
    board: str
    status: str  # ok | error
    postings: int = 0
    kept: int = 0
    detail: str = ""
    # Titles, to check the classification: (occupation or "", title).
    titles: list[tuple[str, str]] = field(default_factory=list)


POSTINGS_HEAD = ("INSERT INTO job_postings (source, source_id, occupation, title, employer, state, "
    "location, pay_min_cents, pay_max_cents, pay_period, posted_on, closes_on, url, "
    "fetched_at, district_id)")  # fmt: skip
POSTINGS_TAIL = (" ON CONFLICT (source, source_id) DO UPDATE SET occupation = excluded.occupation, "
    "title = excluded.title, employer = excluded.employer, state = excluded.state, "
    "location = excluded.location, pay_min_cents = excluded.pay_min_cents, "
    "pay_max_cents = excluded.pay_max_cents, pay_period = excluded.pay_period, "
    "posted_on = excluded.posted_on, closes_on = excluded.closes_on, url = excluded.url, "
    "fetched_at = excluded.fetched_at, district_id = excluded.district_id")  # fmt: skip


def fetch_boards(
    boards: list[dict[str, Any]],
    user_agent: str,
    today: dt.date,
    fetched_at: str,
    *,
    transport: httpx.BaseTransport | None = None,
    sleep: Callable[[float], None] = time.sleep,
    deadline_seconds: float = 90 * 60,
) -> tuple[list[str], list[BoardResult]]:
    """Read every board once (one host, so one at a time) and return SQL for job_postings.

    ``boards`` rows: district_id, board, name, state, city. A board shared by several districts
    (a county or consortium board) is skipped: its openings cannot be tied to one district.
    """
    owners: dict[str, list[dict[str, Any]]] = {}
    for row in boards:
        if row.get("board"):
            owners.setdefault(str(row["board"]), []).append(row)
    policy = CrawlPolicy(user_agent=user_agent, min_delay_seconds=1.5,
                         max_requests_per_host_per_run=5000)  # fmt: skip
    statements: list[str] = []
    results: list[BoardResult] = []
    start = time.monotonic()
    head, tail = POSTINGS_HEAD, POSTINGS_TAIL
    with PoliteFetcher(policy, transport=transport, sleep=sleep, max_retries=1,
                       max_bytes=20 * 1024 * 1024) as fetcher:  # fmt: skip
        for board, rows in sorted(owners.items()):
            if len(rows) > 1:
                results.append(BoardResult(board, "shared"))
                continue
            if time.monotonic() - start > deadline_seconds:
                results.append(BoardResult(board, "deadline"))
                continue
            owner = rows[0]
            try:
                page = fetcher.get(f"{board}/jobpostings/Output.asp?all=1")
            except FetchError as exc:
                results.append(BoardResult(board, "error", detail=f"{exc}"[:200]))
                continue
            raw = parse_feed(page.content.decode("utf-8", "replace"))
            client = urlsplit(board).path.strip("/").split("/")[0]
            kept = []
            titles: list[tuple[str, str]] = []
            for p in raw:
                occ = occupation(p)
                titles.append((occ or "", p.title))
                if occ is None or (p.closes and p.closes < today.isoformat()):
                    continue
                if (
                    p.district
                    and owner.get("name")
                    and p.district.lower() != str(owner["name"]).lower()
                ):
                    continue  # consortium board listing another district's opening
                lo, hi, period = salary(p.description)
                place = ", ".join(
                    x for x in (p.location, owner.get("city"), owner.get("state")) if x
                )
                kept.append((
                    "applitrack", f"{client}:{p.job_id}", occ, p.title[:300],
                    str(owner.get("name") or client)[:200], owner.get("state"),
                    place[:300] or str(owner.get("state") or ""), lo, hi, period,
                    p.posted or today.isoformat(), p.closes, posting_url(board, p.job_id),
                    fetched_at, int(owner["district_id"]),
                ))  # fmt: skip
            statements.extend(s + ";" for s in batched_insert(head, kept, tail))
            # Openings no longer on this board are gone.
            district = int(owner["district_id"])
            statements.append(
                "DELETE FROM job_postings WHERE source = 'applitrack' "  # noqa: S608
                f"AND district_id = {district} AND fetched_at < {quote(fetched_at)};"
            )
            results.append(BoardResult(board, "ok", len(raw), len(kept), titles=titles))
    closed = quote(today.isoformat())
    statements.append(
        f"DELETE FROM job_postings WHERE closes_on IS NOT NULL AND closes_on < {closed};"  # noqa: S608
    )
    return statements, results


MAYBE_WORDS = re.compile(r"teach|instruct|coach|nurse|\bRN\b|\bLPN\b", re.I)


def report(results: list[BoardResult], top: int = 40) -> str:
    """Markdown summary to check the classification by eye: board errors, the most common kept
    titles per occupation, and dropped titles that still mention teaching, coaching or nursing."""
    from collections import Counter

    lines = ["# Bảng tin AppliTrack", ""]
    for r in results:
        if r.status not in ("ok", "shared"):
            lines.append(f"- {r.status}: {r.board} {r.detail}")
    kept: dict[str, Counter[str]] = {}
    dropped: Counter[str] = Counter()
    for r in results:
        for occ, title in r.titles:
            if occ:
                kept.setdefault(occ, Counter())[title] += 1
            elif MAYBE_WORDS.search(title):
                dropped[title] += 1
    for occ in sorted(kept):
        counter = kept[occ]
        lines += [
            "",
            f"## {occ}: {sum(counter.values())} tin, {len(counter)} tiêu đề khác nhau",
            "",
        ]
        lines += [f"- {n} × {t}" for t, n in counter.most_common(top)]
    lines += ["", f"## Bị loại nhưng có chữ teach/coach/nurse: {sum(dropped.values())} tin", ""]
    lines += [f"- {n} × {t}" for t, n in dropped.most_common(top * 2)]
    return "\n".join(lines) + "\n"
