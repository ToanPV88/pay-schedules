"""Gold set for coaching stipend tables (PLAN Công đoạn 11, nghiệm thu đợt 1; D-133).

Each ``pipeline/gold-stipend/*.json`` names a document (Release asset + URL + sha256), the page,
the school year and the rows of one stipend table as printed, typed from the page image. The
evaluation reads the document the way ``extra-pay-read`` does, keeps the tables the import would
publish (``build._good``) and compares the rows of those on the gold page (a table the reader
split in two counts as one) with the gold rows:

* rows are matched by label (normalised text, one containing the other), then by position when
  both tables have the same number of rows;
* a gold cell is right when the published amount is equal to the cent.

Acceptance (PLAN): over published tables, at least 99 % of gold cells right, and no published
table with a wrong cell.
"""

from __future__ import annotations

import datetime as dt
import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from pay_pipeline.extra_pay import read as sr
from pay_pipeline.extra_pay.build import DocReading, _good
from pay_pipeline.extra_pay.survey import survey_file


@dataclass(frozen=True)
class StipendGold:
    id: str
    nces_id: str
    district: str
    asset: str
    sha256: str
    page: int
    school_year: str
    columns: list[str]
    rows: list[tuple[str, list[float | None]]]


@dataclass
class StipendResult:
    id: str
    status: str  # published | not_published | error
    gold_cells: int = 0
    right_cells: int = 0
    wrong: list[str] = field(default_factory=list)
    note: str = ""


def load(directory: Path) -> list[StipendGold]:
    out = []
    for path in sorted(directory.glob("*.json")):
        d = json.loads(path.read_text(encoding="utf-8"))
        out.append(
            StipendGold(
                id=d["id"], nces_id=d["nces_id"], district=d["district"],
                asset=d["document"]["asset"], sha256=d["document"]["sha256"], page=d["page"],
                school_year=d["school_year"], columns=d["columns"],
                rows=[(r["label"], r["amounts"]) for r in d["rows"]],
            )
        )  # fmt: skip
    return out


def _norm(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def _match_rows(gold: list[str], got: list[str]) -> dict[int, int]:
    out: dict[int, int] = {}
    used: set[int] = set()
    for i, g in enumerate(gold):
        ng = _norm(g)
        for j, x in enumerate(got):
            nx = _norm(x)
            if j not in used and ng and nx and (ng == nx or ng in nx or nx in ng):
                out[i] = j
                used.add(j)
                break
    if len(out) < len(gold) and len(gold) == len(got):
        return {i: i for i in range(len(gold))}
    for i, g in enumerate(gold):  # "Football (2)" printed, "H Football" read: the words match
        words = {w for w in _norm(g).split() if not w.isdigit()}
        for j, x in enumerate(got):
            if i not in out and j not in used and words and words <= set(_norm(x).split()):
                out[i] = j
                used.add(j)
                break
    return out


def read_published(path: Path, today: dt.date) -> list[dict[str, Any]]:
    """The stipend tables of one document that the import would publish."""
    s = survey_file(path)
    if s is None or s.scanned or not s.stipend_pages:
        return []
    a, b = sr.read_document(path, s.stipend_pages)
    agreed = [sr.clean(t) for t in sr.agreed(a, b)]
    tables = [{**t, "problems": sr.check(t)} for t in agreed]
    reading = DocReading(
        nces_id=path.name[:7], asset_name=path.name, url="", sha256="", fetched_at="",
        content_type=None, release_tag="", stipend_pages=s.stipend_pages, kind="stipend",
        tables=tables, disagreed=0,
    )  # fmt: skip
    return _good(reading, today)


def compare(gold: StipendGold, table: dict[str, Any]) -> tuple[int, int, list[str]]:
    got_rows = [(r["label"], r["amounts"]) for r in table["rows"]]
    rows = _match_rows([g[0] for g in gold.rows], [g[0] for g in got_rows])
    total = right = 0
    wrong: list[str] = []
    for i, (label, amounts) in enumerate(gold.rows):
        for k, want in enumerate(amounts):
            if want is None:
                continue
            total += 1
            j = rows.get(i)
            have = got_rows[j][1][k] if j is not None and k < len(got_rows[j][1]) else None
            if have is not None and round(have * 100) == round(want * 100):
                right += 1
            else:
                wrong.append(f"{label} [{k}]: {want} ≠ {have}")
    return total, right, wrong


def evaluate(golds: list[StipendGold], docs: Path, today: dt.date) -> list[StipendResult]:
    out = []
    for g in golds:
        res = StipendResult(g.id, "not_published")
        try:
            tables = [t for t in read_published(docs / g.asset, today) if t["page"] == g.page]
        except Exception as exc:  # report, do not stop the evaluation
            res.status, res.note = "error", f"{type(exc).__name__}: {exc}"[:200]
            out.append(res)
            continue
        if tables:
            joined = {**tables[0], "rows": [r for t in tables for r in t["rows"]]}
            res.status = "published"
            res.gold_cells, res.right_cells, res.wrong = compare(g, joined)
            years = sorted({t["school_year"] for t in tables} - {g.school_year})
            if years:
                res.wrong.append(f"năm học {', '.join(years)} ≠ {g.school_year}")
        out.append(res)
    return out


def render(results: list[StipendResult]) -> str:
    pub = [r for r in results if r.status == "published"]
    cells = sum(r.gold_cells for r in pub)
    right = sum(r.right_cells for r in pub)
    bad = [r for r in pub if r.wrong]
    pct = 100 * right / cells if cells else 0.0
    lines = [
        "# Bộ chuẩn phụ cấp HLV (D-133)",
        "",
        f"- Bảng: {len(results)}; sẽ publish: {len(pub)}; không publish: "
        f"{sum(r.status == 'not_published' for r in results)}; lỗi: "
        f"{sum(r.status == 'error' for r in results)}",
        f"- Ô đúng trên các bảng sẽ publish: {right}/{cells} ({pct:.2f}%); ngưỡng PLAN ≥ 99%",
        f"- Bảng sai mà vẫn publish: {len(bad)} (ngưỡng PLAN: 0)",
        "",
        "| Bảng | Kết quả | Ô đúng | Ghi chú |",
        "|---|---|---|---|",
    ]
    for r in results:
        note = "; ".join(r.wrong[:3]) or r.note
        lines.append(f"| {r.id} | {r.status} | {r.right_cells}/{r.gold_cells} | {note} |")
    return "\n".join(lines) + "\n"
