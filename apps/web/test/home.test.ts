import { beforeEach, describe, expect, it } from "vitest";
import { districtAliases } from "../src/aliases";
import { resetMenuCache } from "../src/index";
import { districtDocumentTitle } from "../src/views/district";
import { placeLine } from "../src/views/parts";
import { db, page, request, reset, seed } from "./helpers";

beforeEach(async () => {
  await reset();
  resetMenuCache();
});

describe("trang chủ và trang bang", () => {
  it("trang chủ có bảng mẫu các học khu lớn nhất có lương khởi điểm, theo số học sinh", async () => {
    const { a, b } = await seed();
    await db
      .prepare("UPDATE districts SET enrollment = CASE id WHEN ? THEN 5000 WHEN ? THEN 9000 END")
      .bind(a.districtId, b.districtId)
      .run();
    let html = await page("/");
    expect(html).toContain('<h2 id="largest-heading">The largest districts at a glance</h2>');
    // Cañon Test đông hơn nhưng không có lương khởi điểm BA nên không vào bảng mẫu.
    expect(html).toContain("The 1 largest school districts by enrollment");
    let start = html.indexOf('id="largest-heading"');
    let section = html.slice(start, html.indexOf("</section>", start));
    expect(section).toContain('href="/test-state/test-valley-unified"');
    expect(section).not.toContain('href="/test-state/canon-test"');
    expect(section).toContain('<span class="muted">ZZ</span>');
    // Có lương khởi điểm thì vào, xếp theo số học sinh.
    await db
      .prepare("UPDATE district_summary SET start_ba_cents = 4900000 WHERE district_id = ?")
      .bind(b.districtId)
      .run();
    html = await page("/");
    start = html.indexOf('id="largest-heading"');
    section = html.slice(start, html.indexOf("</section>", start));
    const canon = section.indexOf('href="/test-state/canon-test"');
    const valley = section.indexOf('href="/test-state/test-valley-unified"');
    expect(canon).toBeGreaterThan(-1);
    expect(valley).toBeGreaterThan(canon);
  });

  it("học khu không có số học sinh thì không vào bảng mẫu", async () => {
    await seed();
    expect(await page("/")).not.toContain("largest-heading");
  });

  it("trang bang có thanh độ phủ, mô tả giàu số liệu, FAQ và JSON-LD (D-198)", async () => {
    await seed();
    const html = await page("/test-state");
    // 2 trong 3 học khu có bảng published (học khu thứ ba chỉ có bảng draft).
    expect(html).toContain('aria-label="67% of districts have a published schedule"');
    expect(html).toContain('<span style="width: 67%"></span>');
    expect(html).toContain("Compare 2 Test State public school teacher salary schedules");
    expect(html).toContain('id="state-faq-heading"');
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('"@type":"BreadcrumbList"');
  });

  it("menu States chỉ có bang đã có bảng lương, xếp theo số học sinh", async () => {
    await seed();
    const html = await page("/about");
    const menu = html.slice(
      html.indexOf('<details class="states-menu">'),
      html.indexOf("</details>"),
    );
    expect(menu).toContain('<li><a href="/test-state">Test State</a></li>');
    expect(menu).not.toContain("California");
    expect(menu).toContain('<a href="/#states-heading">All states</a>');
  });

  it("chưa có bang nào có dữ liệu thì menu dùng danh sách sẵn", async () => {
    const html = await page("/about");
    expect(html).toContain('<li><a href="/california">California</a></li>');
  });

  it("trang bang chỉ liệt kê học khu đã có bảng và ghi chú tìm kiếm cho phần còn lại (D-189)", async () => {
    await seed();
    const html = await page("/test-state");
    expect(html).toContain('href="/test-state/test-valley-unified"');
    expect(html).toContain('href="/test-state/canon-test"');
    expect(html).not.toContain('href="/test-state/test-ridge"');
    expect(html).not.toContain("No schedule yet");
    expect(html).toContain(
      '1 other district in Test State does not have a published schedule here yet — <a href="/search">search for any district</a>',
    );
  });

  it("link sắp xếp của bảng học khu trỏ tới bảng, không về đầu trang", async () => {
    await seed();
    const html = await page("/test-state");
    expect(html).toContain('href="/test-state?sort=start&amp;dir=desc#districts-heading"');
    expect(html).toContain('<h2 id="districts-heading">');
  });

  it("trang chủ giới thiệu mục Guides và Insights; menu chính không còn link /search rỗng (D-190)", async () => {
    await seed();
    const html = await page("/", { INSIGHTS_ENABLED: "true" });
    expect(html).toContain('<h2 id="guides-heading">Teacher pay guides &amp; analysis</h2>');
    expect(html).toContain('href="/guides/how-to-read-a-teacher-salary-schedule"');
    expect(html).toContain('href="/guides"');
    expect(html).toContain('href="/insights"');
    const nav = html.slice(html.indexOf('<nav class="site-nav"'), html.indexOf("</nav>"));
    expect(nav).not.toContain('href="/search"');
    expect(nav).toContain('href="/guides"');
  });

  it("trang /about và /methodology có số liệu D1 trực tiếp, JSON-LD E-E-A-T; /compare và /calculator có hướng dẫn đọc (D-191)", async () => {
    await seed();
    const about = await page("/about", { CONTACT_EMAIL: "contact@example.invalid" });
    expect(about).toContain('id="coverage-snapshot-heading"');
    expect(about).toContain("Published school districts");
    expect(about).toContain("Latest schedule update");
    expect(about).toContain('"@type":"AboutPage"');
    expect(about).toContain("contact@example.invalid");

    const methodology = await page("/methodology");
    expect(methodology).toContain("Live database snapshot");
    expect(methodology).toContain("$15,000 to $250,000");

    const compare = await page("/compare");
    expect(compare).toContain('id="compare-guide-heading"');
    expect(compare).toContain('"@type":"WebApplication"');
    const calc = await page("/calculator");
    expect(calc).toContain('id="calc-guide-heading"');
    expect(calc).toContain('"@type":"WebApplication"');
  });

  it("trang chủ có JSON-LD Organization + WebSite; /llms.txt, /.well-known/security.txt và mô tả pay scale hoạt động (D-193)", async () => {
    await seed();
    const home = await page("/", {
      INSIGHTS_ENABLED: "true",
      CONTACT_EMAIL: "contact@example.invalid",
    });
    expect(home).toContain('"@type":"Organization"');
    expect(home).toContain('"@type":"WebSite"');
    expect(home).toContain('"@type":"SearchAction"');
    expect(home).toContain("contact@example.invalid");

    const llmsRes = await request("/llms.txt", {}, { INSIGHTS_ENABLED: "true" });
    expect(llmsRes.status).toBe(200);
    expect(llmsRes.headers.get("content-type")).toContain("text/plain");
    const llms = await llmsRes.text();
    expect(llms).toContain("# Pay Schedules");
    expect(llms).toContain("https://example.invalid/insights");
    expect(llms).toContain("https://example.invalid/guides/florida-teacher-salary-guide");
    expect(llms).toContain("https://example.invalid/guides/federal-gs-locality-pay-guide");

    const secRes = await request(
      "/.well-known/security.txt",
      {},
      { CONTACT_EMAIL: "contact@example.invalid" },
    );
    expect(secRes.status).toBe(200);
    const sec = await secRes.text();
    expect(sec).toContain("Contact: mailto:contact@example.invalid");
    expect(sec).toContain("Canonical: https://example.invalid/.well-known/security.txt");
    expect(sec).toContain("Expires: ");

    const secRedir = await request("/security.txt", { redirect: "manual" });
    expect(secRedir.status).toBe(301);
    expect(secRedir.headers.get("Location")).toBe("/.well-known/security.txt");

    const district = await page("/test-state/test-valley-unified");
    expect(district).toContain("2025–26 teacher salary schedule and pay scale: $50,000–$62,000.");
    expect(district).toContain('"Test Valley Unified School District pay scale"');
    expect(district).toContain('id="lane-summary-heading"');
    expect(district).toContain("How much does a teacher with a master’s degree make in");
    expect(district).toContain('"dateModified":"');
  });

  it("tên viết tắt học khu, khử trùng địa danh và tiêu đề gọn chuẩn SERP (D-194)", () => {
    expect(placeLine("Washington", "District of Columbia", "District of Columbia")).toBe(
      "Washington, District of Columbia",
    );
    expect(
      districtAliases({
        name: "District of Columbia Public Schools",
        slug: "district-of-columbia-public-schools",
        state: { code: "DC" },
      }),
    ).toEqual({ acronym: "DCPS", expandedName: null, all: ["DCPS"] });
    expect(
      districtAliases({
        name: "Denton ISD",
        slug: "denton-isd",
        state: { code: "TX" },
      }),
    ).toEqual({
      acronym: null,
      expandedName: "Denton Independent School District",
      all: ["Denton Independent School District"],
    });
    expect(
      districtAliases({
        name: "Naperville CUSD",
        slug: "naperville-cusd",
        state: { code: "IL" },
      }),
    ).toEqual({
      acronym: null,
      expandedName: "Naperville Community Unit School District",
      all: ["Naperville Community Unit School District"],
    });
    expect(
      districtAliases({
        name: "Alpine District",
        slug: "alpine-district",
        state: { code: "UT" },
      }).acronym,
    ).toBe("ASD");
    expect(
      districtDocumentTitle(
        {
          id: 1,
          ncesId: "1100030",
          name: "District of Columbia Public Schools",
          slug: "district-of-columbia-public-schools",
          city: "Washington",
          county: "District of Columbia",
          enrollment: 50000,
          website: null,
          active: true,
          state: { code: "DC", name: "District of Columbia", slug: "district-of-columbia" },
        },
        "2026-27",
        false,
      ),
    ).toBe("DCPS (District of Columbia Public Schools) Teacher Pay Scale 2026–27");
  });
});
