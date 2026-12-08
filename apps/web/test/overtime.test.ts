/** Trang tính khấu trừ "No tax on overtime" (D-144): công thức theo Schedule 1-A Phần III. */
import { beforeEach, describe, expect, it } from "vitest";
import {
  computeOvertime,
  type OvertimeInput,
  parseOvertimeQuery,
  phaseOutCents,
} from "../src/overtime";
import { page, request, reset } from "./helpers";

beforeEach(async () => {
  await reset();
});

const base: OvertimeInput = {
  status: "single",
  rateCents: 4_000,
  hoursPerWeek: 5,
  weeks: 50,
  w2Cents: null,
  magiCents: 90_000_00,
  bracket: 22,
};

describe("công thức", () => {
  it("phần trả thêm là nửa lương giờ thường × giờ làm thêm", () => {
    const r = computeOvertime(base);
    // $40 × 0.5 × 250 giờ = $5,000; thuế 22% = $1,100.
    expect(r?.qualifiedCents).toBe(500_000);
    expect(r?.deductionCents).toBe(500_000);
    expect(r?.taxSavedCents).toBe(110_000);
  });

  it("trần $12,500, khai chung $25,000", () => {
    const big = { ...base, rateCents: 10_000, hoursPerWeek: 20, weeks: 52 };
    expect(computeOvertime(big)?.deductionCents).toBe(1_250_000);
    expect(computeOvertime({ ...big, status: "joint" })?.deductionCents).toBe(2_500_000);
  });

  it("giảm $100 mỗi $1,000 trọn vượt ngưỡng, làm tròn xuống (ví dụ của Schedule 1-A)", () => {
    const r = computeOvertime({ ...base, w2Cents: 1_500_000, magiCents: 160_000_00 });
    expect(r?.cappedCents).toBe(1_250_000);
    expect(r?.reductionCents).toBe(100_000);
    expect(r?.deductionCents).toBe(1_150_000);
    expect(phaseOutCents("single", 150_999_00)).toBe(0);
    expect(phaseOutCents("single", 151_000_00)).toBe(10_000);
    expect(phaseOutCents("joint", 310_500_00)).toBe(100_000);
  });

  it("vợ chồng khai riêng không được khấu trừ; thiếu số liệu thì chưa tính", () => {
    const r = computeOvertime({ ...base, status: "separate" });
    expect(r?.eligible).toBe(false);
    expect(r?.deductionCents).toBe(0);
    expect(computeOvertime({ ...base, rateCents: null })).toBeNull();
  });

  it("đọc tham số: bỏ ô sai, dấu $ và dấu phẩy được chấp nhận", () => {
    const input = parseOvertimeQuery({
      status: "joint",
      rate: "$32.50",
      magi: "1,000,000,000",
      bracket: "23",
      hours: "-3",
    });
    expect(input.status).toBe("joint");
    expect(input.rateCents).toBe(3_250);
    expect(input.magiCents).toBeNull();
    expect(input.bracket).toBeNull();
    expect(input.hoursPerWeek).toBeNull();
  });
});

describe("trang", () => {
  it("không tham số: trang index được, có link trong menu", async () => {
    const html = await page("/no-tax-on-overtime-calculator", { INDEXABLE: "true" });
    expect(html).toContain("<h1>No tax on overtime calculator</h1>");
    expect(html).toContain('<meta name="robots" content="index, follow">');
    expect(html).toContain('id="ot-faq-heading"');
    expect(html).toContain('"@type":"WebApplication"');
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('href="/no-tax-on-overtime-calculator"');
  });

  it("có tham số: hiện kết quả, noindex, giữ giá trị đã gõ", async () => {
    const html = await page(
      "/no-tax-on-overtime-calculator?status=single&rate=40&hours=5&weeks=50&magi=90000&bracket=22",
      { INDEXABLE: "true" },
    );
    expect(html).toContain("$5,000");
    expect(html).toContain("$1,100");
    expect(html).toContain('value="40"');
    expect(html).toContain('<meta name="robots" content="noindex, follow">');
  });

  it("tham số lạ bị chuyển về địa chỉ sạch", async () => {
    const res = await request("/no-tax-on-overtime-calculator?rate=40&utm_source=x", {
      redirect: "manual",
    });
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toContain("/no-tax-on-overtime-calculator?rate=40");
  });
});
