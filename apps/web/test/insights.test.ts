import type { SummaryChange, SummaryEntry } from "@pay-schedules/db";
import { listSummaryChanges } from "@pay-schedules/db";
import { beforeEach, describe, expect, it } from "vitest";
import { computeInsights, median } from "../src/insights";
import { db, page, request, reset, seed } from "./helpers";

const ON = { INSIGHTS_ENABLED: "true" };

function entry(id: number, state: string, start: number | null, max: number | null): SummaryEntry {
  return {
    id,
    name: `District ${id}`,
    slug: `d-${id}`,
    city: null,
    enrollment: null,
    stateCode: state,
    stateSlug: state.toLowerCase(),
    stateName: `State ${state}`,
    schoolYear: "2025-26",
    startBaCents: start,
    maStep10Cents: null,
    maxSalaryCents: max,
  };
}

function change(id: number, prev: string, before: number, now: number): SummaryChange {
  return {
    id,
    name: `District ${id}`,
    slug: `d-${id}`,
    stateCode: "AA",
    stateSlug: "aa",
    stateName: "State AA",
    latestYear: "2025-26",
    previousYear: prev,
    startCents: now,
    previousStartCents: before,
    maxCents: null,
    previousMaxCents: null,
  };
}

describe("Insights (D-136)", () => {
  it("trung vị, bội số sự nghiệp, bang đủ 5 học khu, tăng lương chỉ khi hai năm liền nhau", () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    const entries = [1, 2, 3, 4, 5].map((i) => entry(i, "AA", 4_000_000 + i * 100_000, 8_000_000));
    entries.push(entry(6, "BB", 5_000_000, 10_000_000));
    const data = computeInsights(entries, [
      change(1, "2024-25", 4_000_000, 4_100_000),
      change(2, "2024-25", 4_200_000, 4_200_000),
      change(3, "2023-24", 4_000_000, 5_000_000),
    ]);
    expect(data.districts).toBe(6);
    expect(data.commonYear).toBe("2025-26");
    expect(data.states.map((s) => [s.code, s.districts])).toEqual([["AA", 5]]);
    expect(data.compared).toBe(2);
    expect(data.raisedShare).toBe(0.5);
    expect(data.medianStartPct).toBeCloseTo(1.25);
    expect(data.topRaises.map((r) => r.change.id)).toEqual([1]);
    expect(data.careerMultiple).toBeCloseTo((80 / 43 + 80 / 42) / 2);
    expect(data.startDist?.p50).toBe(4_350_000);
    expect(data.sixFigureDistricts).toBe(1);
    expect(data.sixFigureBase).toBe(6);
  });

  describe("trang", () => {
    beforeEach(async () => {
      await reset();
      const ids = await seed();
      await db
        .prepare(
          `INSERT INTO district_summary (district_id, school_year, schedule_id, start_ba_cents,
             ma_step10_cents, max_salary_cents, computed_at)
           VALUES (?, '2024-25', ?, 4800000, NULL, 6000000, '2026-11-12T08:00:00Z')`,
        )
        .bind(ids.a.districtId, ids.a.scheduleId)
        .run();
    });

    it("tắt thì 404; bật thì có số, biểu đồ SVG và học khu tăng lương", async () => {
      expect((await request("/insights")).status).toBe(404);
      const changes = await listSummaryChanges(db);
      expect(changes.map((c) => [c.latestYear, c.previousYear, c.startCents])).toEqual([
        ["2025-26", "2024-25", 5_000_000],
      ]);
      const html = await page("/insights", ON);
      expect(html).toContain("Teacher pay insights");
      expect(html).toContain("$50,000");
      expect(html).toContain("+4.2%");
      expect(html).toContain('id="top-raises"');
      expect(html).toContain('id="distribution"');
      expect(html).toContain('id="six-figures"');
      expect(html).toContain('id="insights-dist-title"');
      expect(html).toContain('"@type":"Article"');
      expect(html).toContain('"@type":"Dataset"');
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).toContain('href="/insights"');
      expect(await page("/sitemap-pages.xml", ON)).toContain("/insights</loc>");
      expect(await page("/sitemap-pages.xml")).not.toContain("/insights</loc>");
    });
  });
});
