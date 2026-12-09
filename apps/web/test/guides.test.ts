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
    expect(text).toContain('id="state-dist-aa-title"');
    const small = computeGuideData(bb.slice(0, 4), []);
    expect(String(stateAnalysis({ code: "BB", slug: "bb", name: "B" }, small, all))).toBe("");
  });

  it("dữ liệu rỗng: không lỗi, mọi bài vẫn render đủ sâu và có About these numbers (D-190, D-192, D-201, D-204)", () => {
    const d = computeGuideData([], []);
    expect(GUIDES.length).toBe(72);
    expect(GUIDES.filter((g) => g.category === "states").length).toBe(51);
    const slugs = new Set(GUIDES.map((g) => g.slug));
    expect(slugs.size).toBe(GUIDES.length);
    for (const g of GUIDES) {
      const rendered = String(g.body(d));
      expect(rendered, g.slug).toContain("About these numbers");
      const plainWords = rendered
        .replace(/<[^>]+>/g, " ")
        .trim()
        .split(/\s+/).length;
      expect(plainWords, `${g.slug} (${plainWords} words)`).toBeGreaterThanOrEqual(500);
      for (const rel of g.related) {
        expect(slugs.has(rel), `${g.slug} -> ${rel}`).toBe(true);
      }
    }
    const pension = GUIDES.find((g) => g.slug === "teacher-pension-and-social-security-by-state");
    const pensionHtml = String(pension?.body(d) ?? "");
    expect(pensionHtml).toContain("Teachers are no longer penalized by WEP or GPO");
    expect(pensionHtml).toContain("Social Security Fairness Act");
    expect(pensionHtml).toContain("January 5, 2025");
  });

  it("biểu đồ SVG tĩnh và chi tiết từng bang render sạch khi đủ dữ liệu (D-190)", () => {
    const ca = [1, 2, 3, 4, 5, 6].map((i) =>
      entry(i, "CA", 5_800_000 + i * 150_000, 10_500_000 + i * 200_000, i * 2000),
    );
    const tx = [7, 8, 9, 10, 11].map((i) =>
      entry(i, "TX", 5_200_000 + i * 50_000, 7_200_000 + i * 100_000, i * 1500),
    );
    const d = computeGuideData([...ca, ...tx], []);
    expect(d.stateDetails.get("CA")?.districts).toBe(6);
    expect(d.stateDetails.get("TX")?.districts).toBe(5);
    const caGuide = GUIDES.find((g) => g.slug === "california-teacher-salary-guide");
    expect(caGuide).toBeDefined();
    const caHtml = String(caGuide?.body(d) ?? "");
    expect(caHtml).toContain('class="guide-chart"');
    expect(caHtml).toContain("<svg");
    expect(caHtml).toContain("Test District 6");
    const byState = GUIDES.find((g) => g.slug === "teacher-salary-by-state");
    expect(String(byState?.body(d) ?? "")).toContain("state-career-spread-title");
  });

  describe("trang", () => {
    beforeEach(async () => {
      await reset();
      await seed();
    });

    it("mục lục phân nhóm và từng bài có số, byline, JSON-LD kèm publishingPrinciples; slug lạ 404; sitemap có đủ bài", async () => {
      const index = await page("/guides");
      expect(index).toContain('id="cat-basics"');
      expect(index).toContain('id="cat-benchmarks"');
      expect(index).toContain('id="cat-career"');
      expect(index).toContain('id="cat-states"');
      for (const g of GUIDES) {
        expect(index, g.slug).toContain(`href="${guidePath(g.slug)}"`);
      }
      for (const g of GUIDES) {
        const html = await page(guidePath(g.slug), { INDEXABLE: "true" });
        expect(html, g.slug).toContain("editorial team");
        expect(html, g.slug).toContain('"@type":"Article"');
        expect(html, g.slug).toContain(
          '"publishingPrinciples":"https://example.invalid/editorial-policy"',
        );
        expect(html, g.slug).not.toContain("noindex");
      }
      const start = await page("/guides/teacher-starting-salary");
      expect(start).toContain("$50,000");
      expect(start).toContain('class="guide-chart"');
      expect((await request("/guides/nope")).status).toBe(404);
      const policy = await page("/editorial-policy");
      expect(policy).toContain("<h1>Editorial policy</h1>");
      expect(await page("/about")).toContain('href="/editorial-policy"');
      const sitemap = await (await request("/sitemap-pages.xml")).text();
      for (const g of GUIDES) {
        expect(sitemap, g.slug).toContain(`${guidePath(g.slug)}</loc>`);
      }
    });
  });
});
