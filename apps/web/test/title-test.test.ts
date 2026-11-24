import type { District } from "@pay-schedules/db";
import { describe, expect, it } from "vitest";
import { districtDocumentTitle, inTitleTest } from "../src/views/district";

function district(slug: string, code: string): District {
  return {
    id: 1,
    ncesId: null,
    name: "Alpha ISD",
    slug,
    city: "Austin",
    county: null,
    website: null,
    enrollment: null,
    active: true,
    state: {
      code,
      name: code === "TX" ? "Texas" : "Other",
      slug: code === "TX" ? "texas" : "other",
    },
  };
}

describe("thử tiêu đề Texas (D-139)", () => {
  it("chỉ học khu Texas có slug a–m thêm Pay Scale; còn lại giữ nguyên", () => {
    expect(inTitleTest(district("alpha-isd", "TX"))).toBe(true);
    expect(inTitleTest(district("mesquite-isd", "TX"))).toBe(true);
    expect(inTitleTest(district("northwest-isd", "TX"))).toBe(false);
    expect(inTitleTest(district("alpha-isd", "CA"))).toBe(false);
    expect(districtDocumentTitle(district("alpha-isd", "TX"), "2026-27", false)).toBe(
      "Alpha ISD, TX Teacher Salary Schedule & Pay Scale 2026–27",
    );
    expect(districtDocumentTitle(district("zeta-isd", "TX"), "2026-27", false)).toBe(
      "Alpha ISD, TX Teacher Salary Schedule 2026–27",
    );
  });
});
