/**
 * "Key facts" trên trang học khu (D-174): vài câu chọn từ dữ liệu của chính học khu, để mỗi trang
 * có nội dung riêng thay vì cùng một khuôn chỉ đổi số. Mỗi câu chỉ xuất hiện khi đủ số liệu, và mọi
 * con số lấy thẳng từ ô của bảng, mốc tóm tắt, học khu lân cận hoặc lịch sử các năm.
 */
import type { Neighbor, PayOverview, Schedule, Summary, YearHistory } from "@pay-schedules/db";
import { formatCents, schoolYearLabel } from "./format";
import { median } from "./insights";

export interface FactInput {
  districtName: string;
  year: string;
  latestYear: string;
  schedules: Schedule[];
  summary: Summary | null;
  neighbors: Neighbor[];
  history: YearHistory[];
  stateName?: string;
  statePay?: PayOverview | null;
}

/** Mốc lương xét theo thứ tự giảm dần; chọn mốc cao nhất mà bảng đạt được. */
const MILESTONES_CENTS = [10_000_000, 7_500_000, 6_000_000];
/** Cần ít nhất chừng này học khu lân cận có số mới so sánh. */
export const MIN_NEIGHBORS = 3;

function amount(schedule: Schedule, step: number, lane: number): number | null {
  return schedule.cells[step]?.[lane]?.amountCents ?? null;
}

function stepLabel(schedule: Schedule, index: number): string {
  return schedule.steps[index]?.labelRaw || String(index + 1);
}

function laneLabel(schedule: Schedule, index: number): string {
  const lane = schedule.lanes[index];
  return lane ? lane.labelRaw || lane.laneNormalized || `column ${index + 1}` : "";
}

function pct(now: number, before: number): string {
  const v = ((now - before) / before) * 100;
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}

/** Bảng chính: bảng năm có nhiều ô nhất trong các bảng tính theo năm. */
export function mainSchedule(schedules: Schedule[]): Schedule | null {
  const annual = schedules.filter((s) => s.payBasis === "annual");
  let best: Schedule | null = null;
  let bestCells = -1;
  for (const s of annual) {
    const cells = s.cells.flat().filter((c) => (c?.amountCents ?? 0) > 0).length;
    if (cells > bestCells) {
      best = s;
      bestCells = cells;
    }
  }
  return best;
}

/** Phần trăm chênh so với trung vị của bang ở ba mốc (bang cần từ 5 học khu). */
export function statePctFact(summary: Summary, pay: PayOverview, state: string): string | null {
  const parts: string[] = [];
  const add = (label: string, own: number | null, m: PayOverview["start"]) => {
    if (own === null || own <= 0 || m.cents === null || m.cents <= 0 || m.districts < 5) {
      return;
    }
    const d = ((own - m.cents) / m.cents) * 100;
    parts.push(
      Math.abs(d) < 0.5
        ? `${label} matches the ${state} median`
        : `${label} is ${Math.abs(d).toFixed(1)}% ${d > 0 ? "above" : "below"} the ${state} median`,
    );
  };
  add("starting pay", summary.startBaCents, pay.start);
  add("master’s pay at step 10", summary.maStep10Cents, pay.maStep10);
  add("the top of the scale", summary.maxSalaryCents, pay.max);
  if (parts.length === 0) {
    return null;
  }
  const text = parts.join(", ");
  return `Compared with other ${state} districts on this site, ${text}.`;
}

/** Bậc 10 (hoặc bậc cuối chung nếu ngắn hơn): chênh lệch cột MA so với cột BA. */
export function mastersFact(s: Schedule): string | null {
  const ba = s.lanes.findIndex((l) => l.laneNormalized === "BA");
  const ma = s.lanes.findIndex((l) => l.laneNormalized === "MA");
  if (ba < 0 || ma < 0) {
    return null;
  }
  for (let step = Math.min(9, s.steps.length - 1); step >= 0; step--) {
    const b = amount(s, step, ba);
    const m = amount(s, step, ma);
    if (b !== null && m !== null && b > 0 && m > b) {
      return `At step ${stepLabel(s, step)}, a master’s degree (${laneLabel(s, ma)}) pays ${formatCents(m - b)} a year more than a bachelor’s (${laneLabel(s, ba)}): ${formatCents(m)} against ${formatCents(b)}.`;
    }
  }
  return null;
}

/** Bậc sớm nhất mà một cột nào đó đạt mốc lương cao nhất bảng chạm tới. */
export function milestoneFact(s: Schedule): string | null {
  let top = 0;
  for (const row of s.cells) {
    for (const c of row) {
      top = Math.max(top, c?.amountCents ?? 0);
    }
  }
  const milestone = MILESTONES_CENTS.find((m) => top >= m);
  if (milestone === undefined) {
    return null;
  }
  for (let step = 0; step < s.steps.length; step++) {
    for (let lane = 0; lane < Math.max(1, s.lanes.length); lane++) {
      const v = amount(s, step, lane);
      if (v !== null && v >= milestone) {
        const where = s.lanes.length > 0 ? ` in the ${laneLabel(s, lane)} column` : "";
        const years = s.steps[step]?.yearsExperience;
        const exp =
          years === null || years === undefined
            ? ""
            : ` (${years} ${years === 1 ? "year" : "years"} of experience)`;
        const lowest = step === 0 ? " on its first step" : ` at step ${stepLabel(s, step)}${exp}`;
        return `Pay first reaches ${formatCents(milestone)}${lowest}${where}.`;
      }
    }
  }
  return null;
}

/** Lương khởi điểm chia cho số ngày hợp đồng. */
export function dailyFact(s: Schedule, startCents: number | null): string | null {
  if (!s.contractDays || s.contractDays < 100 || !startCents) {
    return null;
  }
  const daily = Math.round(startCents / s.contractDays);
  return `With ${s.contractDays} contract days, starting pay works out to about ${formatCents(Math.round(daily / 100) * 100)} per working day.`;
}

/** Vị trí so với các học khu lân cận đang hiện trên trang. */
export function neighborFact(summary: Summary, neighbors: Neighbor[], name: string): string | null {
  const facts: string[] = [];
  const check = (
    label: string,
    own: number | null,
    pick: (n: Summary) => number | null,
  ): string | null => {
    const others = neighbors.map((n) => pick(n.summary)).filter((v): v is number => (v ?? 0) > 0);
    if (own === null || own <= 0 || others.length < MIN_NEIGHBORS) {
      return null;
    }
    const n = others.length;
    if (own > Math.max(...others)) {
      return `${name} has the highest ${label} of the ${n} nearby districts listed below`;
    }
    if (own < Math.min(...others)) {
      return `${name} has the lowest ${label} of the ${n} nearby districts listed below`;
    }
    const mid = median(others) as number;
    const diff = own - mid;
    if (Math.abs(diff) < 50_000) {
      return `its ${label} is close to the median of the ${n} nearby districts listed below (${formatCents(Math.round(mid / 100) * 100)})`;
    }
    return `its ${label} is ${formatCents(Math.abs(Math.round(diff / 100) * 100))} ${diff > 0 ? "above" : "below"} the median of the ${n} nearby districts listed below`;
  };
  const start = check("starting pay", summary.startBaCents, (s) => s.startBaCents);
  const top = check("top of the scale", summary.maxSalaryCents, (s) => s.maxSalaryCents);
  if (start) {
    facts.push(start);
  }
  if (top) {
    facts.push(top);
  }
  if (facts.length === 0) {
    return null;
  }
  const text = facts.join("; ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function consecutive(a: string, b: string): boolean {
  return Number(a.slice(0, 4)) - Number(b.slice(0, 4)) === 1;
}

/** Thay đổi lương thấp nhất và cao nhất của năm đang xem so với năm liền trước. */
export function changeFact(year: string, history: YearHistory[]): string | null {
  const current = history.find((h) => h.schoolYear === year);
  const previous = history.find((h) => consecutive(year, h.schoolYear));
  if (!current || !previous) {
    return null;
  }
  const parts: string[] = [];
  if ((current.minCents ?? 0) > 0 && (previous.minCents ?? 0) > 0) {
    const now = current.minCents as number;
    const before = previous.minCents as number;
    parts.push(
      now === before
        ? `the lowest salary stayed at ${formatCents(now)}`
        : `the lowest salary went from ${formatCents(before)} to ${formatCents(now)} (${pct(now, before)})`,
    );
  }
  if ((current.maxCents ?? 0) > 0 && (previous.maxCents ?? 0) > 0) {
    const now = current.maxCents as number;
    const before = previous.maxCents as number;
    parts.push(
      now === before
        ? `the highest stayed at ${formatCents(now)}`
        : `the highest from ${formatCents(before)} to ${formatCents(now)} (${pct(now, before)})`,
    );
  }
  if (parts.length === 0) {
    return null;
  }
  return `From ${schoolYearLabel(previous.schoolYear)} to ${schoolYearLabel(year)}, ${parts.join(", and ")}.`;
}

/** Số cột và bậc, với nhãn cột đầu và cuối như tài liệu ghi. */
export function shapeFact(s: Schedule, count: number): string | null {
  if (s.steps.length < 2) {
    return null;
  }
  const lanes =
    s.lanes.length > 1
      ? ` and ${s.lanes.length} education columns, from “${laneLabel(s, 0)}” to “${laneLabel(s, s.lanes.length - 1)}”`
      : "";
  const others =
    count > 1 ? ` The district publishes ${count} teacher schedules for this school year.` : "";
  return `The main schedule has ${s.steps.length} steps${lanes}.${others}`;
}

export function keyFacts(input: FactInput): string[] {
  const s = mainSchedule(input.schedules);
  if (!s) {
    return [];
  }
  const facts: (string | null)[] = [];
  const latest = input.year === input.latestYear;
  if (latest && input.summary && input.summary.schoolYear === input.year) {
    if (input.statePay && input.stateName) {
      facts.push(statePctFact(input.summary, input.statePay, input.stateName));
    }
    facts.push(neighborFact(input.summary, input.neighbors, input.districtName));
  }
  facts.push(milestoneFact(s));
  facts.push(mastersFact(s));
  facts.push(changeFact(input.year, input.history));
  const start =
    input.summary && input.summary.schoolYear === input.year ? input.summary.startBaCents : null;
  facts.push(dailyFact(s, start));
  facts.push(shapeFact(s, input.schedules.length));
  return facts.filter((f): f is string => f !== null);
}

/** Dưới chừng này ô có số thì bảng được coi là mỏng (D-178). */
export const THIN_MIN_CELLS = 8;

/**
 * Trang học khu quá mỏng để index (D-178, chỉ áp dụng khi bật THIN_NOINDEX): không có bảng tính
 * theo năm, hoặc mọi bảng của năm cộng lại có ít hơn THIN_MIN_CELLS ô có số.
 */
export function thinDistrictPage(schedules: Schedule[]): boolean {
  if (!schedules.some((s) => s.payBasis === "annual")) {
    return true;
  }
  const cells = schedules
    .flatMap((s) => s.cells.flat())
    .filter((c) => (c?.amountCents ?? 0) > 0).length;
  return cells < THIN_MIN_CELLS;
}
