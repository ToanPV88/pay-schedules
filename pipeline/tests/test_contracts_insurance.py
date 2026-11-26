"""Bước thử đọc phần phí bảo hiểm y tế giáo viên trả (D-149)."""

from pay_pipeline.contracts.insurance import read_insurance


def share(*pages: str) -> object:
    got = read_insurance(list(pages))
    return None if got is None else got.value


def test_board_and_employee_phrasing():
    assert share("The Board shall pay 85% of the monthly premium for health insurance.") == 15
    assert (
        share(
            "Employees will pay fourteen percent (14%) of the premium for major medical coverage."
        )
        == 14
    )
    assert share("The Board of Education will pay 87.5% of the health plan premium.") == "12.5"


def test_latest_year_wins_and_ambiguity_is_left_blank():
    years = (
        "Effective January 1, 2025, employees will pay 13% of the medical premium. "
        "Effective January 1, 2026, employees will pay 14% of the medical premium."
    )
    assert share(years) == 14
    # family and single differ in one sentence: no single answer
    assert (
        share("The Board will pay 80% of family health insurance premium and 90% of single.")
        is None
    )


def test_other_coverage_is_ignored():
    for text in (
        "The Board shall pay 90% of the premium for dental insurance.",
        "For employees who are husband and wife, the Board shall pay 100% of the health premium.",
        "The Board will pay 89% of any increase in single or family health premiums.",
        "The Board will pay up to 83.5% of the prescription drug premium.",
    ):
        assert share(text) is None, text
