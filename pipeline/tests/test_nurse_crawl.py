"""Crawl hợp đồng y tá trên trang công đoàn GIẢ LẬP (không mạng)."""

from __future__ import annotations

import json
from pathlib import Path

import httpx

from pay_pipeline.discover.crawl import Link
from pay_pipeline.nurse.crawl import Union, crawl, score_doc
from tests.test_pdf_pipeline import make_pdf

SITE = "https://nurses.example.invalid"
HTML = {"content-type": "text/html"}
UNION = Union("test", "Test Nurses", "ZZ", f"{SITE}/union",
              r"^https://nurses\.example\.invalid/union/([a-z0-9-]+)/?$",
              ("{unit}", "{unit}/document-library"))  # fmt: skip


def test_score_prefers_contracts_over_summaries() -> None:
    assert score_doc(Link("https://x/Contract-2025-2028.pdf", "Contract")) > 3
    assert score_doc(Link("https://x/Contract-Summary-2023.pdf", "Summary")) < 3
    assert score_doc(Link("https://x/LUO-Nomination-Form.pdf", "")) < 3


def test_crawl_downloads_unit_contracts(tmp_path: Path) -> None:
    pdf = make_pdf(["Wage Scale", "Step 1   $52.10"])
    routes = {
        f"{SITE}/robots.txt": httpx.Response(200, text="User-agent: *\nAllow: /\n"),
        f"{SITE}/union": httpx.Response(200, headers=HTML, html=(
            f'<a href="{SITE}/union/st-elsewhere">St Elsewhere</a><a href="{SITE}/x">X</a>')),
        f"{SITE}/union/st-elsewhere": httpx.Response(200, headers=HTML,
            html="<h1>St. Elsewhere Hospital</h1>"),
        f"{SITE}/union/st-elsewhere/document-library": httpx.Response(200, headers=HTML, html=(
            f'<a href="{SITE}/f/Contract-2025-2028.pdf">Contract 2025-2028</a>'
            f'<a href="{SITE}/f/Summary.pdf">Contract Summary</a>')),
        f"{SITE}/f/Contract-2025-2028.pdf": httpx.Response(200, content=pdf),
    }  # fmt: skip
    transport = httpx.MockTransport(lambda r: routes.get(str(r.url), httpx.Response(404)))
    results = crawl(
        tmp_path, "ua", unions=(UNION,), sites=(), transport=transport, sleep=lambda _: None
    )
    assert [(r.slug, r.name, r.status) for r in results] == [
        ("st-elsewhere", "St. Elsewhere Hospital", "ok")
    ]
    manifest = json.loads((tmp_path / "docs" / "manifest.json").read_text())
    assert [f["url"] for f in manifest["files"]] == [f"{SITE}/f/Contract-2025-2028.pdf"]
    assert manifest["files"][0]["unit"]["state"] == "ZZ"


def test_employer_from_cover() -> None:
    from pay_pipeline.nurse.crawl import employer_from_cover

    assert (
        employer_from_cover(
            "COLLECTIVE BARGAINING AGREEMENT By and Between ASTRIA SUNNYSIDE HOSPITAL and "
            "WASHINGTON STATE NURSES ASSOCIATION 2025-2028"
        )
        == "Astria Sunnyside Hospital"
    )
    assert (
        employer_from_cover(
            "NURSING CONTRACT BRIGHAM & WOMEN'S HOSPITAL AND MASSACHUSETTS NURSES ASSOCIATION"
        )
        == "Brigham & Women's Hospital"
    )
    assert employer_from_cover("Agreement between the Union and the Members, 2024") is None
