import { beforeEach, describe, expect, it } from "vitest";
import { configureSharedData, resetSharedData, sharedData } from "../src/shared-data";

beforeEach(() => {
  configureSharedData(null);
  resetSharedData();
});

describe("số liệu tổng hợp dùng chung (D-187)", () => {
  it("giữ trong isolate 10 phút rồi đọc lại", async () => {
    let calls = 0;
    const load = async () => ++calls;
    expect(await sharedData("k", load, 0)).toBe(1);
    expect(await sharedData("k", load, 9 * 60 * 1000)).toBe(1);
    expect(await sharedData("k", load, 11 * 60 * 1000)).toBe(2);
  });

  it("lỗi không bị giữ lại", async () => {
    await expect(sharedData("e", () => Promise.reject(new Error("x")), 0)).rejects.toThrow("x");
    expect(await sharedData("e", async () => 7, 1)).toBe(7);
  });
});
