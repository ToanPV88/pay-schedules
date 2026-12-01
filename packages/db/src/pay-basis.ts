/**
 * Cách trả lương ở cấp dòng lương (D-166). Danh sách khớp bảng `pay_bases` của migration 0020.
 * Quy đổi sang năm chỉ làm khi có căn cứ và luôn kèm nhãn nói căn cứ là gì:
 * - kỳ cố định (weekly, biweekly, semimonthly, monthly): nhân số kỳ danh nghĩa;
 * - hourly, daily: chỉ khi tài liệu nêu số giờ/ngày (`conversion_*` + `conversion_note`);
 * - annual, stipend: không quy đổi.
 */

export type RatePayBasis =
  | "hourly"
  | "daily"
  | "weekly"
  | "biweekly"
  | "semimonthly"
  | "monthly"
  | "annual"
  | "stipend";

export interface RatePayBasisDef {
  code: RatePayBasis;
  label: string;
  /** Hậu tố hiện sau số tiền: "$35.00 / hour". */
  unit: string;
  periodsPerYear: number | null;
}

export const RATE_PAY_BASES: readonly RatePayBasisDef[] = [
  { code: "hourly", label: "Hourly", unit: "per hour", periodsPerYear: null },
  { code: "daily", label: "Daily", unit: "per day", periodsPerYear: null },
  { code: "weekly", label: "Weekly", unit: "per week", periodsPerYear: 52 },
  { code: "biweekly", label: "Biweekly", unit: "per pay period (2 weeks)", periodsPerYear: 26 },
  {
    code: "semimonthly",
    label: "Semimonthly",
    unit: "per pay period (twice a month)",
    periodsPerYear: 24,
  },
  { code: "monthly", label: "Monthly", unit: "per month", periodsPerYear: 12 },
  { code: "annual", label: "Annual", unit: "per year", periodsPerYear: 1 },
  { code: "stipend", label: "Stipend", unit: "stipend", periodsPerYear: null },
];

export function isRatePayBasis(value: string): value is RatePayBasis {
  return RATE_PAY_BASES.some((b) => b.code === value);
}

export function ratePayBasisDef(code: RatePayBasis): RatePayBasisDef {
  const def = RATE_PAY_BASES.find((b) => b.code === code);
  if (!def) {
    throw new Error(`unknown pay basis: ${code}`);
  }
  return def;
}

export type StipendPeriod = "year" | "month" | "pay_period" | "one_time" | "other";

export interface RateForConversion {
  payBasis: RatePayBasis;
  amountCents: number | null;
  conversionHoursPerYear: number | null;
  conversionDaysPerYear: number | null;
  conversionNote: string | null;
}

export interface AnnualEquivalent {
  cents: number;
  /** Căn cứ quy đổi, hiện nguyên văn cho người đọc. */
  basis: string;
  /** "document": số giờ/ngày do tài liệu nêu; "convention": số kỳ danh nghĩa của cách trả. */
  source: "document" | "convention";
}

/** Giá trị theo năm tương đương, hoặc null khi không có căn cứ (không đoán số giờ). */
export function annualEquivalent(rate: RateForConversion): AnnualEquivalent | null {
  if (rate.amountCents === null || rate.amountCents <= 0) {
    return null;
  }
  const def = ratePayBasisDef(rate.payBasis);
  if (rate.payBasis === "annual" || rate.payBasis === "stipend") {
    return null;
  }
  if (def.periodsPerYear !== null) {
    return {
      cents: Math.round(rate.amountCents * def.periodsPerYear),
      basis: `${def.periodsPerYear} pay periods a year`,
      source: "convention",
    };
  }
  if (rate.payBasis === "hourly" && rate.conversionHoursPerYear !== null) {
    return {
      cents: Math.round(rate.amountCents * rate.conversionHoursPerYear),
      basis: rate.conversionNote ?? `${rate.conversionHoursPerYear} hours a year`,
      source: "document",
    };
  }
  if (rate.payBasis === "daily" && rate.conversionDaysPerYear !== null) {
    return {
      cents: Math.round(rate.amountCents * rate.conversionDaysPerYear),
      basis: rate.conversionNote ?? `${rate.conversionDaysPerYear} days a year`,
      source: "document",
    };
  }
  return null;
}
