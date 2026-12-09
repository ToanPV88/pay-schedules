/** Trang điều khoản hợp đồng giáo viên (D-145) trên dữ liệu GIẢ LẬP. */
import { beforeEach, describe, expect, it } from "vitest";
import { BASE, db, page, request, reset, seed } from "./helpers";

const A = "/test-state/test-valley-unified";
const B = "/test-state/canon-test";
const SHA = "b".repeat(64);

async function insertTerms(districtId: number, fields: Record<string, unknown>): Promise<void> {
  const evidence = JSON.stringify({
    work_days: { quote: "The school year shall be 184 days.", page: 23 },
    sick_days_max: { quote: "Sick leave shall accumulate without limit.", page: 31 },
    personal_days: { quote: "Teachers shall be granted three (3) personal days.", page: 40 },
    term_end: { quote: "July 1, 2025 through June 30, 2028", page: 1 },
  });
  const cols = Object.keys(fields);
  await db
    .prepare(
      `INSERT INTO contract_terms (district_id, source_url, sha256, evidence, extractor, read_at${cols.map((c) => `, ${c}`).join("")})
       VALUES (?, 'https://dam.assets.ohio.gov/c.pdf', ?, ?, 'contract-terms@1', '2026-11-26T00:00:00Z'${cols.map(() => ", ?").join("")})`,
    )
    .bind(districtId, SHA, evidence, ...Object.values(fields))
    .run();
}

describe("trang hợp đồng", () => {
  let ids: { a: number; b: number };
  beforeEach(async () => {
    await reset();
    const { a, b } = await seed();
    ids = { a: a.districtId, b: b.districtId };
  });

  it("hiện điều khoản, câu trích, trang, nguồn; bang dưới 5 học khu bị noindex khi bật THIN_NOINDEX (D-189)", async () => {
    await insertTerms(ids.a, {
      term_start: "2025-07-01",
      term_end: "2028-06-30",
      work_days: 184,
      sick_unlimited: 1,
      personal_days: 3,
    });
    const res = await request(`${A}/contract`, {}, { INDEXABLE: "true", THIN_NOINDEX: "false" });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Teacher Contract: Work Days, Sick Leave and Personal Days");
    expect(html).toContain("184 days");
    expect(html).toContain("No limit");
    expect(html).toContain("“The school year shall be 184 days.”");
    expect(html).toContain("Page 23");
    expect(html).toContain('href="https://dam.assets.ohio.gov/c.pdf"');
    expect(html).toContain(`<link rel="canonical" href="${BASE}${A}/contract">`);
    expect(html).toContain('content="index, follow"');
    // Không có ô bộ đọc bỏ trống.
    expect(html).not.toContain("Sick leave earned per year");
    // Trang học khu có link sang; tắt THIN_NOINDEX thì sitemap phụ có trang hợp đồng.
    expect(await page(A)).toContain(`href="${A}/contract"`);
    expect(await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "false" })).toContain(
      `${A}/contract</loc>`,
    );
    // Bật THIN_NOINDEX (production): bang chỉ có 1 học khu (< 5) nên chưa có bảng so sánh bang -> noindex và bỏ khỏi sitemap.
    expect(await page(`${A}/contract`, { INDEXABLE: "true", THIN_NOINDEX: "true" })).toContain(
      'content="noindex, follow"',
    );
    expect(await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "true" })).not.toContain(
      `${A}/contract</loc>`,
    );
  });

  it("trang mỏng (một điều khoản so sánh được) thì noindex và không vào sitemap", async () => {
    await insertTerms(ids.b, { term_end: "2028-06-30", work_days: 183 });
    const html = await page(`${B}/contract`, { INDEXABLE: "true", THIN_NOINDEX: "false" });
    expect(html).toContain('content="noindex, follow"');
    expect(await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "false" })).not.toContain(
      `${B}/contract`,
    );
  });

  it("không có dòng thì 404; trang học khu không có link", async () => {
    expect((await request(`${A}/contract`)).status).toBe(404);
    expect(await page(A)).not.toContain(`${A}/contract`);
  });
});

describe("trang tổng hợp hợp đồng theo bang (D-147)", () => {
  beforeEach(async () => {
    await reset();
    const { a } = await seed();
    await insertTerms(a.districtId, { work_days: 184, sick_unlimited: 1, personal_days: 3 });
    for (const [i, [work, personal]] of [
      [185, 4],
      [183, 2],
      [182, 3],
      [186, 5],
    ].entries()) {
      const r = await db
        .prepare("INSERT INTO districts (name, slug, state) VALUES (?, ?, 'ZZ')")
        .bind(`Extra ${i}`, `extra-${i}`)
        .run();
      await insertTerms(Number(r.meta.last_row_id), {
        work_days: work,
        personal_days: personal,
        sick_days_max: 200 + i * 10,
      });
    }
  });

  it("bảng mọi học khu, trung vị, sắp xếp ở server, có trong sitemap phụ", async () => {
    const html = await page("/teacher-contracts/test-state", { INDEXABLE: "true" });
    expect(html).toContain("Test State Teacher Contracts");
    expect(html).toContain('content="index, follow"');
    expect(html).toContain("<dt>Median work year</dt><dd>184 days</dd>");
    expect(html).toContain(`href="${A}/contract"`);
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('"@type":"ItemList"');
    const sorted = await page("/teacher-contracts/test-state?sort=personal&dir=desc");
    const order = [...sorted.matchAll(/>(Extra \d|Test Valley[^<]*)</g)].map((m) => m[1]);
    expect(order[0]).toBe("Extra 3");
    expect(sorted).toContain('content="noindex');
    const hub = await page("/teacher-contracts");
    expect(hub).toContain('href="/teacher-contracts/test-state"');
    expect(hub).toContain('"@type":"BreadcrumbList"');
    expect(hub).toContain('"@type":"ItemList"');
    const sitemap = await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "true" });
    expect(sitemap).toContain("/teacher-contracts/test-state</loc>");
    expect(sitemap).toContain("/teacher-contracts</loc>");
    expect(sitemap).toContain(`${A}/contract</loc>`);
    expect(await page(`${A}/contract`, { INDEXABLE: "true", THIN_NOINDEX: "true" })).toContain(
      'content="index, follow"',
    );
  });

  it("bang ít hơn 5 học khu thì 404", async () => {
    await db
      .prepare(
        "DELETE FROM contract_terms WHERE district_id IN (SELECT id FROM districts WHERE slug LIKE 'extra-%')",
      )
      .run();
    expect((await request("/teacher-contracts/test-state")).status).toBe(404);
  });
});

describe("ghi chú luật bang (D-148)", () => {
  it("chỉ NJ, chỉ khi hợp đồng không ghi trần", async () => {
    const { stateNote } = await import("../src/views/contract");
    const base = {
      districtId: 1,
      sourceUrl: "https://x",
      sha256: SHA,
      termStart: null,
      termEnd: null,
      workDays: 185,
      sickDaysPerYear: null,
      sickDaysMax: null,
      sickUnlimited: false,
      personalDays: null,
      evidence: {},
      readAt: "2026-11-26",
    };
    expect(String(stateNote("NJ", base))).toContain("18A:30-3");
    expect(String(stateNote("NJ", { ...base, sickDaysMax: 200 }))).toBe("");
    expect(String(stateNote("OH", base))).toBe("");
  });
});

describe("dữ liệu có cấu trúc (SEO)", () => {
  it("trang hợp đồng: FAQ từ điều khoản đọc được, JSON-LD hợp lệ", async () => {
    await reset();
    const { a } = await seed();
    await insertTerms(a.districtId, { work_days: 184, sick_unlimited: 1, personal_days: 3 });
    const html = await page(`${A}/contract`);
    expect(html).toContain("How many days do teachers work at");
    expect(html).toContain("work year of 184 days (page 23 of the agreement)");
    const ld = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? "";
    const data = JSON.parse(ld);
    expect(data["@graph"].map((g: { "@type": string }) => g["@type"])).toEqual([
      "FAQPage",
      "BreadcrumbList",
    ]);
    expect(data["@graph"][1].itemListElement).toHaveLength(4);
  });
});
