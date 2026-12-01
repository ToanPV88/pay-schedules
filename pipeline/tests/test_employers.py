"""Employer classification and seed intake (D-166). Offline; hosts under example.invalid."""

from __future__ import annotations

import csv
import io
import json
from pathlib import Path

import pytest

from pay_pipeline.cli import main
from pay_pipeline.employers.classify import classify_title, title_key
from pay_pipeline.employers.seeds import COLUMNS, build_outputs, parse_csv, skipped_csv
from pay_pipeline.sources import load_manifest


@pytest.mark.parametrize(
    ("title", "occupation"),
    [
        ("Police Officer", "police"),
        ("POLICE OFFICER II", "police"),
        ("Police Sergeant", "police"),
        ("Police Officer Trainee", "police"),
        ("Police Recruit", "police"),
        ("Firefighter", "firefighters"),
        ("Fire Fighter/Paramedic", "firefighters"),
        ("Firefighter-EMT", "firefighters"),
        ("Fire Engineer III", "firefighters"),
        ("Fire Apparatus Operator", "firefighters"),
        ("Fire Captain", "firefighters"),
    ],
)
def test_exact_titles_are_auto_confirmed(title: str, occupation: str) -> None:
    [proposal] = classify_title(title)
    assert proposal.occupation == occupation
    assert proposal.auto_confirm is True
    assert proposal.rule == "exact-title"
    assert proposal.method == "rule"


@pytest.mark.parametrize(
    ("title", "occupation"),
    [
        ("Police Chief", "police"),
        ("Deputy Sheriff", "police"),
        ("Police Cadet", "police"),
        ("Fire Chief", "firefighters"),
        ("Fire Battalion Chief", "firefighters"),
    ],
)
def test_other_keyword_matches_are_proposals_only(title: str, occupation: str) -> None:
    [proposal] = classify_title(title)
    assert proposal.occupation == occupation
    assert proposal.auto_confirm is False
    assert proposal.confidence < 1


@pytest.mark.parametrize(
    "title",
    [
        "Police Records Clerk",
        "Police Communications Dispatcher",
        "Police Crime Scene Technician",
        "Fire Inspector",
        "Fire Marshal",
        "Fire Prevention Specialist",
        "Fire Mechanic",
        "Corrections Officer",
        "Librarian",
        "Teacher",
        "",
        "   ",
    ],
)
def test_support_and_unrelated_titles_get_no_proposal(title: str) -> None:
    assert classify_title(title) == []


def test_title_key_matches_database_definition() -> None:
    assert title_key("  Police   Officer ") == "police officer"


def row(**over: str) -> dict[str, str]:
    base = {
        "employer_name": "Test City",
        "state": "TX",
        "employer_type": "city",
        "occupation": "police",
        "document_type": "PAY_PLAN",
        "url": "https://pay.example.invalid/test-city/pay-plan.pdf",
        "landing_page_url": "https://pay.example.invalid/test-city/hr",
        "document_title": "Test pay plan",
        "effective_date_or_fiscal_year": "FY2026-27",
        "file_format": "pdf",
        "pay_basis_seen": "hourly",
        "hours_basis_text": "",
        "shared_url": "NO",
        "employer_note": "",
        "notes": "",
    }
    base.update(over)
    return base


def to_csv(rows: list[dict[str, str]]) -> str:
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=list(COLUMNS), quoting=csv.QUOTE_ALL)
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def test_seed_rows_are_validated_and_rejects_are_explained() -> None:
    text = to_csv(
        [
            row(),
            row(employer_name="Test Town", url="https://www.glassdoor.com/x", state="OH"),
            row(employer_name="Job Only", document_type="JOB_POSTING_ONLY"),
            row(employer_name="Nowhere", document_type="NOT_FOUND", url=""),
            row(employer_name="Plain Http", url="http://pay.example.invalid/a.pdf"),
            row(employer_name="Bad State", state="ZZ"),
            row(employer_name="Bad Occ", occupation="nurses"),
            row(),  # exact duplicate
        ]
    )
    rows, skipped = parse_csv(text)
    assert [r.employer for r in rows] == ["Test City"]
    reasons = {s.employer: s.reason for s in skipped}
    assert "aggregator" in reasons["Test Town"]
    assert reasons["Job Only"].startswith("document_type JOB_POSTING_ONLY")
    assert reasons["Nowhere"].startswith("document_type NOT_FOUND")
    assert reasons["Plain Http"] == "not an https URL"
    assert reasons["Bad State"].startswith("state")
    assert reasons["Bad Occ"].startswith("occupation")
    assert "duplicate" in reasons["Test City"]
    assert skipped_csv(skipped).splitlines()[0] == "line,employer,url,reason"


def test_missing_columns_are_reported() -> None:
    with pytest.raises(ValueError, match="Thiếu cột"):
        parse_csv('"employer_name","url"\n"A","https://x.example.invalid"\n')


def test_shared_url_becomes_one_download_with_all_employers_and_occupations(tmp_path: Path) -> None:
    shared = "https://pay.example.invalid/city-wide.pdf"
    rows, _ = parse_csv(
        to_csv(
            [
                row(url=shared, occupation="police", shared_url="YES"),
                row(url=shared, occupation="fire", shared_url="YES"),
                row(
                    employer_name="Test County",
                    url=shared,
                    shared_url="YES",
                    occupation="police_and_fire",
                ),
                row(
                    employer_name="Other City",
                    url="https://pay.example.invalid/other.xlsx",
                    file_format="xlsx",
                ),
            ]
        )
    )
    manifest, targets = build_outputs(rows, "src-employers-pilot-test", "test")
    assert len(manifest["files"]) == 2
    [wide] = [t for t in targets["targets"] if t["url"] == shared]
    assert wide["shared"] is True
    assert wide["employers"] == ["TX/test-city", "TX/test-county"]
    assert wide["occupations"] == ["firefighters", "police"]
    assert wide["method"] == "seed"
    # The manifest is accepted by the existing fetch-sources loader (https only, unique names).
    path = tmp_path / "manifest.json"
    path.write_text(json.dumps(manifest), encoding="utf-8")
    loaded = load_manifest(path)
    assert {f.url for f in loaded.files} == {shared, "https://pay.example.invalid/other.xlsx"}
    assert all(f.optional for f in loaded.files)


def test_cli_writes_manifest_targets_and_skipped(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    csv_path = tmp_path / "gemini.csv"
    csv_path.write_text(
        to_csv([row(), row(employer_name="Bad", url="http://x.example.invalid/a")]),
        encoding="utf-8",
    )
    out = tmp_path / "out"
    code = main(
        ["employer-seeds", str(csv_path), "--out", str(out), "--release-prefix", "src-test"]
    )
    assert code == 0
    assert "1 dòng hợp lệ, 1 URL, 1 employer, 1 dòng bị loại" in capsys.readouterr().out
    assert load_manifest(out / "manifest.json").release_prefix == "src-test"
    assert json.loads((out / "targets.json").read_text())["targets"][0]["employers"] == [
        "TX/test-city"
    ]
    assert "not an https URL" in (out / "skipped.csv").read_text()
