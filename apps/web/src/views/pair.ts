/**
 * Phần "đối đầu" của trang so sánh hai học khu (D-118, D-191): bảng ba mốc lương, hạng trong bang,
 * số học sinh, biểu đồ khoảng lương khởi điểm → đỉnh bảng, chênh lệch tích lũy 5/10 năm và câu tóm
 * tắt sinh từ số liệu.
 */
import type { Schedule, SummaryEntry } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { formatCents, schoolYearLabel } from "../format";
import { pairPath } from "../pairs";
import { type Milestone, ordinal, rankOf } from "../ranks";
import { jsonForScript } from "./faq";
import { careerSpreadChart } from "./guide-chart";
import { guidePath } from "./guide-helpers";
import { guideBySlug } from "./guides";
import type { Html } from "./layout";
import { districtPath } from "./parts";
import { MILESTONE_INFO } from "./rankings";

/** Ô đầu tiên dương trong cột khởi điểm (ưu tiên BA, rơi về cột 0 cho bảng 1 cột như Texas). */
function firstEntryCellCents(schedule: Schedule | null | undefined): number | null {
  if (!schedule || schedule.payBasis !== "annual") {
    return null;
  }
  const lane = entryLaneIndex(schedule);
  if (!lane) {
    return null;
  }
  for (let i = 0; i < schedule.steps.length; i++) {
    const amt = schedule.cells[i]?.[lane.index]?.amountCents ?? null;
    if (amt !== null && amt > 0) {
      return amt;
    }
  }
  return null;
}

function value(e: SummaryEntry, m: Milestone, schedule?: Schedule | null): number | null {
  if (m === "start") {
    return e.startBaCents ?? firstEntryCellCents(schedule);
  }
  return m === "ma10" ? e.maStep10Cents : e.maxSalaryCents;
}

function diffCell(a: number | null, b: number | null, nameA: string, nameB: string): Html {
  if (a === null || b === null) {
    return html`<td class="empty">—</td>`;
  }
  const d = a - b;
  if (Math.abs(d) < 100) {
    return html`<td>About the same</td>`;
  }
  return html`<td>${formatCents(Math.abs(d))} more in ${d > 0 ? nameA : nameB}</td>`;
}

/** Câu tóm tắt: chênh lệch lương khởi điểm và mức tối đa. */
export function pairSummary(
  a: SummaryEntry,
  b: SummaryEntry,
  schedules?: [Schedule | null, Schedule | null],
): string {
  const parts: string[] = [];
  for (const m of ["start", "max"] as const) {
    const va = value(a, m, schedules?.[0]);
    const vb = value(b, m, schedules?.[1]);
    if (va === null || vb === null) {
      continue;
    }
    const label =
      m === "start"
        ? "Starting pay"
        : parts.length > 0
          ? "the top of the scale"
          : "The top of the scale";
    const d = va - vb;
    if (Math.abs(d) < 100) {
      parts.push(`${label} is about the same (${formatCents(va)})`);
    } else {
      const higher = d > 0 ? a.name : b.name;
      parts.push(
        `${label} is ${formatCents(Math.abs(d))} higher in ${higher} (${formatCents(va)} vs ${formatCents(vb)})`,
      );
    }
  }
  return parts.length > 0 ? `${parts.join("; ")}.` : "";
}

/** Chọn cột đầu vào (ưu tiên cột chuẩn `BA`, nếu không có thì cột đầu tiên có số). */
function entryLaneIndex(schedule: Schedule): { index: number; label: string } | null {
  if (schedule.payBasis !== "annual" || schedule.steps.length === 0) {
    return null;
  }
  const ba = schedule.lanes.findIndex((l) => l.laneNormalized === "BA");
  if (ba >= 0) {
    return { index: ba, label: schedule.lanes[ba]?.labelRaw || "BA" };
  }
  if (schedule.lanes.length > 0) {
    return { index: 0, label: schedule.lanes[0]?.labelRaw || "Lane 1" };
  }
  return { index: 0, label: "Base lane" };
}

/**
 * Cộng dồn lương `years` năm đầu theo bậc trong một cột cố định của bảng lương (giữ nguyên bậc
 * đỉnh nếu bảng ít bậc hơn số năm). Chỉ tính khi đủ dữ liệu không có ô trống.
 */
function cumulativePay(schedule: Schedule, laneIndex: number, years: number): number | null {
  const col: number[] = [];
  for (let i = 0; i < schedule.steps.length; i++) {
    const amt = schedule.cells[i]?.[laneIndex]?.amountCents ?? null;
    if (amt !== null && amt > 0) {
      col.push(amt);
    }
  }
  if (col.length < 3) {
    return null;
  }
  let total = 0;
  for (let y = 0; y < years; y++) {
    total += col[Math.min(y, col.length - 1)] as number;
  }
  return total;
}

function multiYearAnalysis(
  a: SummaryEntry,
  b: SummaryEntry,
  schedA: Schedule | null,
  schedB: Schedule | null,
): Html {
  if (!schedA || !schedB) {
    return html``;
  }
  const laneA = entryLaneIndex(schedA);
  const laneB = entryLaneIndex(schedB);
  const notes: Html[] = [];
  if (laneA && laneB) {
    const fiveA = cumulativePay(schedA, laneA.index, 5);
    const fiveB = cumulativePay(schedB, laneB.index, 5);
    const tenA = cumulativePay(schedA, laneA.index, 10);
    const tenB = cumulativePay(schedB, laneB.index, 10);
    if (fiveA !== null && fiveB !== null && tenA !== null && tenB !== null) {
      const d5 = fiveA - fiveB;
      const d10 = tenA - tenB;
      const leader5 = d5 > 0 ? a.name : b.name;
      const leader10 = d10 > 0 ? a.name : b.name;
      const sum5 =
        Math.abs(d5) < 100
          ? html`virtually tied over 5 years (${formatCents(fiveA)} vs. ${formatCents(fiveB)})`
          : html`<strong>${formatCents(Math.abs(d5))} higher in ${leader5}</strong> over the first 5 steps (${formatCents(fiveA)} vs. ${formatCents(fiveB)})`;
      const sum10 =
        Math.abs(d10) < 100
          ? html`nearly identical over 10 steps (${formatCents(tenA)} vs. ${formatCents(tenB)})`
          : html`<strong>${formatCents(Math.abs(d10))} higher in ${leader10}</strong> over 10 steps (${formatCents(tenA)} vs. ${formatCents(tenB)})`;
      notes.push(
        html`<p><strong>Multi-year earnings on the entry lane:</strong> Stepping down the entry column
(${laneA.label} in ${a.name} vs. ${laneB.label} in ${b.name}) on each district’s published schedule
without assuming future cost-of-living raises, cumulative base pay is ${sum5}, and ${sum10}.</p>`,
      );
    }
  }
  if (schedA.contractDays && schedB.contractDays) {
    const diff = schedA.contractDays - schedB.contractDays;
    const daySentence =
      diff === 0
        ? `Both schedules list ${schedA.contractDays} contract days per school year.`
        : `${a.name} lists ${schedA.contractDays} contract days per year versus ${schedB.contractDays} days in ${b.name}—a difference of ${Math.abs(diff)} work days each year.`;
    notes.push(html`<p><strong>Contract length:</strong> ${daySentence}</p>`);
  }
  if (notes.length === 0) {
    return html``;
  }
  return html`${notes}
<p class="muted">Cumulative sums read directly from each schedule’s published steps in the entry
lane and hold the table constant (no future COLA or lane changes assumed). For a full side-by-side
checklist—including health premiums, pension rules and lane rules—read our
<a href="${guidePath("comparing-teacher-job-offers")}">guide to comparing teacher job offers</a>.</p>`;
}

export function headToHead(
  a: SummaryEntry,
  b: SummaryEntry,
  all: SummaryEntry[],
  schedules?: [Schedule | null, Schedule | null],
): Html {
  const rows: Html[] = [];
  for (const m of ["start", "ma10", "max"] as const) {
    const va = value(a, m, schedules?.[0]);
    const vb = value(b, m, schedules?.[1]);
    if (va === null && vb === null) {
      continue;
    }
    const cell = (v: number | null) =>
      v === null ? html`<td class="empty">—</td>` : html`<td>${formatCents(v)}</td>`;
    rows.push(
      html`<tr><th scope="row">${MILESTONE_INFO[m].label}</th>${cell(va)}${cell(vb)}${diffCell(va, vb, a.name, b.name)}</tr>\n`,
    );
  }
  const rank = (e: SummaryEntry) => {
    const inState = all.filter((x) => x.stateCode === e.stateCode);
    const r = rankOf(inState, e.id, "start") ?? rankOf(inState, e.id, "max");
    return r ? `${ordinal(r.rank)} of ${r.total.toLocaleString("en-US")} in ${e.stateName}` : "—";
  };
  const students = (e: SummaryEntry) =>
    e.enrollment === null ? "—" : e.enrollment.toLocaleString("en-US");
  rows.push(
    html`<tr><th scope="row">State pay rank</th><td>${rank(a)}</td><td>${rank(b)}</td><td></td></tr>\n`,
  );
  rows.push(
    html`<tr><th scope="row">Students</th><td>${students(a)}</td><td>${students(b)}</td><td></td></tr>\n`,
  );
  rows.push(
    html`<tr><th scope="row">School year</th><td>${schoolYearLabel(a.schoolYear)}</td><td>${schoolYearLabel(b.schoolYear)}</td><td></td></tr>\n`,
  );
  const link = (e: SummaryEntry) =>
    html`<a href="${districtPath(e.stateSlug, e.slug)}">${e.name}</a>`;

  const startA = value(a, "start", schedules?.[0]);
  const startB = value(b, "start", schedules?.[1]);
  const chartRows: { label: string; startCents: number; maxCents: number }[] = [];
  if (startA && a.maxSalaryCents && a.maxSalaryCents > startA) {
    chartRows.push({ label: a.name, startCents: startA, maxCents: a.maxSalaryCents });
  }
  if (startB && b.maxSalaryCents && b.maxSalaryCents > startB) {
    chartRows.push({ label: b.name, startCents: startB, maxCents: b.maxSalaryCents });
  }
  const chart = careerSpreadChart(
    "pair-spread",
    `${a.name} vs ${b.name}: starting pay to top of scale`,
    "Left dot shows starting pay (entry step); right dot shows top of scale on each district’s latest published schedule.",
    chartRows,
  );
  const sameStateGuide =
    a.stateCode === b.stateCode ? guideBySlug(`${a.stateSlug}-teacher-salary-guide`) : null;
  const sameStateLink =
    a.stateCode === b.stateCode
      ? html`<p>Compare more districts in <a href="/${a.stateSlug}">${a.stateName}</a>${sameStateGuide ? html` or read our <a href="${guidePath(sameStateGuide.slug)}">${a.stateName} teacher salary guide</a>` : html``}.</p>`
      : html``;

  return html`<section aria-labelledby="head-heading">
<h2 id="head-heading">Head to head</h2>
<div class="table-scroll" role="region" aria-label="Head to head" tabindex="0">
<table class="pair-table">
<thead><tr><th scope="col"></th><th scope="col">${link(a)}</th><th scope="col">${link(b)}</th><th scope="col">Difference</th></tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>
${chart}
${schedules ? multiYearAnalysis(a, b, schedules[0], schedules[1]) : html``}
${sameStateLink}
<p class="muted">From each district’s latest published schedule. Starting pay is the bachelor’s or entry column at step 1; the master’s figure is step 10. See each district page for the full table and source document.</p>
</section>`;
}

/** Câu hỏi thường gặp (visible + JSON-LD FAQPage & BreadcrumbList) cho trang /compare/<a>-vs-<b> (D-198, D-203). */
export function pairFaqSection(
  origin: string | undefined,
  a: SummaryEntry,
  b: SummaryEntry,
  schedules?: [Schedule | null, Schedule | null],
): Html {
  const faqs: { question: string; answer: string }[] = [];
  const startA = value(a, "start", schedules?.[0]);
  const startB = value(b, "start", schedules?.[1]);
  if (startA !== null && startB !== null) {
    const diff = startA - startB;
    const answer =
      Math.abs(diff) < 100
        ? `Both districts publish nearly identical starting teacher pay at step 1: ${formatCents(startA)} in ${a.name} (${schoolYearLabel(a.schoolYear)}) and ${formatCents(startB)} in ${b.name} (${schoolYearLabel(b.schoolYear)}).`
        : `${diff > 0 ? a.name : b.name} pays ${formatCents(Math.abs(diff))} more in starting teacher pay: ${formatCents(startA)} in ${a.name} (${schoolYearLabel(a.schoolYear)}) compared with ${formatCents(startB)} in ${b.name} (${schoolYearLabel(b.schoolYear)}).`;
    faqs.push({
      question: `Which pays higher starting teacher salary: ${a.name} or ${b.name}?`,
      answer,
    });
  }
  if (a.maxSalaryCents !== null && b.maxSalaryCents !== null) {
    const diff = a.maxSalaryCents - b.maxSalaryCents;
    const answer =
      Math.abs(diff) < 100
        ? `Both districts reach roughly the same top of scale: ${formatCents(a.maxSalaryCents)} in ${a.name} and ${formatCents(b.maxSalaryCents)} in ${b.name}.`
        : `${diff > 0 ? a.name : b.name} reaches a higher top-of-scale salary by ${formatCents(Math.abs(diff))}: ${formatCents(a.maxSalaryCents)} in ${a.name} versus ${formatCents(b.maxSalaryCents)} in ${b.name}.`;
    faqs.push({
      question: `Which district has a higher top teacher salary: ${a.name} or ${b.name}?`,
      answer,
    });
  }
  if (a.maStep10Cents !== null && b.maStep10Cents !== null) {
    const diff = a.maStep10Cents - b.maStep10Cents;
    const answer =
      Math.abs(diff) < 100
        ? `At the master’s degree column, step 10, both districts are about the same: ${formatCents(a.maStep10Cents)} in ${a.name} and ${formatCents(b.maStep10Cents)} in ${b.name}.`
        : `At a master’s degree, step 10, ${diff > 0 ? a.name : b.name} pays ${formatCents(Math.abs(diff))} more: ${formatCents(a.maStep10Cents)} in ${a.name} compared with ${formatCents(b.maStep10Cents)} in ${b.name}.`;
    faqs.push({
      question: `How does mid-career pay (master’s, step 10) compare between ${a.name} and ${b.name}?`,
      answer,
    });
  }

  let ld = html``;
  if (origin) {
    const graph: Record<string, unknown>[] = [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "Compare", item: `${origin}/compare` },
          {
            "@type": "ListItem",
            position: 3,
            name: `${a.name} vs ${b.name}`,
            item: `${origin}${pairPath(a, b)}`,
          },
        ],
      },
    ];
    if (faqs.length > 0) {
      graph.push({
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      });
    }
    ld = html`<script type="application/ld+json">${raw(jsonForScript({ "@context": "https://schema.org", "@graph": graph }))}</script>`;
  }

  if (faqs.length === 0) {
    return ld;
  }
  const items = faqs.map((f) => html`<dt>${f.question}</dt><dd>${f.answer}</dd>`);
  return html`<section aria-labelledby="pair-faq-heading">
<h2 id="pair-faq-heading">Questions people ask</h2>
<dl class="faq">${items}</dl>
</section>${ld}`;
}
