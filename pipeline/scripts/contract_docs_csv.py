"""Danh sách nces_id,file,url từ một danh sách hợp đồng đã thu thập (D-155).

Đầu vào: CSV `nces_id,release,asset,sha256,url,...` (như `pipeline/sources/contracts-*.csv`).
Đầu ra: CSV `nces_id,file,url` cho `pdf-gather --manual`, với `file` là `<release>/<asset>`, cùng
danh sách Release (mỗi dòng một tag) để workflow tải tài liệu về `manual/<tag>`.
"""

import csv
import re
import sys
from pathlib import Path

TAG = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,120}")
ASSET = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,200}")


def main(source: Path, out: Path, tags_out: Path) -> None:
    rows: list[tuple[str, str, str]] = []
    tags: set[str] = set()
    seen: set[str] = set()
    for r in csv.DictReader(source.open(newline="", encoding="utf-8")):
        nces, tag, asset, url = r["nces_id"], r["release"], r["asset"], r["url"]
        if not (re.fullmatch(r"\d{7}", nces) and TAG.fullmatch(tag) and ASSET.fullmatch(asset)):
            continue
        if nces in seen or not url.startswith("http"):
            continue
        seen.add(nces)
        tags.add(tag)
        rows.append((nces, f"{tag}/{asset}", url))
    with out.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["nces_id", "file", "url"])
        w.writerows(rows)
    tags_out.write_text("".join(f"{t}\n" for t in sorted(tags)), encoding="utf-8")
    print(f"Hợp đồng làm nguồn bảng lương: {len(rows)} tệp, {len(tags)} Release")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
