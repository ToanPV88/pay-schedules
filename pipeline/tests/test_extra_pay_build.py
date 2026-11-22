"""Chọn bảng phụ cấp và dựng ScheduleDraft (PLAN 11), dữ liệu GIẢ LẬP."""

from __future__ import annotations

import datetime as dt

from pay_pipeline.extra_pay.build import DocReading, prepare, to_draft
from pay_pipeline.extra_pay.read import title_of
from pay_pipeline.schedules.d1sql import schedules_sql
from pay_pipeline.schedules.state_import import CatalogDistrict

TODAY = dt.date(2026, 11, 21)


def _table(year: str, page: int, title: str = "", columns: list[str] | None = None) -> dict:
    cols = columns or ["Amount"]
    rows = [
        {"label": "Head Football Coach", "amounts": [6500.0] * len(cols)},
        {"label": "Assistant Football Coach", "amounts": [3500.0] * len(cols)},
        {"label": "Head Volleyball Coach", "amounts": [4200.0] * len(cols)},
        {"label": "Band Director", "amounts": [None] * len(cols)},
        {"label": "Head Track Coach", "amounts": [3000.0] * len(cols)},
    ]
    return {"reader": "stipend-layout@3", "page": page, "school_year": year, "title": title,
            "columns": cols, "rows": rows, "problems": []}  # fmt: skip


def _doc(name: str, tables: list[dict], fetched: str = "2026-11-01T00:00:00Z") -> DocReading:
    return DocReading(
        nces_id="9900001", asset_name=name, url=f"https://x.invalid/{name}",
        sha256=(name.encode().hex() * 64)[:64],
        fetched_at=fetched, content_type="application/pdf", release_tag="docs-t",
        stipend_pages=[t["page"] for t in tables], tables=tables,
    )  # fmt: skip


CATALOG = {"9900001": CatalogDistrict("9900001", "ZZ", "Test ISD", True)}


def test_single_amount_column_has_no_lane_and_empty_cell_note() -> None:
    d = to_draft(_table("2026-27", 3), "ZZ", "9900001", "Test ISD")
    assert d.schedule_type == "extra_duty" and d.lanes == []
    assert d.cells[(0, None)].amount_cents == 650_000
    assert d.cells[(3, None)].amount_cents is None and d.cells[(3, None)].note


def test_columns_become_lanes() -> None:
    d = to_draft(_table("2026-27", 3, columns=["Yr 1-3", "Yr 4+"]), "ZZ", "9900001", "Test ISD")
    assert [lane.label_raw for lane in d.lanes] == ["Yr 1-3", "Yr 4+"]
    assert d.cells[(1, 1)].amount_cents == 350_000


def test_prepare_picks_year_in_force_and_skips_failing_tables() -> None:
    old = _doc("old", [_table("2025-26", 4)])
    bad = _table("2026-27", 5)
    bad["problems"] = ["ít hàng"]
    new = _doc("new", [_table("2026-27", 3), _table("2026-27", 3), bad])
    result, outcomes = prepare([old, new], CATALOG, TODAY)
    assert [o.status for o in outcomes] == ["published"]
    assert len(result.prepared) == 1  # the duplicate is dropped, the failing table left out
    assert result.prepared[0].draft.school_year == "2026-27"
    assert result.sources[0].asset_name == "new"
    sql = "\n".join(schedules_sql(result))
    assert "'extra_duty'" in sql and "'published'" in sql


def test_same_title_tables_get_page_suffix() -> None:
    doc = _doc(
        "d",
        [_table("2026-27", 3), {**_table("2026-27", 4), "rows": _table("x", 0)["rows"][:5][::-1]}],
    )
    result, _ = prepare([doc], CATALOG, TODAY)
    titles = [p.draft.title for p in result.prepared]
    assert titles == [
        "Coaching and extra-duty stipends",
        "Coaching and extra-duty stipends (page 4)",
    ]


def test_no_passing_table_is_reported_not_imported() -> None:
    t = _table("2026-27", 3)
    t["problems"] = ["số tiền ngoài khoảng"]
    result, outcomes = prepare([_doc("d", [t])], CATALOG, TODAY)
    assert result.prepared == [] and outcomes[0].status == "no_table"


def test_title_drops_running_header() -> None:
    ctx = (
        "Pearland Independent School District\nCampus Stipends\nDAWSON HIGH SCHOOL\nPosition Amount"
    )
    assert title_of(ctx) == "Campus Stipends — DAWSON HIGH SCHOOL"


def _raw(columns: list[str], rows: list[tuple[str, list[float | None]]]) -> dict:
    return {"page": 1, "school_year": "2026-27", "title": "", "columns": columns,
            "rows": [{"label": lab, "amounts": a} for lab, a in rows]}  # fmt: skip


def test_clean_collapses_scattered_single_amounts_and_drops_footer() -> None:
    from pay_pipeline.extra_pay.read import check, clean

    t = clean(
        _raw(
            ["Column 1", "Column 2"],
            [("Head Football Coach $", [None, 6500.0]), ("Head Track Coach", [3000.0, None]),
             ("Head Volleyball Coach", [None, 4200.0]), ("Band Director", [2000.0, None]),
             ("Head Soccer Coach", [None, 2500.0]), ("Board Approved: June 25,", [None, 2026.0])],
        )
    )  # fmt: skip
    assert t["columns"] == ["Amount"]
    assert t["rows"][0]["label"] == "Head Football Coach"
    assert len(t["rows"]) == 5 and check(t) == []


def test_check_rejects_unnamed_columns_and_percent_rows() -> None:
    from pay_pipeline.extra_pay.read import check, clean

    rows = [(f"Head {s} Coach", [1000.0, 2000.0]) for s in ["Football", "Track", "Golf", "Tennis"]]
    t = clean(
        _raw(["Column 1", "Column 2"], [*rows, ("Athletic Director 14.00%", [4858.0, 4958.0])])
    )
    problems = check(t)
    assert any("tiêu đề cột" in p for p in problems)
    assert any("phần trăm" in p for p in problems)


def test_old_school_year_is_not_published() -> None:
    result, outcomes = prepare([_doc("d", [_table("2023-24", 3)])], CATALOG, TODAY)
    assert result.prepared == [] and outcomes[0].status == "no_table"


def test_check_rejects_repeated_labels() -> None:
    from pay_pipeline.extra_pay.read import check

    t = _raw(["Amount"], [("HEAD COACH", [7500.0])] * 4 + [("Band Director", [2000.0])] * 2)
    assert any("trùng tên" in p for p in check(t))


def _line(label: str, amount: str | None = None) -> object:
    from pay_pipeline.pdf_pipeline.read import Line, Word

    words = [Word(t, 10.0 + 40 * i, 40.0 + 40 * i) for i, t in enumerate(label.split())]
    if amount:
        words.append(Word(amount, 400.0, 440.0))
    return Line(words)


def test_heading_names_role_only_rows() -> None:
    from pay_pipeline.extra_pay.read import find_tables

    lines = [_line("Football"), _line("Head", "$5,000"), _line("Asst.", "$3,000"),
             _line("Basketball"), _line("Head", "$4,500"), _line("Asst.", "$2,800"),
             _line("Head Golf Coach", "$2,000")]  # fmt: skip
    labels = [r.label for r in find_tables(lines, 1)[0].rows]  # type: ignore[arg-type]
    assert labels == ["Football Head", "Football Asst", "Basketball Head", "Basketball Asst",
                      "Head Golf Coach"]  # fmt: skip


def test_document_year_from_cover() -> None:
    from pay_pipeline.extra_pay.read import document_year

    pages = [[_line("Negotiated Agreement 2025-2026")], [_line("Stipends")]]
    assert document_year(pages) == "2025-26"  # type: ignore[arg-type]


def test_clean_drops_sentences_but_flags_many() -> None:
    from pay_pipeline.extra_pay.read import check, clean

    good = [(f"Head {s} Coach", [1000.0]) for s in ["Football", "Track", "Golf", "Tennis", "Swim"]]
    t = clean(_raw(["Amount"], [*good, ("Teachers are compensated", [187.0])]))
    assert len(t["rows"]) == 5 and check(t) == []
    t = clean(_raw(["Amount"], [*good, *[("monetary supplements", [500.0])] * 3]))
    assert any("câu văn" in p for p in check(t))


def test_future_year_is_not_published() -> None:
    result, _ = prepare([_doc("d", [_table("2027-28", 3)])], CATALOG, TODAY)
    assert result.prepared == []


def _db() -> object:
    import sqlite3
    from pathlib import Path

    repo = Path(__file__).resolve().parents[2]
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    for path in sorted((repo / "packages" / "db" / "migrations").glob("*.sql")):
        db.executescript(path.read_text(encoding="utf-8"))
    db.execute("INSERT INTO states (code, name, slug) VALUES ('ZZ', 'Zed', 'zed')")
    db.execute(
        "INSERT INTO districts (nces_id, name, slug, state)"
        " VALUES ('9900001', 'Test ISD', 'test-isd', 'ZZ')"
    )
    return db


def _load(db: object, docs: list[DocReading]) -> None:
    from pay_pipeline.extra_pay.build import with_retire

    result, _ = prepare(docs, CATALOG, TODAY)
    sql = with_retire(schedules_sql(result, now=dt.datetime(2026, 11, 21, tzinfo=dt.UTC)))
    db.executescript(";\n".join(sql) + ";")  # type: ignore[attr-defined]


def test_reimport_retires_tables_no_longer_read() -> None:
    db = _db()
    _load(db, [_doc("d", [_table("2026-27", 3, "Athletics"), _table("2026-27", 4, "Clubs")])])
    q = "SELECT title, status FROM schedules WHERE schedule_type = 'extra_duty' ORDER BY id"
    assert db.execute(q).fetchall() == [("Athletics", "published"), ("Clubs", "published")]  # type: ignore[attr-defined]
    _load(db, [_doc("d", [_table("2026-27", 3, "Athletics")])])
    assert db.execute(q).fetchall() == [("Athletics", "published"), ("Clubs", "superseded")]  # type: ignore[attr-defined]
    cells = db.execute(  # type: ignore[attr-defined]
        "SELECT count(*) FROM cells c JOIN schedules s ON s.id = c.schedule_id"
        " WHERE s.status = 'published'"
    ).fetchone()[0]
    assert cells == 5


def test_three_tables_one_title_one_page_get_distinct_titles() -> None:
    rows = _table("x", 0)["rows"]
    tables = [{**_table("2026-27", 4), "rows": rows[i:] + rows[:i]} for i in range(3)]
    result, _ = prepare([_doc("d", tables)], CATALOG, TODAY)
    titles = [p.draft.title for p in result.prepared]
    assert len(titles) == 3 and len(set(titles)) == 3
    db = _db()
    _load(db, [_doc("d", tables)])
    _load(db, [_doc("d", tables)])  # loading again is safe


def test_year_columns_keep_the_year_in_force() -> None:
    from pay_pipeline.extra_pay.read import year_columns

    t = _raw(
        ["FY 25", "FY 26", "FY 27", "FY 28"], [("Head Football", [8500.0, 8550.0, 8600.0, 8650.0])]
    )
    out = year_columns(t, TODAY)
    assert out["columns"] == ["Amount"] and out["school_year"] == "2026-27"
    assert out["rows"][0]["amounts"] == [8600.0]
    steps = _raw(["Step 1", "Step 2"], [("Head Football", [1.0, 2.0])])
    assert year_columns(steps, TODAY) is steps


def test_wrapped_label_joins_its_amounts() -> None:
    from pay_pipeline.extra_pay.read import find_tables

    lines = [_line("Head Football", "$8,500"), _line("Head Baseball / Softball (1"),
             _line("", "$6,500"), _line("perschool)"), _line("Head Track", "$5,000"),
             _line("Head Golf", "$4,000"), _line("Head Tennis", "$4,000")]  # fmt: skip
    rows = find_tables(lines, 1)[0].rows  # type: ignore[arg-type]
    assert [(r.label, r.amounts[0].value) for r in rows][1] == (
        "Head Baseball / Softball",
        6500.0,
    )


def test_names_of_people_are_never_published() -> None:
    from pay_pipeline.extra_pay.read import check

    rows = [(f"Head {s} Coach", [1000.0]) for s in ["Football", "Track", "Golf", "Tennis"]]
    ok = _raw(["Amount"], [*rows, ("Powerlifting, Head Coach", [900.0]), ("Softball, JV", [800.0])])
    assert check(ok) == []
    bad = _raw(["Amount"], [*rows, ("SMITH, JOHN Head Coach", [900.0])])
    assert any("tên cá nhân" in p for p in check(bad))


def test_dash_inside_a_label_and_amount_per_year() -> None:
    from pay_pipeline.extra_pay.read import parse_row

    row = parse_row(_line("Baseball - Head", "$6,764"), 0)  # type: ignore[arg-type]
    assert row is not None and row.label == "Baseball - Head"
    row = parse_row(_line("HS eLearning Consultant", "$2,000/year"), 0)  # type: ignore[arg-type]
    assert row is not None and row.amounts[0].value == 2000.0


def test_names_after_a_dash_are_never_published() -> None:
    from pay_pipeline.extra_pay.read import check

    rows = [(f"Head {s} Coach", [1000.0]) for s in ["Football", "Track", "Golf", "Tennis"]]
    t = _raw(["Amount"], [*rows, ("Art - Barry", [290.0]), ("Art - Smith", [290.0])])
    assert any("tên người" in p for p in check(t))
    ok = _raw(
        ["Amount"], [*rows, ("Baseball - Head", [900.0]), ("Basketball - Assistant", [800.0])]
    )
    assert check(ok) == []


def test_district_without_passing_table_is_unpublished() -> None:
    from pay_pipeline.extra_pay.build import unpublish_sql

    db = _db()
    _load(db, [_doc("d", [_table("2026-27", 3, "Athletics")])])
    bad = _table("2026-27", 3, "Athletics")
    bad["problems"] = ["có thể là tên người sau dấu gạch"]
    _, outcomes = prepare([_doc("d", [bad])], CATALOG, TODAY)
    sql = unpublish_sql(outcomes, "extra_duty", "2026-11-22T00:00:00Z")
    db.executescript(";\n".join(sql) + ";")  # type: ignore[attr-defined]
    q = "SELECT status FROM schedules WHERE schedule_type = 'extra_duty'"
    assert db.execute(q).fetchall() == [("draft",)]  # type: ignore[attr-defined]


def _words(*parts: tuple[str, float]) -> object:
    from pay_pipeline.pdf_pipeline.read import Line, Word

    words = []
    for text, x in parts:
        for k, t in enumerate(text.split()):
            words.append(Word(t, x + 40 * k, x + 40 * k + 30))
    return Line(words)


def test_two_lists_side_by_side_are_both_read() -> None:
    from pay_pipeline.extra_pay.read import find_tables

    left = ["Baseball Head", "Baseball Asst", "Golf Head", "Golf Asst", "Track Head"]
    right = ["Softball Head", "Softball Asst", "Tennis Head", "Tennis Asst", "Swim Head"]
    lines = [
        _words((a, 10), ("$5,000", 200), (b, 300), ("$4,000", 500))
        for a, b in zip(left, right, strict=True)
    ]
    tables = find_tables(lines, 1)  # type: ignore[arg-type]
    assert [[r.label for r in t.rows] for t in tables] == [left, right]


def test_level_list_and_split_dollar_sign() -> None:
    from pay_pipeline.extra_pay.read import find_tables, parse_row

    lines = [_line("LEVEL I", "$5,405"), _line("ATHLETIC DIRECTOR"), _line("HEAD TEACHER"),
             _line("LEVEL II", "$4,136"), _line("HEAD COACH FOOTBALL"), _line("HEAD COACH SOCCER"),
             _line("LEVEL III", "$3,982"), _line("YEARBOOK"), _line("LEVEL IV"),
             _line("TENNIS COACH", "$3,103"), _line("LEVEL V", "$2,224")]  # fmt: skip
    rows = [(r.label, r.amounts[0].value) for r in find_tables(lines, 1)[0].rows]  # type: ignore[arg-type]
    assert rows == [("LEVEL I", 5405), ("LEVEL II", 4136), ("LEVEL III", 3982),
                    ("LEVEL IV", 3103), ("LEVEL V", 2224)]  # fmt: skip
    row = parse_row(_words(("Basketball $", 10), ("4,528", 200), ("$", 300), ("3,280", 340)), 0)  # type: ignore[arg-type]
    assert row is not None and [a.value for a in row.amounts] == [4528, 3280]


def test_footnote_mark_and_effective_date() -> None:
    from pay_pipeline.extra_pay.read import _effective_year, clean

    good = [(f"Head {s} Coach", [1000.0]) for s in ["Football", "Track", "Golf", "Tennis"]]
    t = clean(_raw(["Amount"], [*good, ("*Bus Duty M.S./H.S", [1100.0])]))
    assert t["rows"][-1]["label"] == "Bus Duty M.S./H.S"
    assert _effective_year("APPENDIX A-2 Effective 7/1/2026 ... 2025/2026 schedule") == "2026-27"


def test_count_after_split_dollar_amounts_and_line_number() -> None:
    from pay_pipeline.extra_pay import read as sr

    row = sr.parse_row(
        _words(("Football Head $", 10), ("10,000", 200), ("$", 300), ("30,000", 340), ("37", 450)),
        0,
    )  # type: ignore[arg-type]
    assert row is not None and [a.value for a in row.amounts] == [10000.0, 30000.0]
    row = sr.parse_row(_words(("Discretionary Funds", 10), ("64", 150), ("$2,230", 300)), 0)  # type: ignore[arg-type]
    assert row is not None and [a.value for a in row.amounts] == [2230.0]
    assert sr._footnote("* Secondary Combo receives 1/5 of")
    assert not sr._footnote("*Bus Duty")
