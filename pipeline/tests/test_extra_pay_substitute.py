"""Lương dạy thay (PLAN 11, D-127), dòng GIẢ LẬP."""

from __future__ import annotations

import pytest

from pay_pipeline.extra_pay.substitute import check, rate_line


@pytest.mark.parametrize(
    ("line", "heading", "want"),
    [
        (
            "Sub Teacher Daily Rate (60 credits, AA degree, or higher) .. $150.00 ($20 an hour)",
            "SECTION 8 – SUBSTITUTES",
            ("Sub Teacher Daily Rate (60 credits, AA degree, or higher)", 150.0, "daily"),
        ),
        (
            "Certified Substitute Teachers are paid $130 per day",
            "",
            ("Certified Substitute Teachers", 130.0, "daily"),
        ),
        (
            "  CERTIFIED          $100.00",
            "Substitute Teacher Daily Pay",
            ("Substitute: CERTIFIED", 100.0, "daily"),
        ),
        (
            "Non-Certified Substitute   $12.00 per hour",
            "",
            ("Non-Certified Substitute", 12.0, "hourly"),
        ),
    ],
)
def test_rate_lines(line: str, heading: str, want: tuple[str, float, str]) -> None:
    assert rate_line(line, heading) == want


@pytest.mark.parametrize(
    ("line", "heading"),
    [
        ("Substitute bus drivers are paid $50 per day.", ""),
        ("Sub Food Service Hourly Rate   $15.00 an hour", "SUBSTITUTES"),
        (
            "teachers will be paid at the rate of eight dollars ($8.00) per fifteen (15) minute",
            "",
        ),
        ("Head Football Coach   $6,500", "Substitutes"),
        ("Summer School Substitute Teacher rate shall be per hour $43.60", ""),
        (
            "For a 50-60 minute period, teachers will be paid a flat rate of $62.",
            "Should a teacher substitute",
        ),
        ("Employees who retire shall receive payment of $50 for each unused sick leave day", ""),
    ],
)
def test_not_rate_lines(line: str, heading: str) -> None:
    assert rate_line(line, heading) is None


def test_only_daily_tables_are_published() -> None:
    rows = [{"label": "Certified Substitute", "amounts": [120.0]}]
    daily = {"rows": rows, "school_year": "2026-27", "pay_basis": "daily"}
    assert check(daily) == []
    assert check({**daily, "pay_basis": "hourly"}) != []
    assert check({**daily, "school_year": None}) != []
