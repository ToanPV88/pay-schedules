/**
 * Khấu trừ "No tax on overtime" (26 U.S.C. § 225, Schedule 1-A Phần III), các năm thuế 2025–2028.
 *
 * Phần được khấu trừ chỉ là phần trả thêm FLSA bắt buộc: một nửa lương giờ thường cho mỗi giờ quá 40
 * giờ một tuần, kể cả khi chủ trả gấp đôi. Trần $12,500 ($25,000 khai chung), giảm $100 cho mỗi
 * $1,000 trọn MAGI vượt $150,000 ($300,000 khai chung), làm tròn xuống (Schedule 1-A dòng 25).
 * Vợ chồng khai riêng không được khấu trừ. Khấu trừ chỉ giảm thuế thu nhập liên bang, không giảm
 * Social Security, Medicare hay thuế bang. Mọi số tiền tính bằng cent.
 */

export type FilingStatus = "single" | "hoh" | "joint" | "separate";

export const FILING_STATUSES: readonly { value: FilingStatus; label: string }[] = [
  { value: "single", label: "Single" },
  { value: "hoh", label: "Head of household" },
  { value: "joint", label: "Married filing jointly" },
  { value: "separate", label: "Married filing separately" },
];

/** Thuế suất biên liên bang (phần trăm). */
export const BRACKETS: readonly number[] = [10, 12, 22, 24, 32, 35, 37];

export const FIRST_TAX_YEAR = 2025;
export const LAST_TAX_YEAR = 2028;

const CAP_CENTS = { single: 1_250_000, joint: 2_500_000 };
const THRESHOLD_CENTS = { single: 15_000_000, joint: 30_000_000 };
const STEP_CENTS = 100_000; // mỗi $1,000 trọn
const REDUCTION_PER_STEP_CENTS = 10_000; // giảm $100

export interface OvertimeInput {
  status: FilingStatus;
  /** Lương giờ thường (regular rate), cent. */
  rateCents: number | null;
  /** Giờ quá 40 giờ/tuần, trung bình mỗi tuần có làm thêm. */
  hoursPerWeek: number | null;
  weeks: number | null;
  /** Số ở W-2 ô 12 mã TT (từ năm thuế 2026), cent: có thì dùng thay cho ước tính. */
  w2Cents: number | null;
  /** MAGI ước tính, cent. */
  magiCents: number | null;
  /** Thuế suất biên liên bang, phần trăm. */
  bracket: number | null;
}

export interface OvertimeResult {
  eligible: boolean;
  /** Phần trả thêm đủ điều kiện (trước trần). */
  qualifiedCents: number;
  /** "w2" khi lấy từ ô 12 mã TT, "estimate" khi tính từ lương giờ và số giờ. */
  basis: "w2" | "estimate";
  capCents: number;
  cappedCents: number;
  reductionCents: number;
  deductionCents: number;
  /** Thuế thu nhập liên bang giảm ước tính; null khi chưa chọn thuế suất. */
  taxSavedCents: number | null;
}

function joint(status: FilingStatus): boolean {
  return status === "joint";
}

/** Phần trả thêm FLSA: nửa lương giờ thường × giờ làm thêm. */
export function premiumCents(rateCents: number, hours: number): number {
  return Math.round((rateCents * hours) / 2);
}

/** Mức giảm theo MAGI: $100 cho mỗi $1,000 trọn vượt ngưỡng. */
export function phaseOutCents(status: FilingStatus, magiCents: number): number {
  const threshold = joint(status) ? THRESHOLD_CENTS.joint : THRESHOLD_CENTS.single;
  const excess = magiCents - threshold;
  if (excess <= 0) {
    return 0;
  }
  return Math.floor(excess / STEP_CENTS) * REDUCTION_PER_STEP_CENTS;
}

export function computeOvertime(input: OvertimeInput): OvertimeResult | null {
  let qualified: number;
  let basis: OvertimeResult["basis"];
  if (input.w2Cents !== null) {
    qualified = input.w2Cents;
    basis = "w2";
  } else if (input.rateCents !== null && input.hoursPerWeek !== null && input.weeks !== null) {
    qualified = premiumCents(input.rateCents, input.hoursPerWeek * input.weeks);
    basis = "estimate";
  } else {
    return null;
  }
  const eligible = input.status !== "separate";
  const cap = joint(input.status) ? CAP_CENTS.joint : CAP_CENTS.single;
  const capped = eligible ? Math.min(qualified, cap) : 0;
  const reduction = eligible ? phaseOutCents(input.status, input.magiCents ?? 0) : 0;
  const deduction = Math.max(0, capped - reduction);
  const taxSaved = input.bracket === null ? null : Math.round((deduction * input.bracket) / 100);
  return {
    eligible,
    qualifiedCents: qualified,
    basis,
    capCents: cap,
    cappedCents: capped,
    reductionCents: Math.min(reduction, capped),
    deductionCents: deduction,
    taxSavedCents: taxSaved,
  };
}

// ---------------------------------------------------------------- đọc tham số

function number(raw: string | undefined, max: number): number | null {
  if (raw === undefined) {
    return null;
  }
  const text = raw.replaceAll(/[$,\s]/g, "");
  if (text === "" || !/^\d+(\.\d+)?$/.test(text)) {
    return null;
  }
  const value = Number(text);
  return Number.isFinite(value) && value <= max ? value : null;
}

function dollarsToCents(raw: string | undefined, max: number): number | null {
  const value = number(raw, max);
  return value === null ? null : Math.round(value * 100);
}

/** Tham số trang → dữ liệu vào; ô sai hoặc quá lớn coi như bỏ trống. */
export function parseOvertimeQuery(query: Record<string, string | undefined>): OvertimeInput {
  const status = FILING_STATUSES.find((s) => s.value === query.status)?.value ?? "single";
  const bracket = number(query.bracket, 100);
  return {
    status,
    rateCents: dollarsToCents(query.rate, 1_000),
    hoursPerWeek: number(query.hours, 100),
    weeks: number(query.weeks, 53),
    w2Cents: dollarsToCents(query.tt, 1_000_000),
    magiCents: dollarsToCents(query.magi, 100_000_000),
    bracket: bracket !== null && BRACKETS.includes(bracket) ? bracket : null,
  };
}

export const OVERTIME_PARAMS = ["status", "rate", "hours", "weeks", "tt", "magi", "bracket"];
