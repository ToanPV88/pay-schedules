from pay_pipeline.schedules.model import Cell, Lane, ScheduleDraft, Step
from pay_pipeline.schedules.validate import check_staff


def _draft(title: str, lane: str) -> ScheduleDraft:
    return ScheduleDraft(
        state="CA",
        state_district_id="test",
        district_name="Test District",
        school_year="2026-27",
        lanes=[Lane(lane, lane)],
        steps=[Step("1", None)],
        cells={(0, 0): Cell(150_000_00)},
        title=title,
    )


def test_administrator_title_or_lane_is_held() -> None:
    assert check_staff(_draft("Certificated Management Salary Schedule", "1"))
    assert check_staff(_draft("Annual Salary Steps", "Superintendent"))
    assert check_staff(_draft("", "High School Principal"))


def test_teacher_schedule_passes() -> None:
    assert not check_staff(_draft("Teacher Salary Schedule", "BA+30"))
