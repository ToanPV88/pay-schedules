import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import {
  annualEquivalent,
  genericOccupations,
  getEmployer,
  getEmployerByUid,
  getEmployerSchedules,
  isReservedSlug,
  listEmployerOccupations,
  listOccupationEmployers,
  listOccupationSitemapRows,
  listOccupationStates,
  listOccupationsWithData,
  OCCUPATION_GROUPS,
  OCCUPATIONS,
  RATE_PAY_BASES,
  RESERVED_TOP_LEVEL_SLUGS,
} from "../src";
import { insertCityFixture, resetEmployerData } from "./employers-fixture";
import { standard } from "./fixtures";
import { insertFixture, resetData } from "./insert";

const db = env.DB;

beforeEach(async () => {
  await resetEmployerData(db);
  await resetData(db);
});

interface FkRow {
  table: string;
  from: string;
  to: string;
  on_delete: string;
}

async function foreignKeys(table: string): Promise<FkRow[]> {
  const { results } = await db.prepare(`PRAGMA foreign_key_list(${table})`).all<FkRow>();
  return results.map((r) => ({ table: r.table, from: r.from, to: r.to, on_delete: r.on_delete }));
}

describe("kiểm tra khóa ngoại của bảng cũ (yêu cầu 4)", () => {
  // Ảnh chụp trước migration 0020; nếu migration nào đổi các khóa này, test này phải đỏ.
  const LEGACY: Record<string, string[]> = {
    schedules: [
      "districts.id",
      "extraction_runs.id",
      "schedule_types.code",
      "schedules.id",
      "source_documents.id",
    ],
    lanes: ["schedules.id"],
    steps: ["schedules.id"],
    stipends: ["schedules.id"],
    cells: ["lanes.id", "lanes.schedule_id", "schedules.id", "steps.id", "steps.schedule_id"],
    source_documents: ["districts.id"],
    district_summary: ["districts.id", "schedules.id"],
  };

  for (const [table, targets] of Object.entries(LEGACY)) {
    it(`${table}: khóa ngoại không đổi`, async () => {
      const fks = await foreignKeys(table);
      expect(fks.map((f) => `${f.table}.${f.to}`).sort()).toEqual([...targets].sort());
    });
  }

  it("lanes, steps, cells, stipends vẫn xóa dây chuyền theo bảng lương", async () => {
    for (const t of ["lanes", "steps", "stipends"]) {
      expect((await foreignKeys(t)).every((f) => f.on_delete === "CASCADE")).toBe(true);
    }
  });

  it("khóa ngoại của bảng mới chỉ trỏ tới bảng mới hoặc cha ổn định", async () => {
    const stable = new Set([
      "employers",
      "occupations",
      "occupation_groups",
      "pay_bases",
      "employer_types",
      "states",
      "districts",
      "source_documents",
      "extraction_runs",
      "rate_schedules",
      "job_classifications",
    ]);
    for (const t of [
      "employers",
      "job_classifications",
      "classification_occupations",
      "rate_schedules",
      "pay_rates",
      "schedule_occupations",
      "source_document_employers",
      "employer_pipeline",
      "employer_document_candidates",
    ]) {
      for (const fk of await foreignKeys(t)) {
        expect(stable.has(fk.table), `${t} -> ${fk.table}`).toBe(true);
      }
    }
  });

  it("bảng lương học khu cũ đọc được sau migration, không đổi số dòng", async () => {
    const a = await insertFixture(db, standard);
    const cells = await db
      .prepare("SELECT count(*) AS n FROM cells WHERE schedule_id = ?")
      .bind(a.scheduleId)
      .first<{ n: number }>();
    expect(cells?.n).toBe(standard.cells.flat().length);
  });
});

describe("employer và mã định danh (yêu cầu 5)", () => {
  it("mỗi học khu có đúng một employer, đồng bộ khi pipeline NCES ghi districts", async () => {
    const a = await insertFixture(db, standard);
    const row = await db
      .prepare("SELECT uid, kind, name, slug FROM employers WHERE district_id = ?")
      .bind(a.districtId)
      .first<{ uid: string; kind: string; name: string; slug: string }>();
    expect(row).toMatchObject({ kind: "school_district", name: standard.district.name });
    expect(row?.uid).toMatch(/^emp-sd-x\d+$/); // học khu giả không có mã NCES

    await db
      .prepare("UPDATE districts SET name = 'Test Renamed', active = 0 WHERE id = ?")
      .bind(a.districtId)
      .run();
    const after = await db
      .prepare("SELECT name, active, uid FROM employers WHERE district_id = ?")
      .bind(a.districtId)
      .first<{ name: string; active: number; uid: string }>();
    expect(after).toMatchObject({ name: "Test Renamed", active: 0, uid: row?.uid });
  });

  it("đường upsert của import-districts (ON CONFLICT DO UPDATE) không tạo employer trùng", async () => {
    const sql = `INSERT INTO districts (nces_id, name, slug, state) VALUES ('9900001', 'Test NCES', 'test-nces', 'ZZ')
                 ON CONFLICT (nces_id) DO UPDATE SET name = excluded.name`;
    await db.exec(
      "INSERT OR IGNORE INTO states (code, name, slug) VALUES ('ZZ','Test State','test-state')",
    );
    await db.prepare(sql).run();
    await db.prepare(sql.replace("'Test NCES'", "'Test NCES 2'")).run();
    const { results } = await db
      .prepare("SELECT uid, name FROM employers WHERE external_id = '9900001'")
      .all<{ uid: string; name: string }>();
    expect(results).toEqual([{ uid: "emp-sd-9900001", name: "Test NCES 2" }]);
  });

  it("id, uid và kind bất biến", async () => {
    const f = await insertCityFixture(db);
    await expect(
      db
        .prepare("UPDATE employers SET uid = 'emp-city-other' WHERE id = ?")
        .bind(f.employerId)
        .run(),
    ).rejects.toThrow(/immutable/);
    await expect(
      db.prepare("UPDATE employers SET kind = 'county' WHERE id = ?").bind(f.employerId).run(),
    ).rejects.toThrow(/immutable/);
    await db
      .prepare("UPDATE employers SET name = 'Test City New' WHERE id = ?")
      .bind(f.employerId)
      .run();
    expect((await getEmployerByUid(db, "emp-city-test-city"))?.name).toBe("Test City New");
  });

  it("id không dùng lại sau khi xóa (AUTOINCREMENT)", async () => {
    const a = await insertCityFixture(db, { slug: "test-a" });
    await resetEmployerData(db);
    const b = await insertCityFixture(db, { slug: "test-b" });
    expect(b.employerId).toBeGreaterThan(a.employerId);
  });

  it("(external_scheme, external_id) và (state, slug) là duy nhất", async () => {
    await insertCityFixture(db, { slug: "dup" });
    await expect(insertCityFixture(db, { slug: "dup" })).rejects.toThrow();
  });
});

describe("chức danh, cách trả lương và quy đổi (yêu cầu 2, 3)", () => {
  it("dòng lương không thể trỏ chức danh của employer khác", async () => {
    const a = await insertCityFixture(db, { slug: "test-a" });
    const b = await insertCityFixture(db, { slug: "test-b" });
    await expect(
      db
        .prepare(
          `INSERT INTO pay_rates (schedule_id, employer_id, classification_id, step_pos, step_label,
                                  pay_basis, amount_cents) VALUES (?, ?, ?, 9, 'Step 9', 'hourly', 1)`,
        )
        .bind(a.scheduleId, a.employerId, b.policeClassificationId)
        .run(),
    ).rejects.toThrow(/FOREIGN KEY/);
  });

  const BASE = `INSERT INTO pay_rates (schedule_id, employer_id, classification_id, step_pos, step_label,
                  pay_basis, amount_cents, stipend_period, conversion_hours_per_year, conversion_note)
                VALUES (?, ?, ?, ?, ?, ?, 100, ?, ?, ?)`;

  it("hỗ trợ đủ hourly, weekly, biweekly, semimonthly, monthly, annual, stipend", async () => {
    const f = await insertCityFixture(db);
    for (const [i, basis] of RATE_PAY_BASES.entries()) {
      if (basis.code === "stipend") {
        continue;
      }
      await db
        .prepare(BASE)
        .bind(
          f.scheduleId,
          f.employerId,
          f.policeClassificationId,
          10 + i,
          `S${i}`,
          basis.code,
          null,
          null,
          null,
        )
        .run();
    }
    await db
      .prepare(BASE)
      .bind(
        f.scheduleId,
        f.employerId,
        f.policeClassificationId,
        30,
        "Hazard",
        "stipend",
        "year",
        null,
        null,
      )
      .run();
  });

  it("từ chối cách trả lạ, stipend thiếu kỳ, kỳ gắn vào dòng không phải stipend, quy đổi thiếu ghi chú", async () => {
    const f = await insertCityFixture(db);
    const run = (basis: string, period: string | null, hours: number | null, note: string | null) =>
      db
        .prepare(BASE)
        .bind(
          f.scheduleId,
          f.employerId,
          f.policeClassificationId,
          50,
          "X",
          basis,
          period,
          hours,
          note,
        )
        .run();
    await expect(run("fortnightly", null, null, null)).rejects.toThrow(/FOREIGN KEY/);
    await expect(run("stipend", null, null, null)).rejects.toThrow(/CHECK/);
    await expect(run("hourly", "year", null, null)).rejects.toThrow(/CHECK/);
    await expect(run("hourly", null, 2080, null)).rejects.toThrow(/CHECK/);
    await run("hourly", null, 2912, "56-hour week, 2,912 hours");
  });

  it("quy đổi năm chỉ khi có căn cứ", () => {
    const base = {
      amountCents: 3500,
      conversionHoursPerYear: null,
      conversionDaysPerYear: null,
      conversionNote: null,
    };
    expect(annualEquivalent({ ...base, payBasis: "hourly" })).toBeNull(); // không đoán 2.080
    expect(
      annualEquivalent({
        ...base,
        payBasis: "hourly",
        conversionHoursPerYear: 2912,
        conversionNote: "2,912 hrs",
      }),
    ).toEqual({ cents: 10_192_000, basis: "2,912 hrs", source: "document" });
    expect(annualEquivalent({ ...base, amountCents: 200_000, payBasis: "biweekly" })).toEqual({
      cents: 5_200_000,
      basis: "26 pay periods a year",
      source: "convention",
    });
    expect(annualEquivalent({ ...base, payBasis: "annual" })).toBeNull();
    expect(annualEquivalent({ ...base, payBasis: "stipend" })).toBeNull();
    expect(annualEquivalent({ ...base, amountCents: null, payBasis: "monthly" })).toBeNull();
  });
});

describe("publish theo từng ngành từ cùng một tài liệu (yêu cầu 6)", () => {
  it("chưa publish gì thì không ngành nào hiện", async () => {
    await insertCityFixture(db);
    expect(await listOccupationsWithData(db)).toEqual([]);
    expect(await listOccupationSitemapRows(db)).toEqual([]);
  });

  it("publish police, firefighters vẫn draft: chỉ police hiện", async () => {
    const f = await insertCityFixture(db, { publish: ["police"] });
    expect(await listOccupationsWithData(db)).toEqual([{ slug: "police", employers: 1 }]);
    expect((await listOccupationStates(db, "police")).map((s) => s.stateSlug)).toEqual([
      "test-state",
    ]);
    expect(await listOccupationStates(db, "firefighters")).toEqual([]);
    const schedules = await getEmployerSchedules(db, f.employerId, "police");
    expect(schedules).toHaveLength(1);
    // Chỉ chức danh của ngành police, không lẫn Firefighter cùng bảng.
    expect(new Set(schedules[0]?.rates.map((r) => r.title))).toEqual(new Set(["Police Officer"]));
    expect(await getEmployerSchedules(db, f.employerId, "firefighters")).toEqual([]);
    expect((await listEmployerOccupations(db, f.employerId)).map((o) => o.slug)).toEqual([
      "police",
    ]);
  });

  it("publish cả hai ngành: mỗi ngành thấy đúng dòng lương của mình, kèm nguồn", async () => {
    const f = await insertCityFixture(db, { publish: ["police", "firefighters"] });
    const fire = await getEmployerSchedules(db, f.employerId, "firefighters");
    expect(fire[0]?.rates.map((r) => r.amountCents)).toEqual([2400, 2500]);
    expect(fire[0]?.rates[0]).toMatchObject({ conversionHoursPerYear: 2912, payBasis: "hourly" });
    expect(fire[0]?.source).toMatchObject({
      url: "https://example.invalid/test-city/pay-plan.pdf",
      page: 4,
      sha256: "b".repeat(64),
    });
    const rows = await listOccupationSitemapRows(db);
    expect(rows.map((r) => `${r.occupationSlug}/${r.stateSlug}/${r.employerSlug}`)).toEqual([
      "firefighters/test-state/test-city",
      "police/test-state/test-city",
    ]);
    expect(await listOccupationEmployers(db, "police", "test-state")).toMatchObject([
      { slug: "test-city", rateCount: 2 },
    ]);
  });

  it("chức danh mới được đề xuất (chưa confirmed) thì không hiện dù ngành đã publish", async () => {
    const f = await insertCityFixture(db, { publish: ["police"], confirm: ["firefighters"] });
    expect(await listOccupationsWithData(db)).toEqual([]);
    expect(await getEmployerSchedules(db, f.employerId, "police")).toEqual([]);
  });

  it("cổng publish: bảng chưa validated không publish được cho ngành nào", async () => {
    await expect(
      insertCityFixture(db, { scheduleStatus: "draft", publish: ["police"] }),
    ).rejects.toThrow(/validated/);
  });

  it("không hạ bảng về draft khi còn ngành published", async () => {
    const f = await insertCityFixture(db, { publish: ["police"] });
    await expect(
      db
        .prepare("UPDATE rate_schedules SET status = 'draft' WHERE id = ?")
        .bind(f.scheduleId)
        .run(),
    ).rejects.toThrow(/unpublish/);
  });

  it("employer ngừng hoạt động thì trang biến mất", async () => {
    const f = await insertCityFixture(db, { publish: ["police"] });
    await db.prepare("UPDATE employers SET active = 0 WHERE id = ?").bind(f.employerId).run();
    expect(await listOccupationsWithData(db)).toEqual([]);
    expect(await getEmployer(db, "test-state", "test-city")).toBeNull();
  });
});

describe("danh sách ngành khớp migration", () => {
  it("OCCUPATIONS khớp bảng occupations", async () => {
    const { results } = await db
      .prepare(
        "SELECT slug, label, label_singular, group_code, soc_code FROM occupations ORDER BY position",
      )
      .all<{
        slug: string;
        label: string;
        label_singular: string;
        group_code: string;
        soc_code: string | null;
      }>();
    expect(results).toEqual(
      OCCUPATIONS.map((o) => ({
        slug: o.slug,
        label: o.label,
        label_singular: o.labelSingular,
        group_code: o.group,
        soc_code: o.soc,
      })),
    );
  });

  it("OCCUPATION_GROUPS và RATE_PAY_BASES khớp bảng mã", async () => {
    const groups = await db
      .prepare("SELECT code, label FROM occupation_groups ORDER BY position")
      .all();
    expect(groups.results).toEqual(
      OCCUPATION_GROUPS.map((g) => ({ code: g.code, label: g.label })),
    );
    const bases = await db
      .prepare("SELECT code, label, periods_per_year FROM pay_bases ORDER BY position")
      .all();
    expect(bases.results).toEqual(
      RATE_PAY_BASES.map((b) => ({
        code: b.code,
        label: b.label,
        periods_per_year: b.periodsPerYear,
      })),
    );
  });

  it("slug dành riêng không trùng nhau, slug ngành đều được dành riêng", () => {
    expect(new Set(RESERVED_TOP_LEVEL_SLUGS).size).toBe(RESERVED_TOP_LEVEL_SLUGS.length);
    for (const o of OCCUPATIONS) {
      expect(isReservedSlug(o.slug)).toBe(true);
    }
    expect(genericOccupations().map((o) => o.slug)).toEqual(["police", "firefighters"]);
  });
});
