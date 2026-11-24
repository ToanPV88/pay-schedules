"""Job listings from EdJoin (D-140), the job board of California's county offices of education.

EdJoin's robots.txt allows everything and lists a sitemap of every open posting; each posting
page carries a schema.org ``JobPosting`` block written for search engines. So:

1. read the sitemap: the open posting ids;
2. fetch only postings not seen before (a cap per run), read their ``JobPosting`` block;
3. keep teacher, coach and nurse openings of public school districts in our catalogue (matched
   by name and state), so each listing can link to the district's salary schedule. Other
   postings are remembered in ``job_ignored`` so they are not fetched again;
4. postings that left the sitemap are deleted.

Only a summary is kept: title, employer, place, dates, salary when the block states a yearly or
hourly range, and the posting link. Descriptions and contact e-mails are not stored.
"""

from __future__ import annotations

import datetime as dt
import json
import re
import time
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from typing import Any

import httpx

from pay_pipeline.acquisition.http import FetchError, PoliteFetcher
from pay_pipeline.acquisition.policy import CrawlPolicy
from pay_pipeline.catalog.d1sql import batched_insert, quote
from pay_pipeline.jobs import POSTINGS_HEAD, POSTINGS_TAIL, RawPosting, occupation

EDJOIN = "https://www.edjoin.org"
POSTING_RE = re.compile(r"/Home/JobPosting/(\d+)")
LD_RE = re.compile(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", re.S | re.I)
IN_CHUNK = 400


def posting_url(job_id: str) -> str:
    return f"{EDJOIN}/Home/JobPosting/{job_id}"


def sitemap_ids(fetcher: PoliteFetcher) -> list[str]:
    """Posting ids in EdJoin's sitemap (an index of job sitemaps). Raises FetchError."""
    index = fetcher.get(f"{EDJOIN}/sitemap.xml").content.decode("utf-8", "replace")
    children = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", index)
    ids: list[str] = []
    seen: set[str] = set()
    for url in children:
        if POSTING_RE.search(url):  # a plain sitemap, not an index
            text = index
        else:
            text = fetcher.get(url).content.decode("utf-8", "replace")
        for m in POSTING_RE.finditer(text):
            if m.group(1) not in seen:
                seen.add(m.group(1))
                ids.append(m.group(1))
        if POSTING_RE.search(url):
            break
    return ids


def job_posting(html: str) -> dict[str, Any] | None:
    for block in LD_RE.findall(html):
        try:
            data = json.loads(block)
        except ValueError:
            continue
        for item in data if isinstance(data, list) else [data]:
            if isinstance(item, dict) and item.get("@type") == "JobPosting":
                return item
    return None


def normalize(name: str) -> str:
    n = re.sub(r"[^a-z0-9 ]+", " ", name.lower())
    n = re.sub(r"\b(school district|school dist|sd|district)\s*$", "", " ".join(n.split()))
    return " ".join(n.split())


@dataclass(frozen=True)
class District:
    id: int
    name: str
    state: str
    state_name: str
    city: str | None


def catalog_index(rows: Iterable[dict[str, Any]]) -> dict[tuple[str, str], District | None]:
    """(state code, normalized name) -> district; None when two districts share the key."""
    out: dict[tuple[str, str], District | None] = {}
    for r in rows:
        d = District(int(r["id"]), str(r["name"]), str(r["state"]), str(r.get("state_name") or ""),
                     r.get("city") or None)  # fmt: skip
        key = (d.state, normalize(d.name))
        out[key] = None if key in out else d
    return out


def _date(value: Any) -> str | None:
    m = re.match(r"(\d{4}-\d{2}-\d{2})", str(value or ""))
    return m.group(1) if m else None


def _salary(ld: dict[str, Any]) -> tuple[int | None, int | None, str | None]:
    base = ld.get("baseSalary")
    if not isinstance(base, dict):
        return None, None, None
    value = base.get("value")
    if not isinstance(value, dict):
        return None, None, None
    unit = str(value.get("unitText") or "").upper()
    period = {"YEAR": "year", "HOUR": "hour"}.get(unit)

    def cents(v: Any) -> int | None:
        try:
            f = float(v)
        except (TypeError, ValueError):
            return None
        return round(f * 100) if f > 0 else None

    lo = cents(value.get("minValue", value.get("value")))
    hi = cents(value.get("maxValue"))
    if period is None or lo is None or (hi is not None and hi < lo):
        return None, None, None
    if period == "year" and not 20_000_00 <= lo <= 400_000_00:
        return None, None, None
    if period == "hour" and lo > 150_00:
        return None, None, None
    return lo, hi, period


def match(
    ld: dict[str, Any], index: dict[tuple[str, str], District | None], states: dict[str, str]
) -> District | None:
    org = ld.get("hiringOrganization") or {}
    name = str(org.get("name") or "") if isinstance(org, dict) else ""
    places = ld.get("jobLocation") or []
    places = places if isinstance(places, list) else [places]
    region = ""
    for p in places:
        addr = p.get("address") if isinstance(p, dict) else None
        if isinstance(addr, dict) and addr.get("addressRegion"):
            region = str(addr["addressRegion"])
            break
    code = states.get(region.lower(), region.upper() if len(region) == 2 else "CA")
    return index.get((code, normalize(name))) if name else None


@dataclass
class EdjoinStats:
    sitemap: int = 0
    known: int = 0
    fetched: int = 0
    kept: int = 0
    ignored: int = 0
    errors: int = 0
    complete: bool = True


def fetch_edjoin(
    known: set[str],
    catalog: list[dict[str, Any]],
    user_agent: str,
    today: dt.date,
    fetched_at: str,
    *,
    max_new: int = 3000,
    deadline_seconds: float = 90 * 60,
    transport: httpx.BaseTransport | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> tuple[list[str], EdjoinStats, list[tuple[str, str]]]:
    """SQL for job_postings / job_ignored, the run's counts, and (occupation, title) seen."""
    index = catalog_index(catalog)
    states = {str(r.get("state_name") or "").lower(): str(r["state"]) for r in catalog}
    policy = CrawlPolicy(user_agent=user_agent, min_delay_seconds=1.5,
                         max_requests_per_host_per_run=max_new + 50)  # fmt: skip
    stats = EdjoinStats()
    titles: list[tuple[str, str]] = []
    kept: list[tuple[Any, ...]] = []
    ignored: list[str] = []
    start = time.monotonic()
    statements: list[str] = []
    with PoliteFetcher(policy, transport=transport, sleep=sleep, max_retries=1,
                       max_bytes=5 * 1024 * 1024) as fetcher:  # fmt: skip
        try:
            ids = sitemap_ids(fetcher)
        except FetchError as exc:
            print(f"EdJoin sitemap: {exc}")
            return [], EdjoinStats(complete=False, errors=1), []
        stats.sitemap = len(ids)
        current = [i for i in ids if i in known]
        stats.known = len(current)
        for job_id in [i for i in ids if i not in known][:max_new]:
            if time.monotonic() - start > deadline_seconds:
                break
            try:
                page = fetcher.get(posting_url(job_id))
            except FetchError:
                stats.errors += 1
                continue
            stats.fetched += 1
            ld = job_posting(page.content.decode("utf-8", "replace"))
            title = " ".join(str((ld or {}).get("title") or "").split())
            occ = (
                occupation(RawPosting(job_id, title, "", None, "", None, "", "")) if title else None
            )
            titles.append((occ or "", title))
            district = match(ld, index, states) if ld and occ else None
            closes = _date(ld.get("validThrough")) if ld else None
            if not ld or not occ or not district or (closes and closes < today.isoformat()):
                ignored.append(job_id)
                continue
            lo, hi, period = _salary(ld)
            place = ", ".join(x for x in (district.city, district.state) if x)
            kept.append((
                "edjoin", job_id, occ, title[:300], district.name[:200], district.state,
                place or district.state, lo, hi, period,
                _date(ld.get("datePosted")) or today.isoformat(), closes, posting_url(job_id),
                fetched_at, district.id,
            ))  # fmt: skip
    stats.kept, stats.ignored = len(kept), len(ignored)
    statements.extend(s + ";" for s in batched_insert(POSTINGS_HEAD, kept, POSTINGS_TAIL))
    seen_rows = [("edjoin", i, fetched_at) for i in ignored]
    statements.extend(
        s + ";"
        for s in batched_insert(
            "INSERT INTO job_ignored (source, source_id, seen_at)", seen_rows,
            " ON CONFLICT (source, source_id) DO UPDATE SET seen_at = excluded.seen_at",
        )
    )  # fmt: skip
    # Postings still in the sitemap stay; the rest left EdJoin (filled or withdrawn).
    stamp = quote(fetched_at)
    for i in range(0, len(current), IN_CHUNK):
        ids_sql = ", ".join(quote(x) for x in current[i : i + IN_CHUNK])
        statements.append(
            f"UPDATE job_postings SET fetched_at = {stamp} WHERE source = 'edjoin' "  # noqa: S608
            f"AND source_id IN ({ids_sql});"
        )
        statements.append(
            f"UPDATE job_ignored SET seen_at = {stamp} WHERE source = 'edjoin' "  # noqa: S608
            f"AND source_id IN ({ids_sql});"
        )
    if stats.sitemap > 0:
        statements.append(
            f"DELETE FROM job_postings WHERE source = 'edjoin' AND fetched_at < {stamp};"  # noqa: S608
        )
        statements.append(
            f"DELETE FROM job_ignored WHERE source = 'edjoin' AND seen_at < {stamp};"  # noqa: S608
        )
    return statements, stats, titles
