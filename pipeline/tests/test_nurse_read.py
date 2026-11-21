"""Đọc thang lương y tá (D-128), dòng GIẢ LẬP."""

from __future__ import annotations

import sqlite3
from pathlib import Path

from pay_pipeline.nurse import build
from pay_pipeline.nurse.read import check, column_label, find_tables, header_date
from pay_pipeline.pdf_pipeline.read import Line, Word


def _line(*cells: tuple[str, float]) -> Line:
    return Line([Word(t, x, x + len(t)) for t, x in cells])


def _scale() -> list[Line]:
    head = [
        _line(("First", 30.0), ("Full", 36.0), ("Pay", 41.0), ("Period", 45.0)),
        _line(("Step", 5.0), ("Ratification", 28.0), ("2/1/2027", 44.0), ("2/1/2028", 58.0)),
    ]
    rows = [
        _line(
            ("Step", 5.0),
            (str(i), 10.0),
            (f"${48 + i * 2:.2f}", 30.0),
            (f"${50 + i * 2:.2f}", 45.0),
            (f"${52 + i * 2:.2f}", 59.0),
        )
        for i in range(1, 11)
    ]
    return [
        _line(("9.1.2", 2.0), ("Staff", 9.0), ("Nurse", 15.0), ("Rate", 21.0)),
        *head,
        *rows,
        _line(("9.2", 2.0), ("Date", 6.0), ("of", 11.0), ("Implementation.", 14.0)),
    ]


def test_dates_in_headers() -> None:
    assert header_date("First Full Pay Period Following 2/1/27") == "2027-02-01"
    assert header_date("Effective April 1, 2026") == "2026-04-01"
    assert column_label("Following Ratification") == "Upon ratification"
    assert column_label("9/6/2021") == "Effective 9/6/2021"


def test_scale_is_read_with_its_columns() -> None:
    tables = find_tables(_scale(), 28, width=12.0)
    assert len(tables) == 1
    t = tables[0]
    assert t["columns"] == ["Upon ratification", "Effective 2/1/2027", "Effective 2/1/2028"]
    assert t["rows"][0] == {"label": "Step 1", "rates": [50.0, 52.0, 54.0]}
    assert check(t) == []


def test_falling_rates_are_rejected() -> None:
    t = find_tables(_scale(), 28, width=12.0)[0]
    t["rows"][3]["rates"][0] = 10.0
    assert check(t) != []


def test_employers_sql_loads_and_reloads(tmp_path: Path) -> None:
    t = {**find_tables(_scale(), 28, width=12.0)[0], "problems": []}
    reading = {
        "asset_name": "wsna-x-abc.pdf", "release_tag": "docs-nurse-1",
        "url": "https://example.invalid/Contract-2026-2028.pdf", "final_url": None,
        "sha256": "a" * 64, "fetched_at": "2026-11-22T00:00:00Z",
        "unit": {"union": "wsna", "state": "WA", "slug": "test-general",
                 "name": "Test General Hospital Local Unit", "url": "https://example.invalid/u"},
        "tables": [t],
    }  # fmt: skip
    sql, report = build.employers_sql([reading])
    repo = Path(__file__).resolve().parents[2]
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    for path in sorted((repo / "packages" / "db" / "migrations").glob("*.sql")):
        db.executescript(path.read_text(encoding="utf-8"))
    db.execute("INSERT OR IGNORE INTO states (code, name, slug) VALUES ('WA', 'Washington', 'wa')")
    for _ in range(2):
        db.executescript(";\n".join(sql) + ";")
    assert db.execute("SELECT name FROM nurse_employers").fetchall() == [("Test General Hospital",)]
    assert db.execute("SELECT count(*) FROM nurse_cells").fetchone() == (30,)
    assert report == ["WA/test-general: 1 bảng"]
