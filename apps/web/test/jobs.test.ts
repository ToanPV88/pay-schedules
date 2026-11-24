import { env } from "cloudflare:workers";
import { countJobPostings, listJobPostings } from "@pay-schedules/db";
import { beforeEach, describe, expect, it } from "vitest";
import { canonicalSearch } from "../src/guard";
import { parseUsajobs, refreshUsajobs, type UsajobsResponse, usajobsUrl } from "../src/jobs";
import { payText } from "../src/views/jobs";
import { db, page, request, reset, seed } from "./helpers";

const ON = { JOBS_ENABLED: "true" };
const KEYS = { ...env, USAJOBS_API_KEY: "test-key", USAJOBS_EMAIL: "owner@example.invalid" };

function item(id: string, title: string, extra: Record<string, unknown> = {}) {
  return {
    MatchedObjectId: id,
    MatchedObjectDescriptor: {
      PositionID: `ANN-${id}`,
      PositionTitle: title,
      PositionURI: `https://www.usajobs.gov:443/job/${id}`,
      OrganizationName: "Test Agency",
      DepartmentName: "Department of Tests",
      PositionLocationDisplay: "Testville, Test State",
      PositionLocation: [{ CountryCode: "United States", CountrySubDivisionCode: "Test State" }],
      PositionRemuneration: [
        { MinimumRange: "61111.0", MaximumRange: "79443.5", RateIntervalCode: "PA" },
      ],
      PublicationStartDate: "2026-11-20T00:00:00.0000",
      ApplicationCloseDate: "2099-12-04T23:59:59.9970",
      ...extra,
    },
  };
}

function body(items: unknown[], pages = 1): UsajobsResponse {
  return {
    SearchResult: { SearchResultItems: items as never, UserArea: { NumberOfPages: pages } },
  };
}

describe("USAJOBS (D-135)", () => {
  beforeEach(async () => {
    await reset();
    await seed();
  });

  it("đọc tin: chỉ bang của site, link usajobs.gov, lương theo năm/giờ", () => {
    const code = (s: string) => (s === "Test State" || s === "ZZ" ? "ZZ" : null);
    const out = parseUsajobs(
      body([
        item("1", "Teacher (Elementary)"),
        item("2", "Overseas Teacher", { PositionLocation: [{ CountryCode: "Germany" }] }),
        item("3", "Bad link", { PositionURI: "http://evil.example/x" }),
        item("4", "Nurse (hourly)", {
          PositionRemuneration: [
            { MinimumRange: "40.5", MaximumRange: "52", RateIntervalCode: "PH" },
          ],
        }),
        item("5", "Volunteer", {
          PositionRemuneration: [{ MinimumRange: "0", RateIntervalCode: "WC" }],
        }),
      ]),
      "teacher",
      code,
    );
    expect(out.map((p) => p.sourceId)).toEqual(["1", "4", "5"]);
    expect(out[0]).toMatchObject({
      state: "ZZ",
      url: "https://www.usajobs.gov/job/1",
      payMinCents: 6_111_100,
      payMaxCents: 7_944_350,
      payPeriod: "year",
      postedOn: "2026-11-20",
      closesOn: "2099-12-04",
    });
    const [year, hour, unpaid] = out;
    if (!year || !hour || !unpaid) {
      throw new Error("thiếu tin");
    }
    expect(payText(year)).toBe("$61,111–$79,444 a year");
    expect(payText(hour)).toBe("$40.50–$52 an hour");
    expect(payText(unpaid)).toBe("Not listed");
    expect(usajobsUrl("https://usajobs.gov.evil.example/x")).toBeNull();
  });

  it("không có key thì không gọi gì", async () => {
    let calls = 0;
    const fake = (async () => {
      calls++;
      return new Response("{}");
    }) as typeof fetch;
    expect(await refreshUsajobs(env, new Date(), fake)).toBeNull();
    expect(calls).toBe(0);
  });

  it("lấy cả ba nghề có phân trang, gửi đủ header; xóa tin không còn thấy", async () => {
    const seen: { url: string; headers: Headers }[] = [];
    let round = 1;
    const fake = (async (url: string, init?: RequestInit) => {
      const u = new URL(url);
      seen.push({ url, headers: new Headers(init?.headers) });
      const cat = u.searchParams.get("JobCategoryCode");
      const p = Number(u.searchParams.get("Page"));
      if (cat === "1701;1710") {
        return Response.json(
          p === 1
            ? body([item(`t${round}`, "Teacher")], 2)
            : body([item("t-keep", "Teacher 2")], 2),
        );
      }
      return Response.json(cat === "0610" ? body([item("n1", "Nurse")]) : body([]));
    }) as typeof fetch;
    const first = await refreshUsajobs(KEYS, new Date("2026-11-24T09:41:00Z"), fake);
    expect(first).toEqual({ saved: 3, deleted: 0, complete: true });
    expect(seen.length).toBe(4);
    expect(seen[0]?.headers.get("Authorization-Key")).toBe("test-key");
    expect(seen[0]?.headers.get("User-Agent")).toBe("owner@example.invalid");
    expect(new URL(seen[0]?.url ?? "").searchParams.get("ResultsPerPage")).toBe("500");
    round = 2;
    const second = await refreshUsajobs(KEYS, new Date("2026-11-25T09:41:00Z"), fake);
    expect(second).toEqual({ saved: 3, deleted: 1, complete: true });
    const ids = (await listJobPostings(db, { limit: 10, offset: 0 })).map((p) => p.sourceId).sort();
    expect(ids).toEqual(["n1", "t-keep", "t2"]);
  });

  it("lỗi giữa chừng: giữ tin cũ, không xóa", async () => {
    const ok = (async () => Response.json(body([item("x1", "Teacher")]))) as typeof fetch;
    await refreshUsajobs(KEYS, new Date("2026-11-24T09:41:00Z"), ok);
    const broken = (async () => new Response("down", { status: 503 })) as typeof fetch;
    const r = await refreshUsajobs(KEYS, new Date("2026-11-25T09:41:00Z"), broken);
    expect(r?.complete).toBe(false);
    expect(await countJobPostings(db, {})).toBe(1);
  });

  it("trang Jobs: tắt thì 404; link menu bật riêng; lọc nghề, bang, noindex", async () => {
    expect((await request("/jobs")).status).toBe(404);
    expect(await page("/")).not.toContain('href="/jobs"');
    const fake = (async (url: string) => {
      const cat = new URL(url).searchParams.get("JobCategoryCode");
      return Response.json(
        cat === "0610" ? body([item("n1", "Staff Nurse")]) : body([item("t1", "Math Teacher")]),
      );
    }) as typeof fetch;
    await refreshUsajobs(KEYS, new Date("2026-11-24T09:41:00Z"), fake);
    const all = await page("/jobs", ON);
    expect(all).not.toContain('<a href="/jobs">Jobs</a>');
    expect(await page("/", { ...ON, JOBS_IN_MENU: "true" })).toContain('<a href="/jobs">Jobs</a>');
    expect(all).toContain("Math Teacher");
    expect(all).toContain("Staff Nurse");
    expect(all).toContain('content="noindex');
    expect(all).toContain("not affiliated with USAJOBS");
    expect(all).toContain('rel="nofollow noopener"');
    const nurses = await page("/jobs/nurse?state=zz", ON);
    expect(nurses).toContain("Staff Nurse");
    expect(nurses).not.toContain("Math Teacher");
    expect(nurses).toContain("Nurse jobs in Test State");
    expect((await request("/jobs/plumber", {}, ON)).status).toBe(404);
    const bad = await request("/jobs?state=QQ", { redirect: "manual" }, ON);
    expect(bad.status).toBe(302);
    expect(bad.headers.get("Location")).toBe("/jobs");
    expect(canonicalSearch(new URL("https://x.invalid/jobs/nurse?state=ZZ&p=2"))).toBeNull();
  });

  it("/internal/jobs-refresh: cần token; thiếu key USAJOBS thì 501", async () => {
    const post = (auth: string, extra = {}) =>
      request(
        "/internal/jobs-refresh",
        { method: "POST", headers: { Authorization: auth } },
        {
          PURGE_TOKEN: "t0ken",
          ...extra,
        },
      );
    expect((await post("Bearer wrong")).status).toBe(401);
    expect((await post("Bearer t0ken")).status).toBe(501);
  });

  it("tin của học khu (applitrack): tên học khu và link sang bảng lương khi đã có bảng", async () => {
    const idOf = async (slug: string) =>
      (
        await db
          .prepare("SELECT id FROM districts WHERE slug = ?")
          .bind(slug)
          .first<{ id: number }>()
      )?.id;
    const insert = db.prepare(
      `INSERT INTO job_postings (source, source_id, occupation, title, employer, state, location,
         posted_on, url, fetched_at, district_id)
       VALUES ('applitrack', ?, 'teacher', ?, 'RAW NAME', 'ZZ', 'Lincoln Elementary', '2026-11-20',
               'https://www.applitrack.com/x/onlineapp/default.aspx?AppliTrackJobId=1', '2026-11-24T00:00:00Z', ?)`,
    );
    await insert.bind("x:1", "Grade 3 Teacher", await idOf("test-valley-unified")).run();
    await insert.bind("x:2", "Art Teacher", await idOf("test-ridge")).run();
    const html = await page("/jobs/teacher", ON);
    expect(html).toContain("Grade 3 Teacher");
    expect(html).toContain(
      'href="/test-state/test-valley-unified">See the Test Valley Unified School District teacher salary schedule',
    );
    expect(html).toContain("Art Teacher");
    expect(html).not.toContain("See the Test Ridge");
    expect(html).not.toContain("RAW NAME");
  });
});
