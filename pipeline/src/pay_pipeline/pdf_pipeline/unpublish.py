"""Take back schedules read from one document shared by many districts (D-066).

A state or union compilation (all Connecticut districts in one CEA PDF, every West Virginia county
in one WVDE file, Missouri's MNEA benchmark report) is not one district's schedule: the PDF reader
picks the largest table of the file, so every district seeded with it got the same table. The
SQL below, for a list of source URLs:

* sets the published schedules from those documents back to ``draft`` (no review entry, so
  "Duyệt hết" cannot publish them again) and closes their open review entries;
* publishes again a schedule they had superseded;
* sets ``district_pipeline`` to ``no_schedule`` (or ``published`` when another schedule remains);
* recomputes ``district_summary`` and queues the districts for a cache purge (D-023).
"""

from __future__ import annotations

import datetime as dt

from pay_pipeline.catalog.d1sql import quote


def unpublish_sql(urls: list[str], reason: str, now: dt.datetime | None = None) -> list[str]:
    in_urls = ", ".join(quote(u) for u in urls)
    picked = (
        "SELECT s.id FROM schedules s JOIN source_documents d ON d.id = s.source_document_id"
        f" WHERE d.url IN ({in_urls}) AND s.status IN ('published', 'draft')"
    )
    return _take_back(picked, reason, requeue=False, now=now)


def requeue_sql(schedule_ids: list[int], reason: str, now: dt.datetime | None = None) -> list[str]:
    """Take published schedules off the site and back into the review queue (D-067)."""
    ids = ", ".join(str(int(i)) for i in schedule_ids)
    picked = f"SELECT id FROM schedules WHERE id IN ({ids}) AND status = 'published'"
    return _take_back(picked, reason, requeue=True, now=now)


def _take_back(picked: str, reason: str, *, requeue: bool, now: dt.datetime | None) -> list[str]:
    stamp = (now or dt.datetime.now(dt.UTC)).strftime("%Y-%m-%dT%H:%M:%SZ")
    sql = [
        "CREATE TABLE IF NOT EXISTS _unp (schedule_id INTEGER PRIMARY KEY, district_id INTEGER)",
        "DELETE FROM _unp",
        "INSERT INTO _unp (schedule_id, district_id) SELECT s.id, s.district_id FROM schedules s"
        f" WHERE s.id IN ({picked})",
        "UPDATE schedules SET status = 'draft', published_at = NULL"
        " WHERE status = 'published' AND id IN (SELECT schedule_id FROM _unp)",
        f"UPDATE schedules SET status = 'published', superseded_by = NULL,"
        f" published_at = COALESCE(published_at, {quote(stamp)})"
        " WHERE status = 'superseded' AND superseded_by IN (SELECT schedule_id FROM _unp)",
        (
            "INSERT INTO review_queue (schedule_id, reason, created_at)"
            f" SELECT schedule_id, {quote(reason)}, {quote(stamp)} FROM _unp u"
            " WHERE NOT EXISTS (SELECT 1 FROM review_queue r WHERE r.schedule_id = u.schedule_id"
            " AND r.resolved_at IS NULL)"
            if requeue
            else f"UPDATE review_queue SET resolved_at = {quote(stamp)},"
            f" resolution = {quote(reason)}"
            " WHERE resolved_at IS NULL AND schedule_id IN (SELECT schedule_id FROM _unp)"
        ),
        "UPDATE district_pipeline SET status = CASE WHEN EXISTS (SELECT 1 FROM schedules x"
        " WHERE x.district_id = district_pipeline.district_id AND x.status = 'published'"
        " AND x.schedule_type = 'teacher') THEN 'published' ELSE "
        + ("'review'" if requeue else "'no_schedule'")
        + " END,"
        f" detail = {quote(reason)}"
        " WHERE district_id IN (SELECT district_id FROM _unp)",
    ]
    return sql + _refresh(stamp)


def _refresh(stamp: str) -> list[str]:
    """Recompute ``district_summary`` of the districts in ``_unp`` and queue their cache purge."""
    sql = ["DELETE FROM district_summary WHERE district_id IN (SELECT district_id FROM _unp)"]
    cell_at = (
        "(SELECT c.amount_cents FROM cells c JOIN steps t ON t.id = c.step_id"
        " JOIN lanes l ON l.id = c.lane_id WHERE c.schedule_id = s.id"
        " AND t.position = {pos} AND l.lane_normalized = '{lane}')"
    )
    sql.append(
        "INSERT INTO district_summary (district_id, school_year, schedule_id, start_ba_cents,"
        " ma_step10_cents, max_salary_cents, computed_at)"
        " SELECT s.district_id, s.school_year, s.id, "
        + cell_at.format(pos=1, lane="BA")
        + ", "
        + cell_at.format(pos=10, lane="MA")
        + ", (SELECT max(amount_cents) FROM cells WHERE schedule_id = s.id),"
        f" {quote(stamp)} FROM schedules s"
        " WHERE s.status = 'published' AND s.schedule_type = 'teacher'"
        " AND s.id = (SELECT min(x.id) FROM schedules x WHERE x.district_id = s.district_id"
        " AND x.school_year = s.school_year AND x.status = 'published'"
        " AND x.schedule_type = 'teacher')"
        " AND s.district_id IN (SELECT district_id FROM _unp)"
        " ON CONFLICT (district_id, school_year) DO UPDATE SET"
        " schedule_id = excluded.schedule_id, start_ba_cents = excluded.start_ba_cents,"
        " ma_step10_cents = excluded.ma_step10_cents,"
        " max_salary_cents = excluded.max_salary_cents, computed_at = excluded.computed_at"
    )
    sql.append(
        "INSERT INTO cache_purge_queue (district_id, queued_at) SELECT DISTINCT district_id,"
        f" {quote(stamp)} FROM _unp WHERE true"
        " ON CONFLICT (district_id) DO UPDATE SET queued_at = excluded.queued_at"
    )
    sql.append("DROP TABLE _unp")
    return sql


def retire_future_sql(today: dt.date, now: dt.datetime | None = None) -> list[str]:
    """D-070: a document read again for the school year in force now has a published table for it;
    the table of a later year read from the same document before is retired (superseded by it)."""
    stamp = (now or dt.datetime.now(dt.UTC)).strftime("%Y-%m-%dT%H:%M:%SZ")
    start = today.year if today.month >= 7 else today.year - 1
    current = f"{start}-{(start + 1) % 100:02d}"
    newer = (
        "SELECT max(t.id) FROM schedules t WHERE t.source_document_id = s.source_document_id"
        " AND t.district_id = s.district_id"
        " AND t.schedule_type = s.schedule_type AND t.title IS s.title AND t.status = 'published'"
        f" AND t.school_year <= {quote(current)} AND t.id > s.id"
    )
    return [
        "DROP TABLE IF EXISTS _unp",
        "CREATE TABLE _unp (schedule_id INTEGER PRIMARY KEY, district_id INTEGER, by_id INTEGER)",
        f"INSERT INTO _unp (schedule_id, district_id, by_id) SELECT s.id, s.district_id, ({newer})"
        " FROM schedules s WHERE s.status = 'published' AND s.source_document_id IS NOT NULL"
        f" AND s.school_year > {quote(current)} AND ({newer}) IS NOT NULL",
        "UPDATE schedules SET status = 'superseded',"
        " superseded_by = (SELECT by_id FROM _unp WHERE schedule_id = schedules.id)"
        " WHERE id IN (SELECT schedule_id FROM _unp)",
        *_refresh(stamp),
    ]


REJECTED_RETRY_DAYS = 90
"""Như nút "Loại" của trang duyệt (apps/review: REJECTED_RETRY_DAYS)."""


def reject_sql(schedule_ids: list[int], reason: str, now: dt.datetime | None = None) -> list[str]:
    """Close the review entries of draft schedules, as the review page's "Loại" button does."""
    when = now or dt.datetime.now(dt.UTC)
    stamp = when.strftime("%Y-%m-%dT%H:%M:%SZ")
    retry = (when + dt.timedelta(days=REJECTED_RETRY_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    ids = ", ".join(str(int(i)) for i in schedule_ids)
    drafts = f"SELECT id FROM schedules WHERE id IN ({ids}) AND status = 'draft'"
    return [
        f"UPDATE district_pipeline SET status = 'no_schedule', detail = {quote(reason)},"
        f" next_run_at = {quote(retry)} WHERE district_id IN (SELECT district_id FROM schedules"
        f" WHERE id IN ({drafts}) AND id IN (SELECT schedule_id FROM review_queue"
        " WHERE resolved_at IS NULL))",
        f"UPDATE review_queue SET resolved_at = {quote(stamp)}, resolution = {quote(reason)}"
        f" WHERE resolved_at IS NULL AND schedule_id IN ({drafts})",
    ]


def due_sql(nces_ids: list[str], now: dt.datetime | None = None) -> list[str]:
    """Make districts due now, so the next PDF pipeline run reads them again even when they already
    have a published table (D-069: a newer reader replaces the old reading)."""
    stamp = (now or dt.datetime.now(dt.UTC)).astimezone(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    ids = ", ".join(quote(n) for n in sorted(set(nces_ids)))
    return [
        f"UPDATE district_pipeline SET next_run_at = {quote(stamp)}"
        f" WHERE district_id IN (SELECT id FROM districts WHERE nces_id IN ({ids}))",
        # D-142: a district whose table came only from a state file (CA J-90, OK, KY) has no
        # pipeline row, so the queue never reads its website; add one, due now.
        "INSERT INTO district_pipeline (district_id, status, detail, last_run_key, last_run_at,"
        " next_run_at)"
        f" SELECT id, 'found', 'D-142: chỉ có bảng từ tệp của bang; đọc website tìm năm mới',"
        f" 'd142-seed', {quote(stamp)}, {quote(stamp)} FROM districts"
        f" WHERE nces_id IN ({ids}) AND id NOT IN (SELECT district_id FROM district_pipeline)",
    ]
