import type { Neighbor, Schedule } from "@pay-schedules/db";
import { beforeEach, describe, expect, it } from "vitest";
import {
  changeFact,
  dailyFact,
  keyFacts,
  mastersFact,
  milestoneFact,
  neighborFact,
  shapeFact,
  statePctFact,
  thinDistrictPage,
} from "../src/facts";
import { page, reset, seed } from "./helpers";

function schedule(rows: (number | null)[][], days: number | null = null): Schedule {
  return {
    id: 1,
    districtId: 1,
    schoolYear: "2025-26",
    scheduleType: "teacher",
    title: "",
    contractDays: days,
    payBasis: "annual",
    hoursPerYear: null,
    status: "published",
    confidence: null,
    notes: null,
    source: {
      documentId: 1,
      url: "https://x.invalid",
      fetchedAt: "2026-11-12T00:00:00Z",
      sha256: "",
      page: null,
      sheet: null,
    },
    lanes: [
      { id: 1, position: 1, labelRaw: "BA", laneNormalized: "BA" },
      { id: 2, position: 2, labelRaw: "MA", laneNormalized: "MA" },
    ],
    steps: rows.map((_, i) => ({
      id: i + 1,
      position: i + 1,
      labelRaw: String(i + 1),
      yearsExperience: i,
    })),
    cells: rows.map((r) => r.map((v) => ({ amountCents: v, note: null }))),
    stipends: [],
  } as Schedule;
}

function neighbor(id: number, start: number, max: number): Neighbor {
  return {
    id,
    name: `N${id}`,
    slug: `n${id}`,
    stateSlug: "s",
    distanceKm: 1,
    summary: {
      schoolYear: "2025-26",
      startBaCents: start,
      maStep10Cents: null,
      maxSalaryCents: max,
    },
  };
}

describe("Key facts (D-174)", () => {
  const s = schedule(
    [
      [5_000_000, 5_500_000],
      [5_200_000, 5_800_000],
      [5_400_000, 7_600_000],
    ],
    185,
  );

  it("mốc lương, thạc sĩ, theo ngày, hình dạng bảng", () => {
    expect(milestoneFact(s)).toBe(
      "Pay first reaches $75,000 at step 3 (2 years of experience) in the MA column.",
    );
    expect(mastersFact(s)).toBe(
      "At step 3, a master’s degree (MA) pays $22,000 a year more than a bachelor’s (BA): $76,000 against $54,000.",
    );
    expect(dailyFact(s, 5_000_000)).toBe(
      "With 185 contract days, starting pay works out to about $270 per working day.",
    );
    expect(dailyFact(s, null)).toBeNull();
    expect(shapeFact(s, 1)).toBe(
      "The main schedule has 3 steps and 2 education columns, from “BA” to “MA”.",
    );
    expect(milestoneFact(schedule([[4_000_000, 4_500_000]]))).toBeNull();
  });

  it("so với học khu lân cận: cao nhất, thấp nhất, trên hoặc dưới trung vị; thiếu thì bỏ", () => {
    const summary = {
      schoolYear: "2025-26",
      startBaCents: 5_000_000,
      maStep10Cents: null,
      maxSalaryCents: 8_000_000,
    };
    const near = [neighbor(1, 4_000_000, 9_000_000), neighbor(2, 4_500_000, 7_000_000)];
    expect(neighborFact(summary, near, "Test")).toBeNull();
    near.push(neighbor(3, 4_800_000, 9_500_000));
    expect(neighborFact(summary, near, "Test")).toBe(
      "Test has the highest starting pay of the 3 nearby districts listed below; its top of the scale is $10,000 below the median of the 3 nearby districts listed below.",
    );
  });

  it("thay đổi so với năm liền trước; năm cách quãng thì không", () => {
    const history = [
      { schoolYear: "2025-26", schedules: 1, minCents: 5_000_000, maxCents: 8_000_000 },
      { schoolYear: "2024-25", schedules: 1, minCents: 4_800_000, maxCents: 8_000_000 },
    ];
    expect(changeFact("2025-26", history)).toBe(
      "From 2024–25 to 2025–26, the lowest salary went from $48,000 to $50,000 (+4.2%), and the highest stayed at $80,000.",
    );
    expect(changeFact("2025-26", [history[0] as (typeof history)[0]])).toBeNull();
  });

  it("không có bảng tính theo năm thì không có câu nào", () => {
    const hourly = { ...s, payBasis: "hourly" as const };
    expect(
      keyFacts({
        districtName: "T",
        year: "2025-26",
        latestYear: "2025-26",
        schedules: [hourly],
        summary: null,
        neighbors: [],
        history: [],
      }),
    ).toEqual([]);
  });

  it("phần trăm so với trung vị bang; bang ít học khu thì bỏ mốc", () => {
    const m = (cents: number, districts: number) => ({ cents, districts });
    const pay = {
      start: m(4_000_000, 10),
      maStep10: m(6_000_000, 3),
      max: m(8_000_000, 10),
      lowestStart: null,
      highestStart: null,
      highestMax: null,
    };
    const summary = {
      schoolYear: "2025-26",
      startBaCents: 4_400_000,
      maStep10Cents: 7_000_000,
      maxSalaryCents: 7_600_000,
    };
    expect(statePctFact(summary, pay as never, "Ohio")).toBe(
      "Compared with other Ohio districts on this site, starting pay is 10.0% above the Ohio median, the top of the scale is 5.0% below the Ohio median.",
    );
  });

  it("trang mỏng: không có bảng năm, hoặc dưới 8 ô", () => {
    expect(thinDistrictPage([s])).toBe(true);
    expect(
      thinDistrictPage([
        schedule([
          [1, 2],
          [3, 4],
          [5, 6],
          [7, 8],
        ]),
      ]),
    ).toBe(false);
    expect(thinDistrictPage([{ ...s, payBasis: "hourly" as const }])).toBe(true);
  });

  describe("trang", () => {
    beforeEach(async () => {
      await reset();
    });

    it("trang học khu có mục Key facts", async () => {
      await seed();
      const html = await page("/test-state/test-valley-unified");
      expect(html).toContain('id="key-facts-heading"');
      expect(html).toContain("The main schedule has 5 steps");
    });
  });
});
