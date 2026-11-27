import csv
import importlib.util
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "contract_docs_csv.py"


def load():
    spec = importlib.util.spec_from_file_location("contract_docs_csv", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_builds_manual_list_and_tags(tmp_path: Path) -> None:
    source = tmp_path / "list.csv"
    source.write_text(
        "nces_id,release,asset,sha256,url\n"
        "0625800,docs-contract-1-s0,0625800-aa.pdf,x,https://example.org/a.pdf\n"
        "0625800,docs-contract-1-s1,0625800-bb.pdf,y,https://example.org/b.pdf\n"  # trùng học khu
        "bad,docs-contract-1-s0,bad.pdf,z,https://example.org/c.pdf\n"  # mã sai
        "2500001,src-ma-1,2500001-dese-teachers,w,https://example.org/d\n"
        "0611460,../evil,0611460-cc.pdf,v,https://example.org/e.pdf\n"  # tag sai
        "0611461,docs-contract-1-s0,0611461-dd.pdf,u,ftp://example.org/f.pdf\n",  # không phải http
        encoding="utf-8",
    )
    out, tags = tmp_path / "out.csv", tmp_path / "tags.txt"
    load().main(source, out, tags)
    rows = list(csv.DictReader(out.open(encoding="utf-8")))
    assert [(r["nces_id"], r["file"]) for r in rows] == [
        ("0625800", "docs-contract-1-s0/0625800-aa.pdf"),
        ("2500001", "src-ma-1/2500001-dese-teachers"),
    ]
    assert tags.read_text().split() == ["docs-contract-1-s0", "src-ma-1"]
