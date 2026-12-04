import type { SummaryChange, SummaryEntry } from "@pay-schedules/db";
import { beforeEach, describe, expect, it } from "vitest";
import { computeGuideData, distribution, percentile, statesBy } from "../src/guides";
import { GUIDES, guidePath, stateAnalysis } from "../src/views/guides";
import { page, request, reset, seed } from "./helpers";

function entry(
  id: number,
  state: string,
  start: number | null,
  max: number | null,
  enrollment: number | null = null,
): SummaryEntry {
  return {
    id,
    name: `Test District ${id}`,
    slug: `d-${id}`,
    city: null,
    enrollment,
    stateCode: state,
    stateSlug: state.toLowerCase(),
    stateName: `State ${state}`,
    schoolYear: "2025-26",
    startBaCents: start,
    maStep10Cents: start === null ? null : start + 1_000_000,
    maxSalaryCents: max,
  };
}

function change(id: number, before: number, now: number): SummaryChange {
  return {
    id,
    name: `Test District ${id}`,
    slug: `d-${id}`,
    stateCode: "AA",
    stateSlug: "aa",
    stateName: "State AA",
    latestYear: "2025-26",
    previousYear: "2024-25",
    startCents: now,
    previousStartCents: before,
    maxCents: null,
    previousMaxCents: null,
  };
}

describe("Guides (D-173)", () => {
  it("phân vị nội suy, bỏ số không dương", () => {
    expect(percentile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(percentile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(percentile([10, 20], 0.1)).toBeCloseTo(11);
    expect(distribution([0, -1])).toBeNull();
    expect(distribution([3, 1, 2])?.p50).toBe(2);
  });

  it("bang từ 5 học khu, tỷ lệ $100k, học khu lớn nhất, tăng lương", () => {
    const entries = [1, 2, 3, 4, 5].map((i) =>
      entry(i, "AA", 4_000_000 + i * 100_000, i <= 2 ? 10_000_000 : 8_000_000, i * 1000),
    );
    entries.push(entry(6, "BB", 6_000_000, 12_000_000, 99_000));
    const d = computeGuideData(
      entries,
      [change(1, 4_000_000, 4_200_000), change(2, 4_200_000, 4_200_000)],
      3,
    );
    expect(d.districts).toBe(6);
    expect(d.states.map((s) => s.code)).toEqual(["AA"]);
    expect(d.states[0]?.sixFigureShare).toBeCloseTo(0.4);
    expect(d.sixFigureDistricts).toBe(3);
    expect(d.largest.map((e) => e.id)).toEqual([6, 5, 4]);
    expect(d.topStart[0]?.id).toBe(6);
    expect(d.raises.compared).toBe(2);
    expect(d.raises.raisedShare).toBe(0.5);
    expect(d.raises.flatShare).toBe(0.5);
    expect(d.raises.bigRaises).toBe(1);
    expect(statesBy(d.states, (s) => s.medianStart).length).toBe(1);
  });

  it("phân tích trang bang: so với toàn site, hạng, học khu lớn nhất; bang nhỏ thì bỏ", () => {
    const aa = [1, 2, 3, 4, 5, 6].map((i) =>
      entry(i, "AA", 5_000_000 + i * 100_000, 10_000_000 + i * 100_000, i * 1000),
    );
    const bb = [7, 8, 9, 10, 11].map((i) => entry(i, "BB", 4_000_000, 7_000_000));
    const all = computeGuideData([...aa, ...bb], []);
    const local = computeGuideData(aa, []);
    const text = String(stateAnalysis({ code: "AA", slug: "aa", name: "State AA" }, local, all));
    expect(text).toContain("How State AA teacher pay compares");
    expect(text).toContain("ranks 1st of the 2 states");
    expect(text).toContain("6 of 6 districts (100%)");
    expect(text).toContain("Test District 6");
    const small = computeGuideData(bb.slice(0, 4), []);
    expect(String(stateAnalysis({ code: "BB", slug: "bb", name: "B" }, small, all))).toBe("");
  });

  it("dữ liệu rỗng: không lỗi, mọi bài vẫn render", () => {
    const d = computeGuideData([], []);
    for (const g of GUIDES) {
      expect(String(g.body(d))).toContain("About these numbers");
    }
  });

  describe("trang", () => {
    beforeEach(async () => {
      await reset();
      await seed();
    });

    it("mục lục và từng bài có số, byline, JSON-LD; slug lạ 404; sitemap có bài", async () => {
      const index = await page("/guides");
      for (const g of GUIDES) {
        expect(index).toContain(`href="${guidePath(g.slug)}"`);
      }
      for (const g of GUIDES) {
        const html = await page(guidePath(g.slug), { INDEXABLE: "true" });
        expect(html).toContain("editorial team");
        expect(html).toContain('"@type":"Article"');
        expect(html).not.toContain("noindex");
      }
      const start = await page("/guides/teacher-starting-salary");
      expect(start).toContain("$50,000");
      expect((await request("/guides/nope")).status).toBe(404);
      const policy = await page("/editorial-policy");
      expect(policy).toContain("<h1>Editorial policy</h1>");
      expect(await page("/about")).toContain('href="/editorial-policy"');
      const sitemap = await (await request("/sitemap-pages.xml")).text();
      expect(sitemap).toContain("/guides/how-to-read-a-teacher-salary-schedule");
    });
  });
});
