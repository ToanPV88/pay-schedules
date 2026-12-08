"""Manual entry (D-199) against the real D1 schema in SQLite; all data is made up."""

import datetime as dt
import json
import sqlite3
from pathlib import Path

import pytest

from pay_pipeline.catalog.d1sql import render_sql
from pay_pipeline.schedules.manual import manual_sql

ROOT = Path(__file__).resolve().parents[2]
NOW = dt.datetime(2026, 12, 9, tzinfo=dt.UTC)


def entry(tmp_path: Path, amounts: list[int], notes: dict[str, str]) -> Path:
    data = {
        "nces_id": "9999999",
        "state": "TX",
        "district_name": "Test ISD",
        "school_year": "2026-27",
        "title": "Test New Hire Guide",
        "source": {
            "url": "https://example.invalid/guide.pdf",
            "sha256": "a" * 64,
            "fetched_at": "2026-12-09T00:00:00Z",
            "page": 1,
        },
        "lane": {"label": "New Hire Salary", "normalized": "BA"},
        "cell_notes": notes,
        "steps": [{"label": str(i), "years": i, "amount": a} for i, a in enumerate(amounts)],
        "stipends": [{"name": "Test stipend", "amount": 1000}],
    }
    path = tmp_path / "entry.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    return path


def test_publishes_once_with_summary(tmp_path: Path) -> None:
    db = sqlite3.connect(":memory:")
    for migration in sorted((ROOT / "packages" / "db" / "migrations").glob("*.sql")):
        db.executescript(migration.read_text(encoding="utf-8"))
    columns = {r[1]: r for r in db.execute("PRAGMA table_info(districts)")}
    values: dict[str, object] = {"nces_id": "9999999", "state": "TX", "name": "Test ISD"}
    for name, col in columns.items():
        if col[3] and col[4] is None and name not in values and not col[5]:
            values[name] = "test-isd"
    db.execute(
        f"INSERT INTO districts ({', '.join(values)}) VALUES ({', '.join('?' * len(values))})",  # noqa: S608
        list(values.values()),
    )
    path = entry(tmp_path, [50000, 51000, 50500], {"2": "Lower base, test note."})
    for _ in range(2):
        db.executescript(render_sql(manual_sql(path, NOW)))
    assert db.execute("SELECT status FROM schedules").fetchall() == [("published",)]
    assert db.execute("SELECT COUNT(*) FROM cells").fetchone() == (3,)
    assert db.execute(
        "SELECT start_ba_cents, max_salary_cents FROM district_summary"
    ).fetchone() == (5_000_000, 5_100_000)


def test_unexplained_drop_is_refused(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="monotonic_step"):
        manual_sql(entry(tmp_path, [50000, 51000, 50500], {}), NOW)
