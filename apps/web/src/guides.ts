/**
 * Số liệu cho mục Guides (D-173). Mọi con số trong bài hướng dẫn tính lúc render từ mốc lương của
 * các học khu có bảng trên site (latestSummaries, listSummaryChanges), không gõ tay vào bài.
 */
import type { SummaryChange, SummaryEntry } from "@pay-schedules/db";
import { median } from "./insights";

/** Bang cần ít nhất chừng này học khu mới được xếp hạng trong bài (giống trang Insights). */
export const GUIDE_MIN_STATE = 5;
/** Mốc lương sáu con số, tính bằng cent. */
export const SIX_FIGURES_CENTS = 10_000_000;

export interface Distribution {
  count: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  min: number;
  max: number;
}

/** Phân vị nội suy tuyến tính trên dãy đã sắp xếp tăng dần (p trong [0, 1]). */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) {
    return Number.NaN;
  }
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] as number;
  const b = sorted[hi] as number;
  return a + (b - a) * (pos - lo);
}

export function distribution(values: number[]): Distribution | null {
  const s = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (s.length === 0) {
    return null;
  }
  return {
    count: s.length,
    p10: percentile(s, 0.1),
    p25: percentile(s, 0.25),
    p50: percentile(s, 0.5),
    p75: percentile(s, 0.75),
    p90: percentile(s, 0.9),
    min: s[0] as number,
    max: s[s.length - 1] as number,
  };
}

export interface GuideState {
  code: string;
  slug: string;
  name: string;
  districts: number;
  medianStart: number | null;
  medianMa10: number | null;
  medianMax: number | null;
  /** Trung vị (mức tối đa ÷ lương khởi điểm) của các học khu trong bang. */
  careerMultiple: number | null;
  /** Tỷ lệ học khu có mức tối đa từ 100.000 USD, trên số học khu có mức tối đa. */
  sixFigureShare: number | null;
}

export interface GuideRaises {
  compared: number;
  raisedShare: number | null;
  flatShare: number | null;
  medianStartPct: number | null;
  medianMaxPct: number | null;
  /** Học khu tăng lương khởi điểm từ 5% trở lên. */
  bigRaises: number;
}

export interface GuideData {
  districts: number;
  commonYear: string | null;
  start: Distribution | null;
  ma10: Distribution | null;
  max: Distribution | null;
  careerMultiple: Distribution | null;
  /** Trung vị (bậc 10 thạc sĩ ÷ khởi điểm cử nhân) của học khu có cả hai mốc. */
  ma10Multiple: number | null;
  sixFigureDistricts: number;
  sixFigureBase: number;
  states: GuideState[];
  largest: SummaryEntry[];
  topStart: SummaryEntry[];
  topMax: SummaryEntry[];
  raises: GuideRaises;
}

function positive(values: (number | null)[]): number[] {
  return values.filter((v): v is number => v !== null && v > 0);
}

function ratios(entries: SummaryEntry[], top: (e: SummaryEntry) => number | null): number[] {
  return entries
    .filter((e) => (e.startBaCents ?? 0) > 0 && (top(e) ?? 0) > 0)
    .map((e) => (top(e) as number) / (e.startBaCents as number));
}

function share(part: number, whole: number): number | null {
  return whole === 0 ? null : part / whole;
}

function stateRow(list: SummaryEntry[]): GuideState {
  const first = list[0] as SummaryEntry;
  const maxes = positive(list.map((e) => e.maxSalaryCents));
  return {
    code: first.stateCode,
    slug: first.stateSlug,
    name: first.stateName,
    districts: list.length,
    medianStart: median(positive(list.map((e) => e.startBaCents))),
    medianMa10: median(positive(list.map((e) => e.maStep10Cents))),
    medianMax: median(maxes),
    careerMultiple: median(ratios(list, (e) => e.maxSalaryCents)),
    sixFigureShare: share(maxes.filter((v) => v >= SIX_FIGURES_CENTS).length, maxes.length),
  };
}

function consecutive(latest: string, previous: string): boolean {
  return Number(latest.slice(0, 4)) - Number(previous.slice(0, 4)) === 1;
}

function raisesOf(changes: SummaryChange[]): GuideRaises {
  const yearly = changes.filter((c) => consecutive(c.latestYear, c.previousYear));
  const startPcts = yearly
    .filter((c) => (c.startCents ?? 0) > 0 && (c.previousStartCents ?? 0) > 0)
    .map(
      (c) =>
        (((c.startCents as number) - (c.previousStartCents as number)) /
          (c.previousStartCents as number)) *
        100,
    );
  const maxPcts = yearly
    .filter((c) => (c.maxCents ?? 0) > 0 && (c.previousMaxCents ?? 0) > 0)
    .map(
      (c) =>
        (((c.maxCents as number) - (c.previousMaxCents as number)) /
          (c.previousMaxCents as number)) *
        100,
    );
  return {
    compared: startPcts.length,
    raisedShare: share(startPcts.filter((p) => p > 0).length, startPcts.length),
    flatShare: share(startPcts.filter((p) => p === 0).length, startPcts.length),
    medianStartPct: median(startPcts),
    medianMaxPct: median(maxPcts),
    bigRaises: startPcts.filter((p) => p >= 5).length,
  };
}

function byDesc(pick: (e: SummaryEntry) => number | null) {
  return (a: SummaryEntry, b: SummaryEntry) =>
    (pick(b) ?? 0) - (pick(a) ?? 0) || a.name.localeCompare(b.name);
}

export function computeGuideData(
  entries: SummaryEntry[],
  changes: SummaryChange[],
  limit = 15,
): GuideData {
  const withData = entries.filter(
    (e) => e.startBaCents !== null || e.maStep10Cents !== null || e.maxSalaryCents !== null,
  );
  const years = new Map<string, number>();
  for (const e of withData) {
    years.set(e.schoolYear, (years.get(e.schoolYear) ?? 0) + 1);
  }
  const commonYear =
    [...years.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] ?? null;

  const byState = new Map<string, SummaryEntry[]>();
  for (const e of withData) {
    const list = byState.get(e.stateCode) ?? [];
    list.push(e);
    byState.set(e.stateCode, list);
  }
  const states = [...byState.values()]
    .filter((list) => list.length >= GUIDE_MIN_STATE)
    .map(stateRow)
    .sort((a, b) => a.name.localeCompare(b.name));

  const maxes = positive(withData.map((e) => e.maxSalaryCents));
  return {
    districts: withData.length,
    commonYear,
    start: distribution(positive(withData.map((e) => e.startBaCents))),
    ma10: distribution(positive(withData.map((e) => e.maStep10Cents))),
    max: distribution(maxes),
    careerMultiple: distribution(ratios(withData, (e) => e.maxSalaryCents)),
    ma10Multiple: median(ratios(withData, (e) => e.maStep10Cents)),
    sixFigureDistricts: maxes.filter((v) => v >= SIX_FIGURES_CENTS).length,
    sixFigureBase: maxes.length,
    states,
    largest: withData
      .filter((e) => (e.enrollment ?? 0) > 0)
      .sort(byDesc((e) => e.enrollment))
      .slice(0, limit),
    topStart: withData
      .filter((e) => (e.startBaCents ?? 0) > 0)
      .sort(byDesc((e) => e.startBaCents))
      .slice(0, limit),
    topMax: withData
      .filter((e) => (e.maxSalaryCents ?? 0) > 0)
      .sort(byDesc((e) => e.maxSalaryCents))
      .slice(0, limit),
    raises: raisesOf(changes),
  };
}

/** Bang xếp theo một mốc, giảm dần; bang không có mốc đó bị bỏ. */
export function statesBy(
  states: GuideState[],
  pick: (s: GuideState) => number | null,
): GuideState[] {
  return states
    .filter((s) => (pick(s) ?? 0) > 0)
    .sort((a, b) => (pick(b) ?? 0) - (pick(a) ?? 0) || a.name.localeCompare(b.name));
}
