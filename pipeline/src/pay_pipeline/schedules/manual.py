"""One schedule transcribed from a district document and checked by hand (D-199).

For documents the PDF readers get wrong. The JSON file records the source (URL, SHA-256, time,
page) and every amount in whole dollars; the same checks as an import apply, and a file with any
finding produces no SQL.
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

from pay_pipeline.schedules.d1sql import schedules_sql
from pay_pipeline.schedules.model import Cell, Lane, ScheduleDraft, Step, Stipend
from pay_pipeline.schedules.state_import import (
    ImportResult,
    Prepared,
    RunRecord,
    SourceDocument,
)
from pay_pipeline.schedules.validate import validate

IMPORTER = "manual-entry@1"


def manual_sql(path: Path, now: dt.datetime) -> list[str]:
    raw = path.read_text(encoding="utf-8")
    data = json.loads(raw)
    src = data["source"]
    notes = data.get("cell_notes", {})
    draft = ScheduleDraft(
        state=data["state"],
        state_district_id=data["nces_id"],
        district_name=data["district_name"],
        school_year=data["school_year"],
        title=data["title"],
        lanes=[Lane(data["lane"]["label"], data["lane"]["normalized"])],
        steps=[Step(s["label"], s["years"]) for s in data["steps"]],
        cells={
            (i, 0): Cell(s["amount"] * 100, notes.get(s["label"]))
            for i, s in enumerate(data["steps"])
        },
        notes=data.get("notes"),
        source_page=src["page"],
        stipends=[Stipend(s["name"], s["amount"] * 100) for s in data.get("stipends", [])],
    )
    issues = validate(draft, today=now.date())
    if issues:
        raise ValueError("; ".join(f"[{i.code}] {i.message}" for i in issues))
    source = SourceDocument(
        asset_name=path.name,
        url=src["url"],
        sha256=src["sha256"],
        fetched_at=src["fetched_at"],
        mime=src.get("mime"),
        release_tag=None,
        district_nces=data["nces_id"],
    )
    result = ImportResult(
        sources=[source],
        prepared=[Prepared(1, draft, data["nces_id"], data["district_name"], source, IMPORTER, [])],
        skipped=[],
        catalog={},
        runs=[RunRecord(source.url, source.sha256, IMPORTER, None, raw, None)],
    )
    return schedules_sql(result, now)
