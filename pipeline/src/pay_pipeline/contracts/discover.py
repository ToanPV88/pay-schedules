"""Tìm hợp đồng giáo viên trong tài liệu pipeline đã tải từ website học khu (D-152).

Khi đi tìm bảng lương, pipeline đã tải hàng nghìn tài liệu của học khu. Nhiều tài liệu là toàn văn
thỏa ước lao động (bảng lương nằm ở phụ lục). Ở đây chỉ phân loại tài liệu đã có, không tải gì mới.

Tài liệu được coi là hợp đồng giáo viên khi:

* có từ 15 trang trở lên;
* ba trang đầu gọi tên một thỏa ước ("agreement", "contract", "negotiated", "master") giữa hội đồng
  hoặc học khu và một hội giáo viên ("association", "federation", "union");
* toàn văn có thủ tục khiếu nại ("grievance") và nói về giáo viên;
* ba trang đầu không nêu nhóm nhân viên khác (tài xế, lao công, thư ký, trợ giảng, hiệu trưởng).
"""

from __future__ import annotations

import csv
import json
import re
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

# Bang đã có kho hợp đồng tập trung (D-143 đến D-151): không cần tìm ở đây.
COVERED_FIPS = {"39", "34", "19", "18", "36", "26", "25"}

_AGREEMENT = re.compile(
    r"\b(?:agreement|contract|negotiated|master\s+(?:agreement|contract)|bargaining)\b", re.I
)
_UNION = re.compile(r"\b(?:association|federation|union|education\s+association|NEA|AFT)\b", re.I)
_EMPLOYER = re.compile(
    r"\b(?:board|school\s+district|district|committee|corporation|schools)\b", re.I
)
_TEACHER = re.compile(
    r"\bteach(?:er|ers|ing)\b|\bcertificated\b|\bcertified\b|\bprofessional\s+staff\b", re.I
)
_OTHER_UNIT = re.compile(
    r"\b(?:bus\s+drivers?|transportation\s+employees|custodi\w+|maintenance|secretar\w+|clerical|"
    r"paraprofessional\w*|para-?educators?|classified|food\s+service|administrators?\s+association|"
    r"principals?\s+association|support\s+(?:staff|personnel|professionals?))\b",
    re.I,
)


@dataclass(frozen=True)
class Candidate:
    nces_id: str
    release: str
    asset: str
    sha256: str
    url: str
    pages: int


def is_teacher_contract(cover: str, full: str, pages: int) -> bool:
    if pages < 15:
        return False
    if not (_AGREEMENT.search(cover) and _UNION.search(cover) and _EMPLOYER.search(cover)):
        return False
    if _OTHER_UNIT.search(cover) and not re.search(r"\bteachers?\b", cover, re.I):
        return False
    return bool(re.search(r"\bgrievance", full, re.I)) and len(_TEACHER.findall(full)) >= 10


def is_teacher_contract_cover(cover: str) -> bool:
    """Bìa bản scan: thỏa ước giữa hội đồng/học khu và hội giáo viên, không phải nhóm khác."""
    if not (_AGREEMENT.search(cover) and _UNION.search(cover) and _EMPLOYER.search(cover)):
        return False
    if _OTHER_UNIT.search(cover) and not re.search(r"\bteachers?\b", cover, re.I):
        return False
    return bool(
        re.search(r"\bteach|education\s+association|federation\s+of\s+teachers", cover, re.I)
    )


def _pdf_pages(path: Path) -> int:
    out = subprocess.run(  # noqa: S603
        ["pdfinfo", str(path)],  # noqa: S607
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    ).stdout
    m = re.search(r"^Pages:\s+(\d+)", out, re.M)
    return int(m.group(1)) if m else 0


def _pdf_text(path: Path, last: int | None = None) -> str:
    args = ["pdftotext", "-q"]
    if last is not None:
        args += ["-l", str(last)]
    out = subprocess.run(  # noqa: S603
        [*args, str(path), "-"],
        capture_output=True,
        text=True,
        timeout=120,
        check=False,
        errors="replace",
    )
    return out.stdout


def _ocr_cover(path: Path) -> str:
    """OCR hai trang đầu của bản scan (150 dpi), đủ để đọc tên thỏa ước trên bìa."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(  # noqa: S603
            ["pdftoppm", "-r", "150", "-gray", "-png", "-f", "1", "-l", "2", str(path), f"{tmp}/p"],  # noqa: S607
            capture_output=True,
            timeout=120,
            check=False,
        )
        parts = []
        for image in sorted(Path(tmp).glob("p-*.png")):
            out = subprocess.run(  # noqa: S603
                ["tesseract", str(image), "stdout", "--psm", "1"],  # noqa: S607
                capture_output=True,
                text=True,
                timeout=120,
                check=False,
                errors="replace",
            )
            parts.append(out.stdout)
        return "\n".join(parts)


def _words(text: str) -> int:
    return len(re.findall(r"[A-Za-z]{3,}", text))


def discover(docs: Path, manifest: Path, tag: str, ocr: bool = False) -> list[Candidate]:
    """Hợp đồng giáo viên trong một Release `docs-*` (thư mục đã giải nén docs.tar)."""
    data = json.loads(manifest.read_text())
    found = []
    for entry in data.get("files", []):
        name = str(entry.get("name", ""))
        nces = name.split("-")[0]
        if not nces.isdigit() or nces[:2] in COVERED_FIPS or not name.lower().endswith(".pdf"):
            continue
        path = docs / name
        if not path.exists():
            continue
        pages = _pdf_pages(path)
        if pages < 15:
            continue
        cover = _pdf_text(path, 3)
        scanned = _words(cover) < 30
        if scanned:
            if not ocr or pages < 20:
                continue
            # Bản scan: chỉ OCR bìa. Toàn văn sẽ được OCR ở Contracts collect; ở đây chưa có chữ
            # để kiểm "grievance", nên đòi bìa rõ ràng và tài liệu dài hơn.
            cover = _ocr_cover(path)
            if is_teacher_contract_cover(cover):
                found.append(
                    Candidate(nces, tag, name, str(entry["sha256"]), str(entry["url"]), pages)
                )
            continue
        if not (_AGREEMENT.search(cover) and _UNION.search(cover)):
            continue
        full = _pdf_text(path)
        if is_teacher_contract(cover, full, pages):
            found.append(Candidate(nces, tag, name, str(entry["sha256"]), str(entry["url"]), pages))
    return found


def write_candidates(found: list[Candidate], out: Path) -> None:
    new = not out.exists()
    with out.open("a", newline="") as fh:
        writer = csv.writer(fh)
        if new:
            writer.writerow(["nces_id", "release", "asset", "sha256", "url", "pages"])
        for c in found:
            writer.writerow([c.nces_id, c.release, c.asset, c.sha256, c.url, c.pages])
