"""Print published teacher schedules that look like another job's table (D-196). Read-only."""

import json
import re
import sys

WORDS = re.compile(
    r"superintendent|principal|\bdirectors?\b|\bchief\b|\bmanagement\b|\bcabinet\b|administrator",
    re.I,
)
FILE_WORDS = re.compile(r"admin|cabinet|manag|director|principal|superintend", re.I)

with open(sys.argv[1], encoding="utf-8") as handle:
    rows = json.load(handle)[0]["results"]
for row in rows:
    why = []
    if WORDS.search(row["title"] or "") or WORDS.search(row["lanes"] or ""):
        why.append("heading")
    if FILE_WORDS.search((row["url"] or "").rstrip("/").rsplit("/", 1)[-1]):
        why.append("filename")
    if row["pay_basis"] == "annual" and (row["max_cents"] or 0) >= 200_000_00:
        why.append("high")
    if why:
        out = {k: row[k] for k in ("id", "nces_id", "state", "name", "school_year", "title", "url")}
        out["lanes"] = (row["lanes"] or "")[:160]
        out["max"] = (row["max_cents"] or 0) / 100
        out["why"] = why
        print("ROW " + json.dumps(out, ensure_ascii=False))
print(f"CANDIDATES {len(rows)}")
