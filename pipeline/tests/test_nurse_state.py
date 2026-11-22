from pay_pipeline.nurse import state as st

TX = st.StateSource("tx", "TX", "State of Texas", ("https://x/1752.pdf",), "annual")


def test_texas_series_table() -> None:
    lines = [
        "Job Classification Series: Nurse",
        "Occupational Category: Medical and Health           Revised 9-1-2025",
        "CLASS TITLE CLASS CODE SALARY GROUP       SALARY RANGE",
        "NURSE I 4411 B20 $51,158 - $81,351",
        "NURSE II 4412 B22 $57,976 - $95,197",
        "LICENSED VOCATIONAL NURSE I 4260 A16 $40,918 - $61,130",
    ]
    rows = st.read_lines(lines, TX)
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Nurse I", 51158.0, 81351.0),
        ("Nurse II", 57976.0, 95197.0),
    ]
    assert st.effective_date(lines, TX.urls[0]) == "2025-09-01"
    assert st.check(rows, "annual") == []


def test_delaware_midpoint_columns_and_hourly_copy() -> None:
    de = st.StateSource("de", "DE", "State of Delaware", ("u",), "annual", (0, 2))
    lines = [
        "Fiscal Year 2027",
        "Effective 07/12/2026",
        "Job Class Pay Grade 75% of Midpoint 100% of Midpoint 125% of Midpoint",
        "Trainer Educator II MACE01 N13 $53,012 $70,682 $88,353",
        "Registered Nurse II MDGB02 N13 $53,012 $70,682 $88,353",
        "Nursing Supervisor MDGB04 N16 $63,839 $85,118 $106,398",
        "Executive Director Board of Nursing MUDG02 N17 $67,885 $90,513 $113,141",
        "Registered Nurse II MDGB02 N13 $27.185641 $36.247180 $45.309231",
    ]
    rows = st.read_lines(lines, de)
    assert [(r["title"], r["min"], r["max"]) for r in rows][:2] == [
        ("Registered Nurse II", 53012.0, 88353.0),
        ("Nursing Supervisor", 63839.0, 106398.0),
    ]
    assert st.effective_date(lines, "u") == "2026-07-12"


def test_minnesota_line_with_three_bases() -> None:
    mn = st.StateSource("mn", "MN", "State of Minnesota", ("u",), "annual", (4, 5))
    line = (
        "001880 Registered Nurse Senior Nonexempt 14G 214 11L 41.47 61.41 7,216 10,686 "
        "86,589 128,224 -"
    )
    rows = st.read_lines([line, "001068 Apprenticeship Trng Fld Rep Sr Nonexempt 26.14 38.38"], mn)
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Registered Nurse Senior", 86589.0, 128224.0)
    ]


def test_maryland_title_rate_line() -> None:
    md = st.StateSource("md", "MD", "State of Maryland", ("u",), "annual")
    rows = st.read_lines(
        ["5110 REGISTERED NURSE-5110 L SS STD 0018 $75,475.00 $117,737.00 N 05 B N N"], md
    )
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Registered Nurse", 75475.0, 117737.0)
    ]


def test_california_ranges_on_following_lines() -> None:
    ca = st.StateSource("ca", "CA", "State of California", ("u",), "monthly")
    lines = [
        "8094 REGISTERED NURSE (SAFETY) TF20",
        "A $9,510.00 $11,335.00 1 R17 01 19",
        "8165 REGISTERED NURSE TF30",
        "$9,110.00 $10,890.00 1 R17 01",
        "1733 ACCOUNT CLERK II CU70",
        "$3,611.00 $4,524.00 1 R2 04 SISA 6-",
    ]
    rows = st.read_lines(lines, ca)
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Registered Nurse (Safety)", 9510.0, 11335.0),
        ("Registered Nurse", 9110.0, 10890.0),
    ]


def test_check_rejects_amounts_outside_the_basis() -> None:
    rows = [{"title": "Nurse I", "min": 27.18, "max": 45.3}]
    assert st.check(rows, "annual")
    assert st.check(rows, "hourly") == []
    assert st.check([{"title": "Nurse", "min": 50000, "max": 200000}], "annual")


def test_washington_annual_steps_after_the_title() -> None:
    wa = st.StateSource("wa", "WA", "State of Washington", ("u",), "annual", (0, -1))
    lines = [
        "REGISTERED NURSE 2",
        "Job Class Title: REGISTERED NURSE 2",
        "Non-Represented State Employees",
        "Effective: 2026-07-01 - REGISTERED NURSE 2 - Non-Represented State Employees",
        "Step A B C L",
        "Annual 89,400 91,704 93,960 146,592",
        "Effective: 2026-07-01 - REGISTERED NURSE 2 - Coalition",
        "Annual 89,400 91,704 93,960 146,592",
    ]
    rows = st.read_lines(lines, wa)
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Registered Nurse 2", 89400.0, 146592.0)
    ]
    assert st.effective_date(lines, "u") == "2026-07-01"


def test_json_table_lines() -> None:
    text = (
        '[{"Market": "Nursing", "title": "Registered Nurse II", "code": "MDGB02",'
        ' "low": 53012, "high": "$88,353 "}]'
    )
    assert st.json_lines(text) == ["Registered Nurse II MDGB02 $53,012 $88,353"]


def test_graded_plan_reads_the_class_grade() -> None:
    ks = st.StateSource("ks", "KS", "State of Kansas", ("g", "c"), "hourly", (0, -1), grades=0)
    grades = st.grade_table(
        ["Kansas Civil Service Basic Pay Plan (effective June 07, 2026)",
         "36 30.10 30.85 31.62 52.40", "37 31.50 32.29 54.90"], ks)  # fmt: skip
    assert grades == {"36": (30.10, 52.40), "37": (31.50, 54.90)}
    rows = st.read_graded(
        [
            "Job Code Job Title Pay Grade",
            "7113F2 Registered Nurse 36",
            "7114F2 Registered Nurse Senior 37",
            "7110F2 Licensed Practical Nurse 36",
        ],
        grades,
    )
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Registered Nurse", 30.10, 52.40),
        ("Registered Nurse Senior", 31.50, 54.90),
    ]


def test_georgia_catalog_amounts_after_a_blank_line() -> None:
    ga = st.StateSource("ga", "GA", "State of Georgia", ("u",), "annual", (0, 2))
    lines = [
        "Job Code Catalog: Healthcare As of: 5/1/26",
        "HCP070 Registered Nurse 1 SWD J",
        "",
        "Min Salary Mid Salary Max Salary",
        "$41,569.83 $54,428.52 $67,287.20",
        "",
        "experience as a Registered Nurse (HCP073) or position",
        "Nurse 3 (HCT032) or position equivalent.",
        "HCT032 Licensed Practical Nurse 3 SWD G",
        "$26,635.71 $33,410.22 $40,184.72",
    ]
    rows = st.read_lines(lines, ga)
    assert [(r["title"], r["min"], r["max"]) for r in rows] == [
        ("Registered Nurse 1", 41569.83, 67287.20)
    ]
    assert st.effective_date(lines, "u") == "2026-05-01"


def test_iowa_class_list_with_grade_first() -> None:
    ia = st.StateSource(
        "ia", "IA", "State of Iowa", ("g", "c"), "annual", grades=0, grade_first=True
    )
    lines = [
        "014 AFSCME FY27 Pay Plan (06/19/2026 - 06/17/2027)",
        "014 30 $61,256.00 $90,688.00 $2,356.00 $3,488.00 $29.45 $43.60",
        "014 31 $64,000.00 $95,000.00 $2,461.54 $3,653.85 $30.77 $45.67",
    ]
    grades = st.grade_table(lines, ia)
    assert grades["30"] == (61256.0, 90688.0)
    rows = st.read_graded(
        [
            "02002 26 Licensed Practical Nurse 002",
            "02020 30 Registered Nurse 011",
            "02021 31 Nurse Clinician 011",
            "7210 615 Registered Nurse 400",
        ],
        grades,
        grade_first=True,
    )
    assert [(r["title"], r["min"]) for r in rows] == [
        ("Registered Nurse", 61256.0),
        ("Nurse Clinician", 64000.0),
    ]
    assert st.effective_date(lines, "u") == "2026-06-19"
