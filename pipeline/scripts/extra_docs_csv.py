"""Danh sách nces_id,file,url của tài liệu đã tải khi crawl phụ cấp và lương dạy thay (D-131).

Đầu vào: thư mục chứa manifest.json của từng Release docs-stipend-*, tên tệp là <tag>.json.
Chỉ lấy PDF, DOCX, XLSX đặt tên theo mã NCES; `file` là <tag>/<tên tệp> trong thư mục tài liệu.
"""

import csv
import json
import re
import sys
from pathlib import Path


def main(manifests: Path, out: Path) -> None:
    rows: list[tuple[str, str, str]] = []
    seen: set[tuple[str, str]] = set()
    for path in sorted(manifests.glob("*.json")):
        tag = path.stem
        for f in json.loads(path.read_text()).get("files", []):
            name = f.get("name", "")
            url = f.get("final_url") or f.get("url") or ""
            if not re.fullmatch(r"\d{7}-[0-9a-f]{6,}\.(pdf|docx|xlsx)", name):
                continue
            key = (name[:7], f.get("sha256") or name)
            if key in seen or not url.startswith("http"):
                continue
            seen.add(key)
            rows.append((name[:7], f"{tag}/{name}", url))
    with out.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["nces_id", "file", "url"])
        w.writerows(rows)
    districts = len({r[0] for r in rows})
    print(f"Tài liệu từ crawl phụ cấp/dạy thay: {len(rows)} tệp, {districts} học khu")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
