"""Nurse wage tables: read the union contracts of one Release, choose, build D1 SQL (D-128).

``read_dir`` reads every PDF of a ``docs-nurse-*`` Release and keeps the wage scales both readers
agree on. ``employers_sql`` turns the units that have at least one passing, current table into
``nurse_employers`` / ``nurse_tables`` / ``nurse_cells`` rows. A unit in the import has all its
earlier tables replaced. Only tables that pass every check are published; nothing is reviewed by
hand (D-034).
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from pay_pipeline.catalog.d1sql import batched_insert, quote
from pay_pipeline.nurse import read as nr

MIN_YEAR = 2025
"""A table whose latest column (or document) year is older than this is out of date."""
MAX_TABLES = 4
UNION_NAMES = {"wsna": "Washington State Nurses Association"}


def read_dir(docs: Path, manifest: Path, release_tag: str) -> list[dict[str, Any]]:
    files = {f["name"]: f for f in json.loads(manifest.read_text()).get("files", [])}
    out = []
    for path in sorted(docs.glob("*.pdf")):
        meta = files.get(path.name)
        if meta is None or "state_source" in meta:  # state pay plans: nurse.state (D-130)
            continue
        try:
            tables = nr.read_document(path)
        except Exception as exc:  # a broken file is skipped, not fatal
            print(f"bỏ qua {path.name}: {type(exc).__name__}: {exc}"[:300])
            continue
        out.append({
            "asset_name": path.name, "release_tag": release_tag, "url": meta["url"],
            "final_url": meta.get("final_url"), "sha256": meta["sha256"],
            "fetched_at": meta["fetched_at"], "unit": meta["unit"],
            "tables": [{**t, "problems": nr.check(t)} for t in tables],
        })  # fmt: skip
    return out


def _doc_year(r: dict[str, Any]) -> int | None:
    """The last year of the contract term in its file name or URL ("CBA-2025-2028")."""
    years = [int(y) for y in re.findall(r"20[1-3]\d", f"{r['url']} {r['asset_name']}")]
    return max(years) if years else None


def latest_year(table: dict[str, Any], url: str) -> int | None:
    dates = [d for c in table["columns"] if (d := nr.header_date(c.replace("Effective ", "")))]
    if dates:
        return max(int(d[:4]) for d in dates)
    years = [int(y) for y in re.findall(r"20[1-3]\d", url)]
    return max(years) if years else None


def _latest_effective(table: dict[str, Any]) -> str | None:
    dates = [d for c in table["columns"] if (d := nr.header_date(c.replace("Effective ", "")))]
    return max(dates) if dates else None


def table_title(t: dict[str, Any], r: dict[str, Any]) -> str:
    text = f"{r['asset_name']} {r['url']} {t.get('context', '')}"
    if re.search(r"\bLPN\b|practical nurse", text, re.I):
        return "LPN hourly wage scale"
    return "Nurse hourly wage scale"


def unit_name(name: str) -> str:
    return re.sub(r"\s+(Local Unit|LU)$", "", name.strip()).strip() or name


_NOT_RN = re.compile(
    r"pharm|therap|technolog|technician|\btechs?\b|respirator|radiolog|laborator|\bservice\b|"
    r"maintenance|clerical|\blpns?\b|practical nurse|\baides?\b|assistant|housekeep|dietar|"
    r"transport|paramedic|\bemts?\b|\bcna\b|navigator|secretar|\bclerk",
    re.I,
)


def is_rn(t: dict[str, Any], r: dict[str, Any]) -> bool:
    """A registered nurse scale: no other job in the column headers, the lines above the table,
    or the document's name (a technical or service unit's contract)."""
    text = " ".join([*t["columns"], t.get("context", "")[-200:], r["asset_name"], r["url"]])
    return not _NOT_RN.search(text)


def choose(readings: list[dict[str, Any]]) -> dict[tuple[str, str], list[dict[str, Any]]]:
    """Per unit (state, slug): the RN tables of its newest contract that pass every check,
    duplicates dropped, at most four."""
    newest: dict[tuple[str, str], int] = {}
    for r in readings:
        key = (r["unit"]["state"], r["unit"]["slug"])
        for t in r["tables"]:
            year = latest_year(t, r["url"])
            if not t["problems"] and year is not None and is_rn(t, r):
                newest[key] = max(newest.get(key, 0), _doc_year(r) or year)
    out: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for r in readings:
        unit = r["unit"]
        key = (unit["state"], unit["slug"])
        for t in r["tables"]:
            year = latest_year(t, r["url"])
            if t["problems"] or year is None or year < MIN_YEAR or not is_rn(t, r):
                continue
            if (_doc_year(r) or year) < newest.get(key, 0):
                continue  # an older contract of the same unit
            chosen = out.setdefault(key, [])
            last = chosen[-1] if chosen else None
            if (
                last is not None
                and last["_reading"] is r
                and last["page"] + 1 == t["page"]
                and last["columns"] == t["columns"]
                and not {x["label"].lower() for x in t["rows"]}
                & {x["label"].lower() for x in last["rows"]}
            ):
                # The scale goes on over the page: one table.
                last["rows"] = last["rows"] + t["rows"]
                last["_rows"] += [(x["label"].lower(), tuple(x["rates"])) for x in t["rows"]]
                continue
            rows = [(x["label"].lower(), tuple(x["rates"])) for x in t["rows"]]
            if any(c["_rows"] == rows for c in chosen) or len(chosen) >= MAX_TABLES:
                continue
            chosen.append({**t, "_rows": rows, "_reading": r})
    return out


def employers_sql(readings: list[dict[str, Any]]) -> tuple[list[str], list[str]]:
    """SQL statements and a short report line per unit."""
    chosen = choose(readings)
    units = {(r["unit"]["state"], r["unit"]["slug"]): r["unit"] for r in readings}
    report = []
    sql: list[str] = []
    cells: list[tuple[str, str, int, int, str, int, str, int]] = []
    for key in sorted(units):
        unit = units[key]
        tables = chosen.get(key, [])
        report.append(f"{key[0]}/{key[1]}: {len(tables)} bảng")
        if not tables:
            continue
        state, slug = quote(unit["state"]), quote(unit["slug"])
        union_name = unit.get("union_name") or UNION_NAMES.get(unit["union"], unit["union"])
        employer = f"(SELECT id FROM nurse_employers WHERE state = {state} AND slug = {slug})"
        sql.append(
            "INSERT INTO nurse_employers (state, slug, name, union_code, union_name, unit_url)"
            f" VALUES ({state}, {slug}, {quote(unit_name(unit['name']))}, {quote(unit['union'])},"
            f" {quote(union_name)}, {quote(unit['url'])})"
            " ON CONFLICT (state, slug) DO UPDATE SET name = excluded.name,"
            " unit_url = excluded.unit_url,"
            " updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')"
        )
        sql.append(f"DELETE FROM nurse_tables WHERE employer_id = {employer}")
        for pos, t in enumerate(tables, start=1):
            r = t["_reading"]
            title = table_title(t, r)
            if sum(table_title(x, x["_reading"]) == title for x in tables) > 1:
                title = f"{title} (contract page {t['page']})"
            sql.append(
                "INSERT INTO nurse_tables (employer_id, position, title, row_header,"
                " latest_effective, source_url, source_page, source_sha256, release_tag,"
                " asset_name, fetched_at) VALUES"
                f" ({employer}, {pos}, {quote(title)}, 'Step',"
                f" {quote(_latest_effective(t))}, {quote(r['final_url'] or r['url'])},"
                f" {t['page']}, {quote(r['sha256'])}, {quote(r['release_tag'])},"
                f" {quote(r['asset_name'])}, {quote(r['fetched_at'])})"
            )
            blank = "Hourly rate" if len(t["columns"]) == 1 else ""
            cells += [
                (unit["state"], unit["slug"], pos, i + 1, row["label"], j + 1,
                 t["columns"][j] or blank, round(v * 100))
                for i, row in enumerate(t["rows"])
                for j, v in enumerate(row["rates"])
            ]  # fmt: skip
    if not sql:
        return sql, report
    stage = [
        "CREATE TABLE IF NOT EXISTS _imp_nurse_cells (state TEXT, slug TEXT, position INTEGER,"
        " row_pos INTEGER, row_label TEXT, col_pos INTEGER, col_label TEXT, amount_cents INTEGER)",
        "DELETE FROM _imp_nurse_cells",
    ]
    sql = stage + sql
    sql += batched_insert(
        "INSERT INTO _imp_nurse_cells (state, slug, position, row_pos, row_label, col_pos,"
        " col_label, amount_cents)",
        cells,
    )
    sql.append(
        "INSERT INTO nurse_cells (table_id, row_pos, row_label, col_pos, col_label, amount_cents)"
        " SELECT t.id, c.row_pos, c.row_label, c.col_pos, c.col_label, c.amount_cents"
        " FROM _imp_nurse_cells c JOIN nurse_employers e ON e.state = c.state AND e.slug = c.slug"
        " JOIN nurse_tables t ON t.employer_id = e.id AND t.position = c.position"
    )
    sql.append("DROP TABLE _imp_nurse_cells")
    return sql, report
