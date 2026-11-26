"""SQL nạp điều khoản hợp đồng vào D1 (bảng `contract_terms`, migration 0019, D-145).

Mỗi học khu một dòng, ghi đè dòng cũ. Học khu có dòng thay đổi được đưa vào `cache_purge_queue`
(D-023) để trang học khu và trang hợp đồng được làm mới. Giá trị ngoài khoảng CHECK của schema bị
bỏ (NULL) thay vì làm hỏng cả lần nạp.
"""

from __future__ import annotations

import csv
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from pay_pipeline.catalog.d1sql import quote

EXTRACTOR = "contract-terms@2"

_RANGES = {
    "work_days": (150, 260),
    "sick_days_per_year": (1, 60),
    "sick_days_max": (1, 1000),
    "personal_days": (0, 30),
}
_FIELDS = ("term_start", "term_end", *_RANGES)


@dataclass(frozen=True)
class Contract:
    nces_id: str
    release: str
    asset: str
    sha256: str
    url: str


def read_list(path: Path) -> list[Contract]:
    with path.open(newline="") as fh:
        return [
            Contract(r["nces_id"], r["release"], r["asset"], r["sha256"], r["url"])
            for r in csv.DictReader(fh)
        ]


def _row(contract: Contract, got: dict[str, Any], stamp: str) -> dict[str, Any] | None:
    values: dict[str, Any] = {}
    evidence: dict[str, dict[str, Any]] = {}
    unlimited = 0
    for name in _FIELDS:
        term = got.get(name)
        if term is None:
            continue
        value = term["value"]
        if name == "sick_days_max" and value is None:
            unlimited = 1
        elif name in _RANGES:
            low, high = _RANGES[name]
            if not isinstance(value, int) or not low <= value <= high:
                continue
            values[name] = value
        else:
            values[name] = value
        evidence[name] = {"quote": term["quote"], "page": term["page"]}
    start, end = values.get("term_start"), values.get("term_end")
    if start and end and start >= end:
        values.pop("term_start")
        evidence.pop("term_start", None)
    if not evidence:
        return None
    if not contract.url.startswith("https://") or len(contract.sha256) != 64:
        return None
    return {
        "source_url": contract.url,
        "sha256": contract.sha256,
        "release_tag": contract.release,
        "asset_name": contract.asset,
        **{name: values.get(name) for name in _FIELDS},
        "sick_unlimited": unlimited,
        "evidence": json.dumps(evidence, ensure_ascii=False, separators=(",", ":")),
        "extractor": EXTRACTOR,
        "read_at": stamp,
    }


def comparable(row: dict[str, Any]) -> int:
    """Số điều khoản so sánh được (ngày làm việc, trần nghỉ bệnh, nghỉ việc riêng)."""
    return sum(
        (
            row["work_days"] is not None,
            row["sick_days_max"] is not None or row["sick_unlimited"] == 1,
            row["personal_days"] is not None,
        )
    )


def choose(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Một học khu có nhiều tài liệu (hợp đồng các năm, bản ghi nhớ sửa đổi): lấy hợp đồng mới nhất
    trong các tài liệu đọc được ít nhất một điều khoản so sánh được; hòa thì lấy tài liệu đọc được
    nhiều điều khoản hơn."""
    useful = [r for r in rows if comparable(r) > 0] or rows
    return max(useful, key=lambda r: (r["term_end"] or "", comparable(r), r["sha256"]))


def build_sql(contracts: list[Contract], terms: dict[str, dict[str, Any]], stamp: str) -> list[str]:
    """Một câu INSERT … ON CONFLICT mỗi học khu, rồi xếp hàng xóa cache cho học khu đã nạp."""
    sql: list[str] = []
    loaded: list[str] = []
    by_district: dict[str, list[dict[str, Any]]] = {}
    for contract in contracts:
        if not contract.nces_id.isdigit():
            continue
        row = _row(contract, terms.get(Path(contract.asset).stem, {}), stamp)
        if row is not None:
            by_district.setdefault(contract.nces_id, []).append(row)
    for nces_id, rows in sorted(by_district.items()):
        row = choose(rows)
        cols = ", ".join(row)
        vals = ", ".join(quote(v) for v in row.values())
        updates = ", ".join(f"{c} = excluded.{c}" for c in row)
        sql.append(
            f"INSERT INTO contract_terms (district_id, {cols}) SELECT id, {vals} FROM districts"
            f" WHERE nces_id = {quote(nces_id)} AND true"
            f" ON CONFLICT (district_id) DO UPDATE SET {updates}"
        )
        loaded.append(nces_id)
    if loaded:
        ids = ", ".join(quote(i) for i in loaded)
        sql.append(
            "INSERT INTO cache_purge_queue (district_id, queued_at) SELECT id,"
            f" {quote(stamp)} FROM districts WHERE nces_id IN ({ids}) AND true"
            " ON CONFLICT (district_id) DO UPDATE SET queued_at = excluded.queued_at"
        )
    return sql
