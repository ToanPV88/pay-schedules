"""Tìm tài liệu phụ cấp HLV trên website GIẢ LẬP (httpx.MockTransport), không mạng."""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

import httpx

from pay_pipeline.discover.crawl import Link
from pay_pipeline.extra_pay.crawl import crawl, score_doc
from tests.test_pdf_pipeline import make_pdf

SITE = "https://stipend.example.invalid"
HTML = {"content-type": "text/html"}
STIPENDS = make_pdf(
    ["2026-2027 Extra Duty Stipend Schedule"]
    + [f"Head {s} Coach   ${3000 + 100 * i:,}" for i, s in
       enumerate(["Football", "Basketball", "Volleyball", "Baseball", "Softball", "Soccer"])]
)  # fmt: skip
MENU = make_pdf(["Lunch menu", "Pizza   $3.50"])


def _transport(seen: list[str]) -> httpx.MockTransport:
    routes = {
        f"{SITE}/robots.txt": httpx.Response(200, text="User-agent: *\nDisallow: /private/\n"),
        f"{SITE}/sitemap.xml": httpx.Response(404),
        f"{SITE}/": httpx.Response(200, headers=HTML, html=(
            f'<a href="{SITE}/hr">Human Resources</a><a href="{SITE}/menu.pdf">Lunch Menu</a>'
            f'<a href="{SITE}/private/stipends.pdf">Stipends</a>')),
        f"{SITE}/hr": httpx.Response(200, headers=HTML, html=(
            f'<a href="{SITE}/files/stipends.pdf">2026-27 Extra Duty Stipend Schedule</a>'
            f'<a href="{SITE}/files/old.pdf">Supplemental Pay 2026-27</a>')),
        f"{SITE}/files/stipends.pdf": httpx.Response(200, content=STIPENDS),
        f"{SITE}/files/old.pdf": httpx.Response(200, content=STIPENDS),
        f"{SITE}/menu.pdf": httpx.Response(200, content=MENU),
    }  # fmt: skip

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return routes.get(str(request.url), httpx.Response(404))

    return httpx.MockTransport(handler)


def test_score_prefers_stipend_documents() -> None:
    assert score_doc(Link("https://x/a.pdf", "2026-27 Coaching Stipends")) >= 4
    assert score_doc(Link("https://x/b.pdf", "Athletic game schedule")) < 2
    assert score_doc(Link("https://x/c.pdf", "Negotiated Agreement 2025-2028")) >= 2


def test_crawl_keeps_stipend_pdfs_and_respects_robots(tmp_path: Path) -> None:
    seen: list[str] = []
    queue = [{"nces_id": "9900001", "website": f"{SITE}/"}, {"nces_id": "9900002", "website": None}]
    known = {f"{SITE}/files/old.pdf"}
    results = crawl(queue, tmp_path, known, "test-agent", workers=1,
                    transport=_transport(seen), sleep=lambda _: None)  # fmt: skip
    by = {r.nces_id: r for r in results}
    assert by["9900001"].status == "ok" and by["9900002"].status == "no_website"
    assert [f["url"] for f in by["9900001"].files] == [f"{SITE}/files/stipends.pdf"]
    assert not any("/private/" in u for u in seen)
    assert f"{SITE}/files/old.pdf" not in seen  # already in D1
    manifest = json.loads((tmp_path / "docs" / "manifest.json").read_text())
    names = [f["name"] for f in manifest["files"]]
    assert names == [by["9900001"].files[0]["name"]]
    assert sorted(p.name for p in (tmp_path / "docs").iterdir()) == sorted(
        [*names, "manifest.json"]
    )


def test_seed_page_is_crawled_and_seeds_from_work(tmp_path: Path) -> None:
    from pay_pipeline.extra_pay.crawl import seeds_from_work

    work = tmp_path / "work.json"
    work.write_text(json.dumps([{"nces_id": "9900001", "candidates": [
        {"found_on": f"{SITE}/deep/salaries", "score": 5},
        {"found_on": f"{SITE}/sitemap.xml", "score": 5},
        {"found_on": f"{SITE}/x", "score": 1}]}]))  # fmt: skip
    seeds = seeds_from_work([work])
    assert seeds == {"9900001": [f"{SITE}/deep/salaries"]}
    seen: list[str] = []
    base = _transport(seen)

    def handler(request: httpx.Request) -> httpx.Response:
        if str(request.url) == f"{SITE}/":
            seen.append(str(request.url))
            return httpx.Response(200, headers=HTML, html="<p>Welcome</p>")
        if str(request.url) == f"{SITE}/deep/salaries":
            seen.append(str(request.url))
            link = f'<a href="{SITE}/files/stipends.pdf">Stipends</a>'
            return httpx.Response(200, headers=HTML, html=link)
        return base.handle_request(request)

    out = tmp_path / "out"
    queue = [{"nces_id": "9900001", "website": f"{SITE}/"}]
    results = crawl(queue, out, set(), "ua", workers=1, seeds=seeds,
                    transport=httpx.MockTransport(handler), sleep=lambda _: None)  # fmt: skip
    assert results[0].status == "ok"
    assert results[0].outcomes == [f"kept: {SITE}/files/stipends.pdf"]


def test_substitute_crawl_keeps_the_rates_page_and_reads_it(tmp_path: Path) -> None:
    from pay_pipeline.extra_pay.build import prepare, read_dir
    from pay_pipeline.schedules.state_import import CatalogDistrict

    pages = {
        f"{SITE}/robots.txt": httpx.Response(200, text="User-agent: *\nAllow: /\n"),
        f"{SITE}/": httpx.Response(200, headers=HTML,
                                   html=f'<a href="{SITE}/hr">Human Resources</a>'),
        f"{SITE}/hr": httpx.Response(200, headers=HTML,
                                     html=f'<a href="{SITE}/hr/subs">Substitute Teachers</a>'),
        f"{SITE}/hr/subs": httpx.Response(200, headers=HTML, html=(
            "<h2>Substitute Teacher Pay</h2><table>"
            "<tr><td>Certified Substitute</td><td>$125.00 per day</td></tr>"
            "<tr><td>Long-term substitute</td><td>$180.00 per day</td></tr></table>")),
    }  # fmt: skip
    transport = httpx.MockTransport(lambda r: pages.get(str(r.url), httpx.Response(404)))
    queue = [{"nces_id": "9900001", "website": f"{SITE}/"}]
    results = crawl(queue, tmp_path, set(), "ua", kind="substitute", workers=1,
                    transport=transport, sleep=lambda _: None)  # fmt: skip
    assert results[0].status == "ok"
    docs = tmp_path / "docs"
    readings = read_dir(docs, docs / "manifest.json", "docs-stipend-1", set(), "substitute")
    catalog = {"9900001": CatalogDistrict("9900001", "ZZ", "Test ISD", True)}
    result, _ = prepare(readings, catalog, dt.date(2026, 11, 22), "substitute")
    draft = result.prepared[0].draft
    assert draft.schedule_type == "substitute" and draft.school_year == "2026-27"
    assert [s.label_raw for s in draft.steps] == ["Certified Substitute", "Long-term substitute"]
