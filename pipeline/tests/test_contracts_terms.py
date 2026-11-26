"""Bộ đọc điều khoản hợp đồng giáo viên (PLAN 11): câu thật đã gặp trong hợp đồng Ohio."""

from pathlib import Path

from pay_pipeline.contracts import run
from pay_pipeline.contracts.terms import read_terms, to_int, words_to_int


def terms(*pages: str) -> dict[str, object]:
    got = read_terms(list(pages))
    return {k: v.value for k, v in got.items()}


def test_number_words():
    assert words_to_int("one hundred eighty-four") == 184
    assert words_to_int("two hundred and sixty") == 260
    assert to_int("one hundred seventy (179)") == 179  # chữ số thắng khi chữ viết sai
    assert to_int("and") is None


def test_cover_term_wins_over_stale_duration_clause():
    cover = (
        "MASTER CONTRACT BETWEEN THE BOARD AND THE ASSOCIATION July 1, 2024 through June 30, 2027"
    )
    body = (
        "ARTICLE 30 DURATION This Agreement shall be effective July 1, 2021 through June 30, 2024."
    )
    got = terms(cover, "x", body)
    assert got["term_start"] == "2024-07-01"
    assert got["term_end"] == "2027-06-30"


def test_work_days_total_plus_and_returning():
    assert (
        terms("The school year shall be one hundred eighty-four (184) days in length.")["work_days"]
        == 184
    )
    plus = "The school calendar shall be one hundred eighty (180) days plus three (3) teacher days."
    assert terms(plus)["work_days"] == 183
    total = (
        "The work year shall not exceed one hundred-eighty (180) days with students, plus five (5) "
        "days for meetings for a total of one hundred eighty-five (185) days."
    )
    assert terms(total)["work_days"] == 185
    returning = (
        "The School Calendar shall not include more than One hundred and eighty-eight (188) days, "
        "with one hundred and eighty-four 184 days for returning employees."
    )
    assert terms(returning)["work_days"] == 184
    assert "work_days" not in terms(
        "Maximum use of sick leave in any one school year is limited to 184 days."
    )


def test_work_days_skip_student_days_and_alternatives():
    for text in (
        "The contract year shall not include more than one hundred eighty (180) days of "
        "instruction.",
        "The school year shall not exceed one hundred eighty (180) instructional days.",
        "Teachers asked to work outside their 184 or 185 contracted days shall be paid.",
    ):
        assert "work_days" not in terms(text), text


def test_sick_leave_rate_and_cap():
    got = terms(
        "Sick leave will be earned at the rate of one and one-fourth (1 1/4) days per month.",
        "Sick leave may be accumulated to a maximum of 280 days.",
    )
    assert got["sick_days_per_year"] == 15
    assert got["sick_days_max"] == 280
    unlimited = terms(
        "Sick leave credit is awarded each month of service with unlimited accumulation."
    )
    assert unlimited["sick_days_max"] is None
    # Ngày phép bệnh dùng cho người nhà không phải mức được cấp mỗi năm.
    family = terms(
        "A teacher may use up to five (5) days of sick leave per "
        "year for illness of a family member."
    )
    assert "sick_days_per_year" not in family


def test_personal_days_grant_only():
    got = terms(
        "Teachers shall be granted three (3) unrestricted personal "
        "leave days during each school year."
    )
    assert got["personal_days"] == 3
    for text in (
        "One personal leave day may be rolled over to the next year.",
        "A teacher shall be granted one (1) additional day of "
        "personal leave to observe a religious holiday.",
        "When a reduction in staff occurs, a Teacher shall be "
        "granted two (2) days of personal leave to interview.",
    ):
        assert "personal_days" not in terms(text), text


def test_evaluate_counts_wrong_and_missed(tmp_path: Path):
    (tmp_path / "a.txt").write_text(
        "The school year shall be one hundred eighty-four (184) days in length.\f"
        "Sick leave may be accumulated to a maximum of 280 days."
    )
    gold = tmp_path / "gold.tsv"
    gold.write_text(
        "file\tstart\tend\twork_days\tsick_per_year\tsick_max\tpersonal\na\t?\t?\t183\t15\t280\t-\n"
    )
    result = run.evaluate(gold, tmp_path)
    assert result.fields["work_days"].wrong == 1
    assert result.fields["sick_days_per_year"].missed == 1
    assert result.fields["sick_days_max"].ok == 1
    assert result.fields["personal_days"].ok == 1
    assert result.wrong == 1


def test_build_sql_skips_out_of_range_and_marks_unlimited():
    from pay_pipeline.contracts import build

    contract = build.Contract(
        "3904416", "docs-x", "3904416-abc.pdf", "a" * 64, "https://x.gov/c.pdf"
    )
    terms = {
        "3904416-abc": {
            "work_days": {"value": 400, "page": 3, "quote": "bad"},
            "sick_days_max": {
                "value": None,
                "page": 5,
                "quote": "Accumulation shall be unlimited.",
            },
            "personal_days": {"value": 3, "page": 6, "quote": "three (3) personal days"},
            "term_start": {"value": "2028-07-01", "page": 1, "quote": "x"},
            "term_end": {"value": "2027-06-30", "page": 1, "quote": "x"},
        }
    }
    sql = build.build_sql([contract], terms, "2026-11-26T00:00:00Z")
    assert len(sql) == 2
    insert = sql[0]
    assert "WHERE nces_id = '3904416'" in insert
    assert "'Accumulation shall be unlimited.'" not in insert  # nằm trong JSON evidence
    assert '"quote":"Accumulation shall be unlimited."' in insert
    # work_days ngoài khoảng và term_start sau term_end bị bỏ; không giới hạn = 1.
    cols = insert.split("(district_id, ")[1].split(")")[0].split(", ")
    vals = insert.split("SELECT id, ")[1].split(" FROM districts")[0]
    assert cols[cols.index("work_days")] == "work_days"
    assert vals.startswith("'https://x.gov/c.pdf'")
    assert ", NULL, '2027-06-30', NULL, NULL, NULL, 3, 1," in vals
    assert "cache_purge_queue" in sql[1]
    assert build.build_sql([contract], {}, "t") == []


def test_build_picks_latest_useful_document_per_district():
    from pay_pipeline.contracts import build

    old = build.Contract("3400001", "r", "3400001-old.pdf", "a" * 64, "https://x.gov/old.pdf")
    new = build.Contract("3400001", "r", "3400001-new.pdf", "c" * 64, "https://x.gov/new.pdf")
    memo = build.Contract("3400001", "r", "3400001-memo.pdf", "d" * 64, "https://x.gov/memo.pdf")
    q = {"page": 1, "quote": "q"}
    terms = {
        "3400001-old": {"term_end": {**q, "value": "2024-06-30"}, "work_days": {**q, "value": 183}},
        "3400001-new": {
            "term_end": {**q, "value": "2027-06-30"},
            "personal_days": {**q, "value": 3},
        },
        # Bản ghi nhớ mới hơn nhưng không có điều khoản so sánh được: không chọn.
        "3400001-memo": {"term_end": {**q, "value": "2028-06-30"}},
    }
    sql = build.build_sql([old, new, memo], terms, "t")
    assert len(sql) == 2
    assert "https://x.gov/new.pdf" in sql[0]


def test_discover_classifies_teacher_contracts():
    from pay_pipeline.contracts.discover import is_teacher_contract

    cover = (
        "MASTER AGREEMENT between the BOARD OF EDUCATION and the EDUCATION ASSOCIATION 2024-2027"
    )
    full = cover + " teacher " * 20 + " grievance procedure "
    assert is_teacher_contract(cover, full, 60)
    assert not is_teacher_contract(cover, full, 8)  # quá ngắn: bảng lương rời
    bus = "AGREEMENT between the BOARD and the BUS DRIVERS ASSOCIATION"
    assert not is_teacher_contract(bus, bus + " teacher " * 20 + " grievance", 40)
    assert not is_teacher_contract("Salary Schedule 2025-26", full, 40)


def test_discover_scan_cover():
    from pay_pipeline.contracts.discover import is_teacher_contract_cover

    assert is_teacher_contract_cover(
        "COLLECTIVE BARGAINING AGREEMENT between the BOARD OF EDUCATION and "
        "the EDUCATION ASSOCIATION"
    )
    assert not is_teacher_contract_cover("AGREEMENT between the DISTRICT and the CUSTODIANS UNION")
    assert not is_teacher_contract_cover("Salary schedule 2025-2026")


def test_crawl_link_scores():
    from pay_pipeline.contracts.crawl import MIN_SCORE, score_doc
    from pay_pipeline.discover.crawl import Link

    good = Link(
        "https://d.k12.us/hr/Master%20Agreement%202024-2027.pdf", "Teacher Master Agreement"
    )
    bus = Link("https://d.k12.us/hr/bus-drivers-agreement.pdf", "Bus Drivers Agreement")
    menu = Link("https://d.k12.us/lunch-menu.pdf", "Lunch menu")
    assert score_doc(good) >= MIN_SCORE
    assert score_doc(bus) < MIN_SCORE
    assert score_doc(menu) < MIN_SCORE
