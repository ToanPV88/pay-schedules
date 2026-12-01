/** Va chạm route, trang giáo viên không đổi, sitemap cũ không đổi (D-166, yêu cầu 8 và 10). */
import { OCCUPATIONS, RESERVED_TOP_LEVEL_SLUGS } from "@pay-schedules/db";
import { beforeEach, describe, expect, it } from "vitest";
import { insertCityFixture } from "../../../packages/db/test/employers-fixture";
import { app, resetMenuCache } from "../src/index";
import { db, page, request, reset, seed } from "./helpers";

beforeEach(async () => {
  await reset();
  resetMenuCache();
});

// 50 bang và D.C., slug đúng như pipeline đặt (state_slug của tên bang). Danh sách công khai, không phải dữ liệu lương.
const STATE_SLUGS = [
  "alabama",
  "alaska",
  "arizona",
  "arkansas",
  "california",
  "colorado",
  "connecticut",
  "delaware",
  "district-of-columbia",
  "florida",
  "georgia",
  "hawaii",
  "idaho",
  "illinois",
  "indiana",
  "iowa",
  "kansas",
  "kentucky",
  "louisiana",
  "maine",
  "maryland",
  "massachusetts",
  "michigan",
  "minnesota",
  "mississippi",
  "missouri",
  "montana",
  "nebraska",
  "nevada",
  "new-hampshire",
  "new-jersey",
  "new-mexico",
  "new-york",
  "north-carolina",
  "north-dakota",
  "ohio",
  "oklahoma",
  "oregon",
  "pennsylvania",
  "rhode-island",
  "south-carolina",
  "south-dakota",
  "tennessee",
  "texas",
  "utah",
  "vermont",
  "virginia",
  "washington",
  "west-virginia",
  "wisconsin",
  "wyoming",
];

describe("va chạm route", () => {
  it("không slug bang nào trùng đường dẫn dành riêng (có 51 bang)", () => {
    expect(STATE_SLUGS).toHaveLength(51);
    const clash = STATE_SLUGS.filter((s) => RESERVED_TOP_LEVEL_SLUGS.includes(s));
    expect(clash).toEqual([]);
  });

  it("mọi route tĩnh ở gốc đều nằm trong danh sách dành riêng", () => {
    const first = new Set<string>();
    for (const r of app.routes) {
      const seg = r.path.split("/")[1] ?? "";
      if (seg && !seg.startsWith(":") && seg !== "*") {
        first.add(seg);
      }
    }
    const missing = [...first].filter((s) => !RESERVED_TOP_LEVEL_SLUGS.includes(s));
    expect(missing).toEqual([]);
  });

  it("route ngành đăng ký trước route /:state", () => {
    const paths = app.routes.map((r) => `${r.method} ${r.path}`);
    const stateIdx = paths.indexOf("GET /:state");
    expect(stateIdx).toBeGreaterThan(-1);
    for (const o of OCCUPATIONS.filter((x) => x.generic)) {
      for (const p of [`/${o.slug}`, `/${o.slug}/:state`, `/${o.slug}/:state/:employer`]) {
        const idx = paths.indexOf(`GET ${p}`);
        expect(idx, p).toBeGreaterThan(-1);
        expect(idx, p).toBeLessThan(stateIdx);
      }
    }
    expect(paths.indexOf("GET /teachers")).toBeLessThan(stateIdx);
    expect(paths.indexOf("GET /employers/:state/:employer")).toBeLessThan(stateIdx);
  });

  it("học khu tên giống ngành vẫn ra đúng trang (không bị route ngành nuốt)", async () => {
    await seed();
    await db.prepare("UPDATE districts SET slug = 'police' WHERE slug = 'canon-test'").run();
    const on = { OCCUPATION_ROUTES: "true" };
    expect((await request("/test-state/police", {}, on)).status).toBe(200);
  });
});

/** Bỏ khối menu: menu mới là thay đổi có chủ ý duy nhất của HTML trang giáo viên khi bật NAV_V2. */
function withoutNav(html: string): string {
  return html.replace(/<nav class="site-nav"[\s\S]*?<\/nav>/, "");
}

const TEACHER_URLS = [
  "/",
  "/test-state",
  "/test-state/test-valley-unified",
  "/test-state/test-valley-unified/2025-26",
  "/test-state/canon-test",
  "/rankings",
  "/compare",
  "/nurse-pay",
  "/federal-pay",
  "/coaching-stipends",
  "/about",
];

describe("trang giáo viên không đổi khi bật nền tảng đa ngành (yêu cầu 8)", () => {
  it("cờ OCCUPATION_ROUTES: HTML, status, canonical, metadata giống hệt khi tắt và bật", async () => {
    await seed();
    await insertCityFixture(db, { publish: ["police"] });
    for (const path of TEACHER_URLS) {
      const off = await request(path, {}, { INDEXABLE: "true" });
      resetMenuCache();
      const on = await request(path, {}, { INDEXABLE: "true", OCCUPATION_ROUTES: "true" });
      expect(on.status, path).toBe(off.status);
      expect(await on.text(), path).toBe(await off.text());
      expect(on.headers.get("cache-control"), path).toBe(off.headers.get("cache-control"));
    }
  });

  it("cờ NAV_V2: chỉ khối menu khác; title, canonical, description, robots giữ nguyên", async () => {
    await seed();
    for (const path of TEACHER_URLS) {
      const off = await page(path, { INDEXABLE: "true" });
      resetMenuCache();
      const on = await page(path, { INDEXABLE: "true", NAV_V2: "true" });
      expect(withoutNav(on), path).toBe(withoutNav(off));
      for (const pattern of [
        /<title>[^<]*<\/title>/,
        /<link rel="canonical"[^>]*>/,
        /<meta name="description"[^>]*>/,
        /<meta name="robots"[^>]*>/,
      ]) {
        expect(on.match(pattern)?.[0], `${path} ${pattern}`).toBe(off.match(pattern)?.[0]);
      }
    }
  });

  it("menu mới vẫn chứa mọi liên kết của menu cũ (khi các trang đó có dữ liệu)", async () => {
    await seed();
    // Menu mới chỉ hiện mục có dữ liệu: dựng một dòng lương y tá và liên bang giả lập để các mục này có mặt.
    await db
      .prepare(
        `INSERT INTO pay_tables (family, code, slug, name, state, year, title, source_url, source_sha256, fetched_at)
         VALUES ('gs', 'GS', 'base', 'Test GS base', NULL, 2026, 'Test GS', 'https://example.invalid/gs', ?, '2026-12-01T00:00:00Z')`,
      )
      .bind("c".repeat(64))
      .run();
    await db
      .prepare(
        `INSERT INTO nurse_employers (state, slug, name, union_code, union_name, unit_url)
         VALUES ('ZZ', 'test-hospital', 'Test Hospital', 'tu', 'Test Union', 'https://example.invalid/u')`,
      )
      .run();
    await db
      .prepare(
        `INSERT INTO nurse_tables (employer_id, position, title, source_url, source_sha256, fetched_at)
         SELECT id, 1, 'Test', 'https://example.invalid/n', ?, '2026-12-01T00:00:00Z' FROM nurse_employers`,
      )
      .bind("d".repeat(64))
      .run();
    const links = (html: string) =>
      new Set(
        [...html.matchAll(/<nav class="site-nav"[\s\S]*?<\/nav>/g)].flatMap((m) =>
          [...m[0].matchAll(/href="([^"]+)"/g)].map((x) => x[1] as string),
        ),
      );
    const legacy = links(await page("/about", { JOBS_IN_MENU: "true" }));
    resetMenuCache();
    const v2 = links(await page("/about", { JOBS_IN_MENU: "true", NAV_V2: "true" }));
    const missing = [...legacy].filter((l) => !v2.has(l));
    expect(missing).toEqual([]);
  });

  it("sitemap.xml, sitemap-pages.xml, sitemap-extra-pay.xml không đổi khi bật cờ", async () => {
    await seed();
    await insertCityFixture(db, { publish: ["police", "firefighters"] });
    for (const path of ["/sitemap.xml", "/sitemap-pages.xml", "/sitemap-extra-pay.xml"]) {
      const off = await page(path, { INDEXABLE: "true" });
      const on = await page(path, { INDEXABLE: "true", OCCUPATION_ROUTES: "true", NAV_V2: "true" });
      expect(on, path).toBe(off);
      expect(on, path).not.toMatch(/police|firefighters|employers/);
    }
  });
});
