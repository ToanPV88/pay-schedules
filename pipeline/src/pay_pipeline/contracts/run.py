"""Đọc điều khoản hợp đồng cho cả thư mục văn bản và đo độ chính xác trên bộ chuẩn (PLAN 11)."""

from __future__ import annotations

import collections
import csv
import json
from dataclasses import dataclass, field
from pathlib import Path

from pay_pipeline.contracts.terms import FIELDS, Term, read_terms, split_pages

# Cột của bộ chuẩn → trường của bộ đọc. "?" = chưa biết (không chấm), "-" = hợp đồng không ghi,
# "unlimited" = tích lũy không giới hạn.
GOLD_COLUMNS = {
    "start": "term_start",
    "end": "term_end",
    "work_days": "work_days",
    "sick_per_year": "sick_days_per_year",
    "sick_max": "sick_days_max",
    "personal": "personal_days",
}


def read_text_file(path: Path) -> dict[str, Term]:
    return read_terms(split_pages(path.read_text(errors="replace")))


def read_dir(text_dir: Path) -> dict[str, dict[str, Term]]:
    """Mỗi tệp `<nces_id>-<sha>.txt` (pdftotext -layout) → các điều khoản đọc được."""
    return {f.stem: read_text_file(f) for f in sorted(text_dir.glob("*.txt"))}


def to_json(terms: dict[str, dict[str, Term]]) -> dict[str, dict[str, dict[str, object]]]:
    return {
        key: {name: {"value": t.value, "page": t.page, "quote": t.quote} for name, t in got.items()}
        for key, got in terms.items()
    }


def coverage(terms: dict[str, dict[str, Term]]) -> list[str]:
    """Mỗi trường: số hợp đồng đọc được và các giá trị hay gặp."""
    n = len(terms)
    lines = [f"{n} hợp đồng"]
    for name in FIELDS:
        values = [got[name].value for got in terms.values() if name in got]
        common = collections.Counter(values).most_common(6)
        shown = ", ".join(f"{'unlimited' if v is None else v} ×{c}" for v, c in common)
        pct = 100 * len(values) / n if n else 0
        lines.append(f"{name}: {len(values)} ({pct:.0f}%); {shown}")
    return lines


@dataclass
class FieldScore:
    ok: int = 0
    missed: int = 0
    wrong: int = 0


@dataclass
class Evaluation:
    fields: dict[str, FieldScore] = field(default_factory=dict)
    problems: list[str] = field(default_factory=list)

    @property
    def wrong(self) -> int:
        return sum(s.wrong for s in self.fields.values())


def _shown(term: Term | None) -> str | None:
    if term is None:
        return None
    return "unlimited" if term.value is None else str(term.value)


def evaluate(gold: Path, text_dir: Path) -> Evaluation:
    result = Evaluation(fields={name: FieldScore() for name in GOLD_COLUMNS.values()})
    with gold.open(newline="") as fh:
        for row in csv.DictReader(fh, delimiter="\t"):
            got = read_text_file(text_dir / f"{row['file']}.txt")
            for column, name in GOLD_COLUMNS.items():
                want = row[column]
                if want == "?":
                    continue
                score = result.fields[name]
                term = got.get(name)
                value = _shown(term)
                want_value = None if want == "-" else want
                if value == want_value:
                    score.ok += 1
                elif value is None:
                    score.missed += 1
                    result.problems.append(f"bỏ sót {row['file']} {name}: chuẩn {want}")
                else:
                    score.wrong += 1
                    quote = term.quote[:160] if term else ""
                    result.problems.append(
                        f"sai {row['file']} {name}: chuẩn {want}, đọc {value} (tr. "
                        f"{term.page if term else '?'}: {quote})"
                    )
    return result


def report(result: Evaluation) -> str:
    lines = ["| Trường | Đúng | Bỏ sót | Sai |", "| --- | ---: | ---: | ---: |"]
    for name, s in result.fields.items():
        lines.append(f"| {name} | {s.ok} | {s.missed} | {s.wrong} |")
    lines.append("")
    lines.extend(f"- {p}" for p in result.problems)
    return "\n".join(lines) + "\n"


def write_json(terms: dict[str, dict[str, Term]], out: Path) -> None:
    out.write_text(json.dumps(to_json(terms), ensure_ascii=False, indent=1))
