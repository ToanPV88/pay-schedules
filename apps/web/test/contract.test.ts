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

  it("hiện điều khoản, câu trích, trang, nguồn; index khi đủ dày", async () => {
    await insertTerms(ids.a, {
      term_start: "2025-07-01",
      term_end: "2028-06-30",
      work_days: 184,
      sick_unlimited: 1,
      personal_days: 3,
    });
    const res = await request(`${A}/contract`, {}, { INDEXABLE: "true" });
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
    // Trang học khu có link sang; sitemap phụ có trang hợp đồng.
    expect(await page(A)).toContain(`href="${A}/contract"`);
    expect(await page("/sitemap-extra-pay.xml")).toContain(`${A}/contract</loc>`);
  });

  it("trang mỏng (một điều khoản so sánh được) thì noindex và không vào sitemap", async () => {
    await insertTerms(ids.b, { term_end: "2028-06-30", work_days: 183 });
    const html = await page(`${B}/contract`, { INDEXABLE: "true" });
    expect(html).toContain('content="noindex, follow"');
    expect(await page("/sitemap-extra-pay.xml")).not.toContain(`${B}/contract`);
  });

  it("không có dòng thì 404; trang học khu không có link", async () => {
    expect((await request(`${A}/contract`)).status).toBe(404);
    expect(await page(A)).not.toContain(`${A}/contract`);
  });
});
