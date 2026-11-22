"""Nurse pay of state governments: the RN classes of each state's civil-service pay plan (D-130).

A state employs registered nurses in its psychiatric hospitals, prisons, veterans homes and health
departments. Its pay plan (one document or page per state, published by the state personnel
office) gives each job class a salary range. This module downloads the configured documents and
reads the minimum and maximum of every registered-nurse class. Pay of nurses in private
hospitals is not here: these are state employees only.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from pay_pipeline.acquisition.http import FetchError, PoliteFetcher
from pay_pipeline.documents.classify import detect_kind
from pay_pipeline.pdf_pipeline.read import layout_lines


@dataclass(frozen=True)
class StateSource:
    code: str
    state: str
    name: str
    """The employer, as the page will show it ("State of Minnesota")."""
    urls: tuple[str, ...]
    basis: str
    """annual, monthly or hourly: what the amounts read from the document are."""
    pick: tuple[int, int] = (0, 1)
    """Which amounts of a class line are the minimum and the maximum (counted from 0)."""


SOURCES = (
    StateSource("mn", "MN", "State of Minnesota", (
        "https://mn.gov/mmb-stat/hr-toolbox/002-class-and-compensation/003-compensation/"
        "current-class-and-salary-range-report.pdf",), "annual", (4, 5)),
    StateSource("md", "MD", "State of Maryland", (
        "https://dbm.maryland.gov/employees/Documents/SalaryPlan/"
        "Title_Rate_July_1_2026_Accessible.pdf",), "annual"),
    StateSource("ca", "CA", "State of California", (
        "https://www.calhr.ca.gov/wp-content/uploads/sites/361/2026/08/PS_Sec_15.pdf",),
        "monthly"),
    StateSource("tx", "TX", "State of Texas", (
        "https://hr.sao.texas.gov/Compensation/JobDescriptions/1752.pdf",
        "https://hr.sao.texas.gov/Compensation/JobDescriptions/1755.pdf",
        "https://hr.sao.texas.gov/Compensation/JobDescriptions/1773.pdf"), "annual"),
    StateSource("ne", "NE", "State of Nebraska", (
        "https://das.nebraska.gov/personnel/docs/NE_DAS_Personnel_Classification_and_"
        "Compensation-Classification_and_Pay_Plan_07_01_2026.pdf",), "annual"),
    StateSource("co", "CO", "State of Colorado", (
        "https://dhr.colorado.gov/state-hr-professionals/state-of-colorado-pay-plans",),
        "monthly"),
    StateSource("de", "DE", "State of Delaware", (
        "https://dhr.delaware.gov/classcomp/pay-tables/fy27/071226/smv-rn.shtml",), "annual"),
    StateSource("wa", "WA", "State of Washington", tuple(
        "https://ofm.wa.gov/state-human-resources/compensation-job-classes/ClassifiedJobListing/"
        f"SalaryRange/{n}" for n in (727, 157, 156)), "annual"),
)  # fmt: skip


def fetch(
    sources: tuple[StateSource, ...], fetcher: PoliteFetcher, docs: Path
) -> list[dict[str, Any]]:
    """Download every document of every source. Returns manifest entries; a failed URL is
    recorded with its error instead of a file."""
    files: list[dict[str, Any]] = []
    for s in sources:
        for i, url in enumerate(s.urls, 1):
            entry: dict[str, Any] = {"url": url, "state_source": s.code, "state": s.state}
            try:
                response = fetcher.get(url)
            except FetchError as exc:
                files.append({**entry, "error": str(exc)[:200]})
                continue
            data = response.content
            ctype = response.headers.get("content-type") or ""
            ext = "pdf" if detect_kind(data) == "pdf" else "html"
            name = f"state-{s.code}-{i}.{ext}"
            (docs / name).write_bytes(data)
            files.append({
                **entry, "name": name, "final_url": response.final_url,
                "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data),
                "fetched_at": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "content_type": ctype,
            })  # fmt: skip
    return files


def text_lines(path: Path) -> list[str]:
    """The text of a document, one printed line per item (PDF: pdftotext -layout)."""
    if path.suffix == ".pdf":
        return [line.text for page in layout_lines(path) for line in page]
    from pay_pipeline.extra_pay.substitute import html_lines

    html = path.read_text(encoding="utf-8", errors="replace")
    return [line.text for line in html_lines(html)]


_AMOUNT = re.compile(r"\$?\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,6})?|\d+\.\d{2,6}|\d{4,6})(?![\d,])")
