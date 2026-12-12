/** Giới hạn độ dài <title> (D-200): Bing báo lỗi khi vượt 70 ký tự. */
import { describe, expect, it } from "vitest";
import type { District } from "../../../packages/db/src/site";
import { districtDocumentTitle } from "../src/views/district";
import { MAX_TITLE_LENGTH, pageTitle } from "../src/views/layout";

function district(name: string, slug: string, code = "ZZ"): District {
  return {
    id: 1,
    ncesId: null,
    name,
    slug,
    city: "Testville",
    county: null,
    website: null,
    enrollment: null,
    active: true,
    state: { code, name: "Testland", slug: "testland" },
  } as unknown as District;
}

describe("pageTitle", () => {
  it("keeps the site suffix when the title fits", () => {
    expect(pageTitle("Recently updated")).toBe("Recently updated · Pay Schedules");
  });

  it("drops the suffix when it would push the title past the limit", () => {
    const title = "x".repeat(60);
    expect(pageTitle(title)).toBe(title);
  });
});

describe("districtDocumentTitle", () => {
  it("keeps short titles unchanged", () => {
    const title = districtDocumentTitle(
      district("Test Valley USD", "test-valley"),
      "2026-27",
      false,
    );
    expect(title).toBe("Test Valley USD, ZZ Teacher Salary Schedule & Pay Scale 2026–27");
  });

  it("falls back to a shorter variant that fits for long district names", () => {
    const d = district("Test Metropolitan Independent School District", "long-name");
    const title = districtDocumentTitle(d, "2026-27", false);
    expect(pageTitle(title).length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
    expect(title).toContain("2026–27");
  });
});
