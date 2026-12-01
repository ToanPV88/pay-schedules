/** Trang đa ngành (D-166): cờ tắt = 404 như cũ, cổng publish, canonical, sitemap, nội dung bảng lương. */
import { beforeEach, describe, expect, it } from "vitest";
import { insertCityFixture } from "../../../packages/db/test/employers-fixture";
import { resetMenuCache } from "../src/index";
import { db, page, request, reset, seed } from "./helpers";

const ON = { OCCUPATION_ROUTES: "true", INDEXABLE: "true" };

beforeEach(async () => {
  await reset();
  resetMenuCache();
});

const OCCUPATION_PATHS = [
  "/teachers",
  "/police",
  "/police/test-state",
  "/police/test-state/test-city",
  "/firefighters",
  "/employers/test-state/test-city",
  "/sitemap-occupations.xml",
];

describe("cờ OCCUPATION_ROUTES", () => {
  it("tắt: mọi đường dẫn đa ngành trả 404 dù đã có dữ liệu published", async () => {
    await seed();
    await insertCityFixture(db, { publish: ["police", "firefighters"] });
    for (const path of OCCUPATION_PATHS) {
      const res = await request(path);
      expect(res.status, path).toBe(404);
    }
  });

  it("tắt: robots.txt không khai sitemap đa ngành; bật thì có", async () => {
    expect(await page("/robots.txt", { INDEXABLE: "true" })).not.toContain("sitemap-occupations");
    expect(await page("/robots.txt", ON)).toContain("sitemap-occupations.xml");
  });

  it("bật nhưng chưa có dữ liệu: ngành, bang và employer đều 404 (không có trang rỗng)", async () => {
    await seed();
    await insertCityFixture(db); // bảng validated nhưng chưa ngành nào published
    for (const path of [
      "/police",
      "/police/test-state",
      "/police/test-state/test-city",
      "/firefighters",
      "/employers/test-state/test-city",
    ]) {
      expect((await request(path, {}, ON)).status, path).toBe(404);
    }
    const sitemap = await page("/sitemap-occupations.xml", ON);
    expect(sitemap).not.toContain("/police");
  });
});

describe("/teachers", () => {
  it("bật: liên kết tới trang bang hiện có, canonical riêng, index được", async () => {
    await seed();
    const res = await request("/teachers", {}, ON);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<h1>Teacher salary schedules</h1>");
    expect(html).toContain('href="/test-state"');
    expect(html).toContain('<link rel="canonical" href="https://example.invalid/teachers">');
    expect(html).toContain('content="index, follow"');
  });

  it("bật nhưng chưa có học khu nào có bảng: 404", async () => {
    expect((await request("/teachers", {}, ON)).status).toBe(404);
  });
});

describe("trang ngành và employer", () => {
  it("publish police, firefighters còn draft: police 200, firefighters 404", async () => {
    await insertCityFixture(db, { publish: ["police"] });
    expect((await request("/police", {}, ON)).status).toBe(200);
    expect((await request("/police/test-state", {}, ON)).status).toBe(200);
    expect((await request("/police/test-state/test-city", {}, ON)).status).toBe(200);
    expect((await request("/firefighters", {}, ON)).status).toBe(404);
    expect((await request("/firefighters/test-state/test-city", {}, ON)).status).toBe(404);
  });

  it("bảng lương đúng như tài liệu, kèm nguồn và căn cứ quy đổi; không lẫn chức danh ngành khác", async () => {
    await insertCityFixture(db, { publish: ["police", "firefighters"] });
    const police = await page("/police/test-state/test-city", ON);
    expect(police).toContain("Police Officer");
    expect(police).not.toContain("Firefighter");
    expect(police).toContain("$35 <small>per hour</small>");
    expect(police).toContain("$37 <small>per hour</small>");
    expect(police).toContain("≈ $72,800 per year, using Based on 2,080 hours");
    expect(police).toContain('href="https://example.invalid/test-city/pay-plan.pdf"');
    expect(police).toContain(", page 4");
    expect(police).toContain(
      '<link rel="canonical" href="https://example.invalid/police/test-state/test-city">',
    );
    const fire = await page("/firefighters/test-state/test-city", ON);
    expect(fire).toContain("$24 <small>per hour</small>");
    expect(fire).toContain("≈ $69,888 per year, using Based on 2,912 hours");
    expect(fire).not.toContain("Police Officer");
  });

  it("không quy đổi năm khi tài liệu không nêu số giờ", async () => {
    const f = await insertCityFixture(db, { publish: ["police"] });
    await db
      .prepare(
        "UPDATE pay_rates SET conversion_hours_per_year = NULL, conversion_note = NULL WHERE employer_id = ?",
      )
      .bind(f.employerId)
      .run();
    const html = await page("/police/test-state/test-city", ON);
    expect(html).toContain("$35 <small>per hour</small>");
    expect(html).not.toContain("per year, ");
  });

  it("chức danh mới chỉ được đề xuất thì không lên trang", async () => {
    await insertCityFixture(db, { publish: ["police"], confirm: ["firefighters"] });
    expect((await request("/police/test-state/test-city", {}, ON)).status).toBe(404);
  });

  it("tham số lạ bị bỏ bằng 301, dấu / cuối chuyển về URL chuẩn", async () => {
    await insertCityFixture(db, { publish: ["police"] });
    const a = await request("/police/test-state/test-city?utm_source=x", {}, ON);
    expect(a.status).toBe(301);
    expect(a.headers.get("location")).toContain("/police/test-state/test-city");
    expect(a.headers.get("location")).not.toContain("utm_source");
    const b = await request("/police/", {}, ON);
    expect(b.status).toBe(301);
  });

  it("slug bang hay employer không tồn tại: 404", async () => {
    await insertCityFixture(db, { publish: ["police"] });
    for (const path of [
      "/police/nowhere",
      "/police/test-state/nowhere",
      "/police/test-state/test-city/extra",
    ]) {
      expect((await request(path, {}, ON)).status, path).toBe(404);
    }
  });
});

describe("Employer Hub", () => {
  it("liệt kê ngành có dữ liệu, noindex, không có trong sitemap", async () => {
    await insertCityFixture(db, { publish: ["police"] });
    const res = await request("/employers/test-state/test-city", {}, ON);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('href="/police/test-state/test-city"');
    expect(html).not.toContain("/firefighters/test-state");
    expect(html).toContain("emp-city-test-city");
    expect(html).toContain('content="noindex, follow"');
    expect(await page("/sitemap-occupations.xml", ON)).not.toContain("/employers/");
  });

  it("học khu có bảng giáo viên: hub dẫn tới trang học khu cũ, URL cũ không đổi", async () => {
    await seed();
    const html = await page("/employers/test-state/test-valley-unified", ON);
    expect(html).toContain('href="/test-state/test-valley-unified"');
    expect(html).toContain("emp-sd-x");
    expect((await request("/test-state/test-valley-unified", {}, ON)).status).toBe(200);
  });
});

describe("sitemap đa ngành", () => {
  it("chỉ liệt kê trang đủ cổng publish, không trùng, mỗi URL trả 200 với canonical chính nó", async () => {
    await seed();
    await insertCityFixture(db, { publish: ["police"] });
    const xml = await page("/sitemap-occupations.xml", ON);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] as string);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs.map((l) => new URL(l).pathname).sort()).toEqual(
      ["/police", "/police/test-state", "/police/test-state/test-city", "/teachers"].sort(),
    );
    for (const loc of locs) {
      const path = new URL(loc).pathname;
      const res = await request(path, {}, ON);
      expect(res.status, path).toBe(200);
      const html = await res.text();
      expect(html).toContain(`<link rel="canonical" href="https://example.invalid${path}">`);
      expect(html).toContain('content="index, follow"');
    }
  });
});

describe("menu mới (NAV_V2)", () => {
  it("chỉ hiện nhóm có dữ liệu; menu cũ không đổi khi cờ tắt", async () => {
    await seed();
    await insertCityFixture(db, { publish: ["police"] });
    const legacy = await page("/about");
    expect(legacy).toContain("<summary>States</summary>");
    expect(legacy).not.toContain("Public Safety");
    resetMenuCache();
    const v2 = await page("/about", { NAV_V2: "true" });
    expect(v2).toContain("<summary>Education</summary>");
    expect(v2).toContain("<summary>Public Safety</summary>");
    expect(v2).toContain('href="/police"');
    expect(v2).not.toContain('href="/firefighters"');
    expect(v2).toContain("<summary>Tools</summary>");
    expect(v2).not.toContain("<summary>States</summary>");
  });

  it("không có dữ liệu ngành thì không có nhóm Public Safety", async () => {
    await seed();
    const v2 = await page("/about", { NAV_V2: "true" });
    expect(v2).not.toContain("Public Safety");
    expect(v2).toContain("<summary>Education</summary>");
  });
});
