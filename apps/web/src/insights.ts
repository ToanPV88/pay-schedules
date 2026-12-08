/**
 * Tính số liệu cho trang Insights (D-136) từ mốc lương của các học khu có bảng trên site. Chỉ là
 * thống kê của các học khu site đã có, không phải mẫu đại diện của cả nước; trang ghi rõ điều này.
 */
import type { SummaryChange, SummaryEntry } from "@pay-schedules/db";
import { type Distribution, distribution, SIX_FIGURES_CENTS } from "./guides";

/** Bang cần ít nhất chừng này học khu có số mới hiện trong bảng theo bang. */
export const MIN_STATE_DISTRICTS = 5;
export const TOP_RAISES = 10;

export function median(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1
    ? (s[mid] as number)
    : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
}

function present(values: (number | null)[]): number[] {
  return values.filter((v): v is number => v !== null && v > 0);
}

export interface StateInsight {
  code: string;
  slug: string;
  name: string;
  districts: number;
  medianStartCents: number | null;
  medianMaxCents: number | null;
}

export interface Raise {
  change: SummaryChange;
  /** Phần trăm tăng lương khởi điểm so với năm trước, vd. 3.5. */
  startPct: number;
}

export interface Insights {
  districts: number;
  /** Năm học gặp nhiều nhất trong các bảng mới nhất. */
  commonYear: string | null;
  medianStartCents: number | null;
  medianMa10Cents: number | null;
  medianMaxCents: number | null;
  /** Phân bố phân vị toàn site cho ba mốc lương (D-191). */
  startDist: Distribution | null;
  ma10Dist: Distribution | null;
  maxDist: Distribution | null;
  /** Số học khu đạt từ $100.000 trở lên ở đỉnh bảng và tổng số học khu có mốc đỉnh bảng. */
  sixFigureDistricts: number;
  sixFigureBase: number;
  /** Trung vị của (mức tối đa ÷ lương khởi điểm) từng học khu. */
  careerMultiple: number | null;
  states: StateInsight[];
  /** Học khu có hai năm học liền nhau và có lương khởi điểm cả hai năm. */
  compared: number;
  raisedShare: number | null;
  medianStartPct: number | null;
  medianMaxPct: number | null;
  topRaises: Raise[];
}

function pct(now: number, before: number): number {
  return ((now - before) / before) * 100;
}

function consecutive(latest: string, previous: string): boolean {
  return Number(latest.slice(0, 4)) - Number(previous.slice(0, 4)) === 1;
}

export function computeInsights(entries: SummaryEntry[], changes: SummaryChange[]): Insights {
  const withData = entries.filter(
    (e) => e.startBaCents !== null || e.maStep10Cents !== null || e.maxSalaryCents !== null,
  );
  const years = new Map<string, number>();
  for (const e of withData) {
    if (e.schoolYear) {
      years.set(e.schoolYear, (years.get(e.schoolYear) ?? 0) + 1);
    }
  }
  const commonYear =
    [...years.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] ?? null;

  const startVals = present(withData.map((e) => e.startBaCents));
  const ma10Vals = present(withData.map((e) => e.maStep10Cents));
  const maxVals = present(withData.map((e) => e.maxSalaryCents));
  const sixFigureDistricts = maxVals.filter((v) => v >= SIX_FIGURES_CENTS).length;

  const multiples = withData
    .filter((e) => (e.startBaCents ?? 0) > 0 && (e.maxSalaryCents ?? 0) > 0)
    .map((e) => (e.maxSalaryCents as number) / (e.startBaCents as number));

  const byState = new Map<string, SummaryEntry[]>();
  for (const e of withData) {
    const list = byState.get(e.stateCode) ?? [];
    list.push(e);
    byState.set(e.stateCode, list);
  }
  const states: StateInsight[] = [];
  for (const [code, list] of byState) {
    if (list.length < MIN_STATE_DISTRICTS) {
      continue;
    }
    const first = list[0] as SummaryEntry;
    states.push({
      code,
      slug: first.stateSlug,
      name: first.stateName,
      districts: list.length,
      medianStartCents: median(present(list.map((e) => e.startBaCents))),
      medianMaxCents: median(present(list.map((e) => e.maxSalaryCents))),
    });
  }
  states.sort((a, b) => a.name.localeCompare(b.name));

  const yearly = changes.filter((c) => consecutive(c.latestYear, c.previousYear));
  const startPairs = yearly.filter(
    (c) => (c.startCents ?? 0) > 0 && (c.previousStartCents ?? 0) > 0,
  );
  const startPcts = startPairs.map((c) =>
    pct(c.startCents as number, c.previousStartCents as number),
  );
  const maxPcts = yearly
    .filter((c) => (c.maxCents ?? 0) > 0 && (c.previousMaxCents ?? 0) > 0)
    .map((c) => pct(c.maxCents as number, c.previousMaxCents as number));
  const topRaises = startPairs
    .map((change, i) => ({ change, startPct: startPcts[i] as number }))
    .filter((r) => r.startPct > 0)
    .sort((a, b) => b.startPct - a.startPct || a.change.name.localeCompare(b.change.name))
    .slice(0, TOP_RAISES);

  return {
    districts: withData.length,
    commonYear,
    medianStartCents: median(startVals),
    medianMa10Cents: median(ma10Vals),
    medianMaxCents: median(maxVals),
    startDist: distribution(startVals),
    ma10Dist: distribution(ma10Vals),
    maxDist: distribution(maxVals),
    sixFigureDistricts,
    sixFigureBase: maxVals.length,
    careerMultiple: median(multiples),
    states,
    compared: startPairs.length,
    raisedShare: startPcts.length ? startPcts.filter((p) => p > 0).length / startPcts.length : null,
    medianStartPct: median(startPcts),
    medianMaxPct: median(maxPcts),
    topRaises,
  };
}
