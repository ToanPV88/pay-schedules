"""EdJoin GIẢ LẬP (httpx.MockTransport), không mạng (D-140)."""

from __future__ import annotations

import datetime as dt
import json

import httpx

from pay_pipeline import jobs_edjoin as ej

HTML = {"content-type": "text/html"}
CA = {"state": "CA", "state_name": "California"}
CATALOG = [
    {"id": 11, "name": "Fresno Unified", "city": "Fresno", **CA},
    {"id": 12, "name": "Clovis Unified", "city": "Clovis", **CA},
]


def page(title: str, org: str, salary: dict | None = None, valid: str = "2099-01-01") -> str:
    ld = {
        "@context": "https://schema.org/", "@type": "JobPosting", "title": title,
        "description": "<p>Long text</p>",
        "hiringOrganization": {"@type": "Organization", "name": org,
                               "contactPoint": {"email": "hr.person@example.invalid"}},
        "jobLocation": [{"@type": "Place", "address": {"addressRegion": "California"}}],
        "datePosted": "2026-11-20T07:00:00Z", "validThrough": f"{valid}T07:00:00Z",
    }  # fmt: skip
    if salary:
        ld["baseSalary"] = {"@type": "MonetaryAmount", "currency": "USD", "value": salary}
    return f'<html><script type="application/ld+json">{json.dumps(ld)}</script></html>'


def transport(seen: list[str]) -> httpx.MockTransport:
    jobs = {
        "1": page("3rd Grade Teacher", "Fresno Unified School District",
                  {"minValue": 62000, "maxValue": 98000, "unitText": "YEAR"}),
        "2": page("Head Varsity Football Coach", "Clovis Unified School District"),
        "3": page("Substitute Teacher", "Fresno Unified School District"),
        "4": page("Teacher", "Horizon Prep"),
        "5": page("School Nurse", "Fresno Unified School District",
                  {"minValue": 4800, "maxValue": 6200, "unitText": "MONTH"}),
        "6": page("Math Teacher", "Fresno Unified School District", valid="2020-01-01"),
    }  # fmt: skip
    routes = {
        f"{ej.EDJOIN}/robots.txt": httpx.Response(200, text="User-agent: *\nAllow: /\n"),
        f"{ej.EDJOIN}/sitemap.xml": httpx.Response(200, text=(
            f"<sitemapindex><sitemap><loc>{ej.EDJOIN}/sitemap/jobs/1</loc></sitemap>"
            "</sitemapindex>")),
        f"{ej.EDJOIN}/sitemap/jobs/1": httpx.Response(200, text="<urlset>" + "".join(
            f"<url><loc>{ej.EDJOIN}/Home/JobPosting/{i}</loc></url>" for i in [*jobs, "7", "8"])
            + "</urlset>"),
        **{ej.posting_url(i): httpx.Response(200, headers=HTML, html=h) for i, h in jobs.items()},
    }  # fmt: skip

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return routes.get(str(request.url), httpx.Response(404))

    return httpx.MockTransport(handler)


def test_fetch_edjoin_keeps_public_district_jobs_only() -> None:
    seen: list[str] = []
    sql, stats, titles = ej.fetch_edjoin(
        {"7"}, CATALOG, "test-agent/1.0", dt.date(2026, 11, 24), "2026-11-24T10:00:00Z",
        transport=transport(seen), sleep=lambda _s: None,
    )  # fmt: skip
    text = "\n".join(sql)
    assert (stats.sitemap, stats.known, stats.fetched, stats.kept) == (8, 1, 6, 3)
    assert ej.posting_url("7") not in seen  # đã biết: không tải lại
    assert "('edjoin', '1', 'teacher', '3rd Grade Teacher', 'Fresno Unified', 'CA'" in text
    assert "6200000, 9800000, 'year'" in text
    assert "('edjoin', '2', 'coach'" in text and "district_id" in text
    assert "('edjoin', '5', 'nurse'" in text and "NULL, NULL, NULL" in text  # lương theo tháng: bỏ
    for job_id in ("3", "4", "6"):
        assert f"('edjoin', '{job_id}', '2026-11-24T10:00:00Z')" in text  # job_ignored
    assert "hr.person" not in text and "Long text" not in text
    assert "source_id IN ('7')" in text
    assert "DELETE FROM job_postings WHERE source = 'edjoin' AND fetched_at <" in text
    assert ("teacher", "3rd Grade Teacher") in titles


def test_max_new_caps_page_fetches() -> None:
    seen: list[str] = []
    _sql, stats, _t = ej.fetch_edjoin(
        set(), CATALOG, "test-agent/1.0", dt.date(2026, 11, 24), "2026-11-24T10:00:00Z",
        max_new=2, transport=transport(seen), sleep=lambda _s: None,
    )  # fmt: skip
    assert stats.fetched == 2
    assert sum("/Home/JobPosting/" in u for u in seen) == 2


def test_normalize_matches_district_names() -> None:
    assert ej.normalize("Fresno Unified School District") == ej.normalize("Fresno Unified")
    assert ej.normalize("Los Angeles Unified SD") == "los angeles unified"
