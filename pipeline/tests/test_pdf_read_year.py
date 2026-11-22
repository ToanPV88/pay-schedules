from pay_pipeline.pdf_pipeline.read import nearest_year


def test_nearest_year_is_the_label_right_above_the_grid() -> None:
    context = "\n".join(
        [
            "Salary Schedule COLA",
            "2026-2027 School Year 2.95%",
            "2027-2028 School Year 2.95%",
            "2028-2029 School Year 2.95%",
            "Steps 0 and 1 will be dropped from the salary schedule for a new schedule.",
            "FY28",
            "ADV STUDY:",
        ]
    )
    assert nearest_year(context) == "2027-28"
    assert nearest_year("Salary schedule 2025-26 and 2026-27") is None
