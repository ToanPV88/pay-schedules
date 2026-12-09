/** Trang phụ cấp HLV (PLAN Công đoạn 11) trên dữ liệu GIẢ LẬP; trang cũ không đổi. */
import { beforeEach, describe, expect, it } from "vitest";
import { BASE, db, page, request, reset, seed, tableRows } from "./helpers";

async function insertStipends(districtId: number, documentId: number): Promise<number> {
  const res = await db
    .prepare(
      `INSERT INTO schedules (district_id, school_year, schedule_type, title, pay_basis,
                              source_document_id, source_page, status, published_at)
       VALUES (?, '2025-26', 'extra_duty', 'Athletic Stipends', 'annual', ?, 9, 'published',
               '2026-11-20T00:00:00Z')`,
    )
    .bind(districtId, documentId)
    .run();
  const id = Number(res.meta.last_row_id);
  const rows: [string, number | null][] = [
    ["Head Football Coach", 650_000],
    ["Assistant Football Coach", 350_000],
    ["Head Volleyball Coach", 420_000],
    ["Band Director", null],
  ];
  for (const [i, [label, cents]] of rows.entries()) {
    const step = await db
      .prepare("INSERT INTO steps (schedule_id, position, label_raw) VALUES (?, ?, ?)")
      .bind(id, i + 1, label)
      .run();
    await db
      .prepare(
        "INSERT INTO cells (schedule_id, step_id, lane_id, amount_cents, note) VALUES (?, ?, NULL, ?, ?)",
      )
      .bind(id, Number(step.meta.last_row_id), cents, cents === null ? "N/A" : null)
      .run();
  }
  return id;
}

const A = "/test-state/test-valley-unified";
const B = "/test-state/canon-test";

describe("phụ cấp HLV", () => {
  let oldSitemap = "";
  beforeEach(async () => {
    await reset();
    const { a } = await seed();
    oldSitemap = await page("/sitemap.xml");
    await insertStipends(a.districtId, a.documentId);
  });

  it("trang coaching-stipends có bảng, canonical riêng và nguồn; noindex khi bật THIN_NOINDEX (D-189)", async () => {
    const res = await request(`${A}/coaching-stipends`, {}, { INDEXABLE: "true" });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Coaching Stipends 2025");
    expect(html).toContain(`<link rel="canonical" href="${BASE}${A}/coaching-stipends">`);
    expect(html).toContain('content="noindex, follow"');
    const id = html.match(/id="(stipends-\d+)"/)?.[1] ?? "";
    const rows = tableRows(html, id);
    expect(rows[0]).toEqual(["Head Football Coach", "$6,500"]);
    expect(rows).toHaveLength(4);
    expect(html).toContain("Source document");
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('href="/coaching-stipends"');
    expect(html).toContain('href="/guides/teacher-stipends-longevity-extra-duty-pay"');
    expect(
      await page(`${A}/coaching-stipends`, { INDEXABLE: "true", THIN_NOINDEX: "false" }),
    ).toContain('content="index, follow"');
  });

  it("học khu không có bảng phụ cấp: 404", async () => {
    expect((await request(`${B}/coaching-stipends`)).status).toBe(404);
  });

  it("trang học khu thêm liên kết, bảng giáo viên giữ nguyên", async () => {
    const html = await page(A);
    expect(html).toContain(`href="${A}/coaching-stipends"`);
    expect(html).toContain("More pay at this district");
    expect(html).toContain("Certificated Salary Schedule");
    expect(html).not.toContain("Head Football Coach");
    expect(await page(B)).not.toContain("More pay at this district");
  });

  it("sitemap cũ không đổi; sitemap riêng giữ trang tổng và chỉ thêm trang học khu khi tắt THIN_NOINDEX", async () => {
    expect(await page("/sitemap.xml")).toBe(oldSitemap);
    const extraThin = await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "true" });
    expect(extraThin).toContain("/coaching-stipends</loc>");
    expect(extraThin).not.toContain(`${BASE}${A}/coaching-stipends`);
    const extraAll = await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "false" });
    expect(extraAll).toContain(`${BASE}${A}/coaching-stipends`);
    expect(extraAll).not.toContain("canon-test");
    const robots = await page("/robots.txt", { INDEXABLE: "true" });
    expect(robots).toContain("Sitemap: https://example.invalid/sitemap.xml");
    expect(robots).toContain("Sitemap: https://example.invalid/sitemap-extra-pay.xml");
  });

  it("trang xếp hạng phụ cấp: toàn quốc có, bang ít hơn 5 học khu thì 404", async () => {
    const hub = await page("/coaching-stipends");
    expect(hub).toContain("High school coaching stipends by state and sport");
    expect(hub).toContain(`href="${A}/coaching-stipends"`);
    expect(hub).toContain("$6,500");
    expect((await request("/coaching-stipends/test-state")).status).toBe(404);
    expect(await page("/sitemap-extra-pay.xml")).toContain("/coaching-stipends</loc>");
  });

  it("mọi URL trong sitemap cũ vẫn 200 với canonical như cũ", async () => {
    const locs = [...oldSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? "");
    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) {
      const res = await request(loc.replace(BASE, ""));
      expect(res.status, loc).toBe(200);
      const html = await res.text();
      expect(html, loc).toContain(`<link rel="canonical" href="${loc}">`);
    }
  });
});

describe("lương dạy thay", () => {
  beforeEach(async () => {
    await reset();
    const { a } = await seed();
    const res = await db
      .prepare(
        `INSERT INTO schedules (district_id, school_year, schedule_type, title, pay_basis,
                                source_document_id, source_page, status, published_at)
         VALUES (?, '2025-26', 'substitute', 'Substitute teacher pay (per day)', 'daily', ?, 3,
                 'published', '2026-11-22T00:00:00Z')`,
      )
      .bind(a.districtId, a.documentId)
      .run();
    const id = Number(res.meta.last_row_id);
    for (const [i, [label, cents]] of (
      [
        ["Certified substitute", 12_500],
        ["Non-degreed substitute", 10_000],
      ] as const
    ).entries()) {
      const step = await db
        .prepare("INSERT INTO steps (schedule_id, position, label_raw) VALUES (?, ?, ?)")
        .bind(id, i + 1, label)
        .run();
      await db
        .prepare(
          "INSERT INTO cells (schedule_id, step_id, lane_id, amount_cents) VALUES (?, ?, NULL, ?)",
        )
        .bind(id, Number(step.meta.last_row_id), cents)
        .run();
    }
  });

  it("trang substitute-teacher-pay, liên kết và sitemap (D-189)", async () => {
    const res = await request(`${A}/substitute-teacher-pay`, {}, { INDEXABLE: "true" });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Substitute Teacher Pay 2025");
    expect(html).toContain(`<link rel="canonical" href="${BASE}${A}/substitute-teacher-pay">`);
    expect(html).toContain('content="noindex, follow"');
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('href="/substitute-teacher-pay"');
    expect(html).toContain('href="/guides/substitute-teacher-pay-explained"');
    const id = html.match(/id="(stipends-\d+)"/)?.[1] ?? "";
    expect(tableRows(html, id)[0]).toEqual(["Certified substitute", "$125"]);
    expect(await page(A)).toContain(`href="${A}/substitute-teacher-pay"`);
    expect(await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "true" })).not.toContain(
      `${A}/substitute-teacher-pay`,
    );
    expect(await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "true" })).toContain(
      "/substitute-teacher-pay</loc>",
    );
    expect(await page("/sitemap-extra-pay.xml", { THIN_NOINDEX: "false" })).toContain(
      `${A}/substitute-teacher-pay`,
    );
    expect((await request(`${B}/substitute-teacher-pay`)).status).toBe(404);
    expect((await request(`${A}/coaching-stipends`)).status).toBe(404);
    const subHub = await page("/substitute-teacher-pay");
    expect(subHub).toContain("$125");
    expect(subHub).toContain('"@type":"ItemList"');
    expect(subHub).toContain('"@type":"BreadcrumbList"');
  });
});

describe("lương y tá", () => {
  beforeEach(async () => {
    await reset();
    await seed();
    await db
      .prepare(
        "INSERT OR IGNORE INTO states (code, name, slug) VALUES ('WA', 'Washington', 'washington')",
      )
      .run();
    const e = await db
      .prepare(
        `INSERT INTO nurse_employers (state, slug, name, union_code, union_name, unit_url)
         VALUES ('WA', 'test-general', 'Test General Hospital', 'wsna',
                 'Washington State Nurses Association', 'https://example.invalid/union/test')`,
      )
      .run();
    const t = await db
      .prepare(
        `INSERT INTO nurse_tables (employer_id, position, title, latest_effective, source_url,
                                   source_page, source_sha256, fetched_at)
         VALUES (?, 1, 'RN hourly wage scale', '2099-01-01', 'https://example.invalid/c.pdf', 30,
                 '${"a".repeat(64)}', '2026-11-22T00:00:00Z')`,
      )
      .bind(Number(e.meta.last_row_id))
      .run();
    const id = Number(t.meta.last_row_id);
    const cols = ["Effective 1/1/2020", "Effective 1/1/2099"];
    for (const [i, label] of ["Base", "Step 1"].entries()) {
      for (const [j, col] of cols.entries()) {
        await db
          .prepare(
            "INSERT INTO nurse_cells (table_id, row_pos, row_label, col_pos, col_label, amount_cents) VALUES (?, ?, ?, ?, ?, ?)",
          )
          .bind(id, i + 1, label, j + 1, col, 5000 + 100 * i + 1000 * j)
          .run();
      }
    }
  });

  it("trang đơn vị, trang danh sách, sitemap", async () => {
    const res = await request("/nurse-pay/washington/test-general", {}, { INDEXABLE: "true" });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Test General Hospital Nurse Pay Scale");
    expect(html).toContain("$50 an hour");
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain(
      `<link rel="canonical" href="${BASE}/nurse-pay/washington/test-general">`,
    );
    expect(tableRows(html, html.match(/id="(nurse-\d+)"/)?.[1] ?? "")[1]).toEqual([
      "Step 1",
      "$51",
      "$61",
    ]);
    const hub = await page("/nurse-pay");
    expect(hub).toContain("/nurse-pay/washington/test-general");
    expect(hub).toContain('"@type":"ItemList"');
    expect(await page("/sitemap-extra-pay.xml")).toContain("/nurse-pay/washington/test-general");
    expect((await request("/nurse-pay/washington/nope")).status).toBe(404);
  });
});

describe("y tá của chính quyền bang", () => {
  beforeEach(async () => {
    await reset();
    await seed();
    await db
      .prepare("INSERT OR IGNORE INTO states (code, name, slug) VALUES ('TX', 'Texas', 'texas')")
      .run();
    for (const [i, [title, lo, hi]] of (
      [
        ["Nurse I", 5_115_800, 8_135_100],
        ["Nurse II", 5_797_600, 9_519_700],
      ] as const
    ).entries()) {
      await db
        .prepare(
          `INSERT INTO state_nurse_classes (state, employer, position, class_title, pay_basis,
             min_cents, max_cents, effective, source_url, source_sha256, fetched_at)
           VALUES ('TX', 'State of Texas', ?, ?, 'annual', ?, ?, '2025-09-01',
                   'https://example.invalid/1752.pdf', '${"b".repeat(64)}', '2026-11-22T00:00:00Z')`,
        )
        .bind(i + 1, title, lo, hi)
        .run();
    }
  });

  it("trang bang, trang tổng hợp, /nurse-pay, sitemap", async () => {
    const res = await request("/nurse-pay/texas/state-government", {}, { INDEXABLE: "true" });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("State of Texas nurse pay");
    expect(html).toContain("not included");
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain(
      `<link rel="canonical" href="${BASE}/nurse-pay/texas/state-government">`,
    );
    expect(tableRows(html, "state-nurse-tx")[1]).toEqual(["Nurse II", "$57,976", "$95,197"]);
    expect(await page("/nurse-pay/state-government")).toContain(
      "/nurse-pay/texas/state-government",
    );
    expect(await page("/nurse-pay")).toContain("/nurse-pay/texas/state-government");
    const sitemap = await page("/sitemap-extra-pay.xml");
    expect(sitemap).toContain("/nurse-pay/state-government");
    expect(sitemap).toContain("/nurse-pay/texas/state-government");
    expect((await request("/nurse-pay/ohio/state-government")).status).toBe(404);
  });
});
