/** Đường dẫn gõ sai (D-154): dấu "/" cuối, mã bang, tên học khu thêm đuôi. */
import { beforeEach, describe, expect, it } from "vitest";
import { cleanPath, searchHint, slugCandidates } from "../src/paths";
import { page, request, reset, seed } from "./helpers";

describe("hàm thuần", () => {
  it("cleanPath", () => {
    expect(cleanPath("/california/")).toBe("/california");
    expect(cleanPath("//about/")).toBe("/about");
    expect(cleanPath("/")).toBeNull();
    expect(cleanPath("/texas/austin-isd")).toBeNull();
  });

  it("slugCandidates bỏ dần đuôi", () => {
    expect(slugCandidates("strathmore-union-elementary-teacher-salary-schedule-2024")).toContain(
      "strathmore-union-elementary",
    );
    expect(slugCandidates("strathmore-union-elementary-school-district")).toContain(
      "strathmore-union-elementary",
    );
  });

  it("searchHint", () => {
    expect(searchHint("/california/strathmore-union-elementary-school-district")).toBe(
      "strathmore union elementary",
    );
    expect(searchHint("/api")).toBe("api");
  });
});

describe("chuyển hướng", () => {
  beforeEach(async () => {
    await reset();
    await seed();
  });

  const redirect = async (path: string) => {
    const res = await request(path, { redirect: "manual" });
    return [res.status, new URL(res.headers.get("location") ?? "/", "https://x").pathname] as const;
  };

  it("dấu / cuối và hai dấu /", async () => {
    expect(await redirect("/test-state/test-valley-unified/")).toEqual([
      301,
      "/test-state/test-valley-unified",
    ]);
    expect(await redirect("//about/")).toEqual([301, "/about"]);
  });

  it("mã bang, đuôi thêm vào, tiền tố duy nhất", async () => {
    expect(await redirect("/zz/test-valley-unified")).toEqual([
      301,
      "/test-state/test-valley-unified",
    ]);
    expect(await redirect("/test-state/test-valley-unified-school-district")).toEqual([
      301,
      "/test-state/test-valley-unified",
    ]);
    expect(await redirect("/test-state/test-valley-unified-teacher-salary-schedule-2024")).toEqual([
      301,
      "/test-state/test-valley-unified",
    ]);
    expect(await redirect("/test-state/test-valley")).toEqual([
      301,
      "/test-state/test-valley-unified",
    ]);
  });

  it("không đoán được thì 404 với gợi ý tìm kiếm", async () => {
    const res = await request("/test-state/no-such-place-anywhere");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('value="no such place anywhere"');
    expect((await request("/api")).status).toBe(404);
  });
});
