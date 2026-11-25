"""Bảng tin AppliTrack GIẢ LẬP (httpx.MockTransport), không mạng (D-137)."""

from __future__ import annotations

import datetime as dt

import httpx

from pay_pipeline import jobs

SITE = "https://district.example.invalid"
BOARD = "https://www.applitrack.com/testisd/onlineapp"
HTML = {"content-type": "text/html"}


def field(label: str, value: str) -> str:
    return (
        f'<li><span class="label" >{label}:</span><br/>&nbsp;&nbsp;'
        f'<span class="normal">{value}</span><br/><br/></li>'
    )


def posting(
    job_id: str, title: str, ptype: str, posted: str, extra: str = "", desc: str = ""
) -> str:
    return (
        f"<ul class='postingsList' id='p{job_id}_'><table class='title'><tr>"
        f"<td id='wrapword' style='width: 950px;'>{title}</td></tr></table>"
        f"<li><span class='label'>Position Type:</span><br/>&nbsp;&nbsp;"
        f"<span class='normal'>{ptype}</span><br/><br/></li>"
        f"{field('Date Posted', posted)}{field('Location', 'Lincoln Elementary')}{extra}"
        f"<span id='DescriptionText{job_id}_' style='display:none;'><span class=\"normal\">"
        f"<p>{desc}</p><p>Contact: Jane Doe, jane@example.invalid</p></span></span>"
        "Email To A Friend</ul>"
    )


def feed() -> str:
    body = "".join(
        [
            posting(
                "101",
                "3rd Grade Teacher",
                "Elementary Teaching/Grade 3",
                "11/20/2026",
                desc="Salary: $52,000 - $88,500 per year based on the 2026-27 schedule.",
            ),
            posting(
                "102",
                "Head Football Coach",
                "Athletics/Coaching",
                "11/18/2026",
                desc="Stipend per the extra duty schedule.",
            ),
            posting(
                "103",
                "School Nurse (RN)",
                "Student Services/Nurse",
                "11/10/2026",
                extra=field("Closing Date", "12/31/2099"),
                desc="Pay rate: $38.50 per hour.",
            ),
            posting("104", "Substitute Teacher", "Substitute Teaching", "11/01/2026"),
            posting("105", "Instructional Coach", "Teaching", "11/01/2026"),
            posting("106", "Bus Driver", "Transportation", "11/01/2026"),
            posting(
                "107",
                "Math Teacher",
                "Secondary Teaching",
                "10/01/2026",
                extra=field("Closing Date", "1/1/2020"),
            ),
        ]
    )
    # Output.asp viết HTML bằng nhiều lệnh document.write('...') với dấu ' được thoát.
    escaped = body.replace("'", "\\'")
    half = len(escaped) // 2
    while escaped[half - 1] == "\\":
        half += 1
    return f"var x = 1;\ndocument.write('{escaped[:half]}');\ndocument.write('{escaped[half:]}');\n"


def test_parse_feed_and_classify() -> None:
    raw = jobs.parse_feed(feed())
    assert [p.job_id for p in raw] == ["101", "102", "103", "104", "105", "106", "107"]
    first = raw[0]
    assert first.title == "3rd Grade Teacher"
    assert first.posted == "2026-11-20"
    assert first.location == "Lincoln Elementary"
    assert raw[2].closes == "2099-12-31"
    assert [jobs.occupation(p) for p in raw] == [
        "teacher",
        "coach",
        "nurse",
        None,
        None,
        None,
        "teacher",
    ]

    def occ(title: str, ptype: str = "Athletics") -> str | None:
        return jobs.occupation(jobs.RawPosting("1", title, ptype, None, "", None, "", ""))

    assert occ("Assistant Coach General Posting") == "coach"
    assert occ("Misc - Head Coach - Girls Volleyball", "Misc") == "coach"
    assert occ("Coach - Activities- Poms Assistant", "Coaching") == "coach"
    for title in (
        "ECE Implementation Coach - Western Middle",
        "Virtual Coach 2026-2027",
        "High Impact Tutoring Coach (Temporary)",
        "Temporary SPED Job Coach",
    ):
        assert occ(title, "Teaching") is None, title
    assert occ("Swim Instructor", "Aquatics") is None
    assert occ("School Nurse", "Health Services") == "nurse"
    assert occ("JROTC Instructor", "Secondary Teaching") == "teacher"
    assert occ("Clinic Assistant Middle School", "Health Services/Nurse") is None
    assert jobs.salary(first.description) == (5_200_000, 8_850_000, "year")
    assert jobs.salary(raw[2].description) == (3_850, None, "hour")
    assert jobs.salary("Stipend: $3,200") == (None, None, None)
    assert jobs.salary("Salary: $150 per day") == (None, None, None)


def test_boards_in_finds_links_iframes_and_scripts() -> None:
    page = (
        '<a href="https://www.applitrack.com/TestISD/onlineapp/default.aspx">Jobs</a>'
        '<iframe src="https://phl.applitrack.com/other/onlineapp/jobpostings/view.asp"></iframe>'
        '<script>var u="https:\\/\\/www.applitrack.com\\/devtt\\/onlineapp";</script>'
    )
    assert jobs.boards_in(page) == [BOARD, "https://phl.applitrack.com/other/onlineapp"]


def _transport(seen: list[str]) -> httpx.MockTransport:
    routes = {
        f"{SITE}/robots.txt": httpx.Response(200, text="User-agent: *\nDisallow: /private/\n"),
        f"{SITE}/": httpx.Response(200, headers=HTML, html=(
            f'<a href="{SITE}/about">About</a><a href="{SITE}/departments/human-resources">HR</a>'
            f'<a href="{SITE}/private/jobs">Jobs</a>')),
        f"{SITE}/departments/human-resources": httpx.Response(200, headers=HTML, html=(
            f'<a href="{SITE}/employment">Employment Opportunities</a>')),
        f"{SITE}/employment": httpx.Response(200, headers=HTML, html=(
            '<a href="https://www.applitrack.com/testisd/onlineapp/">Apply online</a>')),
        "https://www.applitrack.com/robots.txt": httpx.Response(
            200, text="User-agent: *\nDisallow: /*/onlineapp/admin\n"),
        f"{BOARD}/jobpostings/Output.asp?all=1": httpx.Response(200, text=feed()),
    }  # fmt: skip

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return routes.get(str(request.url), httpx.Response(404))

    return httpx.MockTransport(handler)


def test_discover_follows_employment_pages_and_respects_robots() -> None:
    seen: list[str] = []
    found = jobs.discover(
        [{"id": 7, "website": SITE}, {"id": 8, "website": None}], "test-agent/1.0",
        transport=_transport(seen), sleep=lambda _s: None,
    )  # fmt: skip
    assert [(d.district_id, d.status, d.board) for d in found] == [
        (7, "found", BOARD),
        (8, "no_website", None),
    ]
    assert found[0].found_on == f"{SITE}/employment"
    assert f"{SITE}/private/jobs" not in seen
    sql = "\n".join(jobs.boards_sql(found, "2026-11-24T10:00:00Z"))
    assert "district_job_boards" in sql and BOARD in sql
    assert "(8, NULL, NULL, NULL," in sql  # không có website: ghi, 30 ngày sau mới dò lại


def test_fetch_boards_keeps_only_teacher_coach_nurse_without_descriptions() -> None:
    seen: list[str] = []
    rows = [
        {"district_id": 7, "board": BOARD, "name": "Test ISD", "state": "TX", "city": "Testville"},
        {"district_id": 8, "board": "https://www.applitrack.com/shared/onlineapp", "name": "A",
         "state": "TX", "city": None},
        {"district_id": 9, "board": "https://www.applitrack.com/shared/onlineapp", "name": "B",
         "state": "TX", "city": None},
    ]  # fmt: skip
    sql, results = jobs.fetch_boards(
        rows, "test-agent/1.0", dt.date(2026, 11, 24), "2026-11-24T10:00:00Z",
        transport=_transport(seen), sleep=lambda _s: None,
    )  # fmt: skip
    assert {r.board: (r.status, r.postings, r.kept) for r in results} == {
        BOARD: ("ok", 7, 3),
        "https://www.applitrack.com/shared/onlineapp": ("shared", 0, 0),
    }
    text = "\n".join(sql)
    assert "'testisd:101', 'teacher', '3rd Grade Teacher', 'Test ISD', 'TX'" in text
    assert "'Lincoln Elementary, Testville, TX', 5200000, 8850000, 'year'" in text
    assert "'testisd:103', 'nurse'" in text and "3850, NULL, 'hour'" in text
    assert "AppliTrackJobId=101&AppliTrackLayoutMode=detail" in text
    assert "testisd:104" not in text and "testisd:107" not in text
    assert "Jane Doe" not in text and "jane@" not in text
    assert "AND district_id = 7 AND fetched_at < '2026-11-24T10:00:00Z'" in text
    assert not any("shared" in u for u in seen)
    md = jobs.report(results)
    assert "## teacher: 2 tin" in md and "- 1 × 3rd Grade Teacher" in md
    assert "- 1 × Substitute Teacher" in md  # bị loại nhưng có chữ teach: để soát
    assert "Bus Driver" not in md
