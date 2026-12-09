/**
 * Kiểu dữ liệu và hàm dựng bảng/định dạng dùng chung giữa các nhóm bài hướng dẫn (D-173, D-190).
 */
import type { SummaryEntry } from "@pay-schedules/db";
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents, schoolYearLabel } from "../format";
import type { Distribution, GuideData, GuideState } from "../guides";
import type { Html } from "./layout";
import { districtPath } from "./parts";

export const GUIDES_PATH = "/guides";

export function guidePath(slug: string): string {
  return `${GUIDES_PATH}/${slug}`;
}

export type GuideCategory = "basics" | "benchmarks" | "career" | "states";

export const GUIDE_CATEGORIES: { id: GuideCategory; title: string; intro: string }[] = [
  {
    id: "basics",
    title: "Salary schedule basics",
    intro:
      "How step-and-lane grids are built, how teachers earn raises or move across columns, and how contract days and freezes change real pay.",
  },
  {
    id: "benchmarks",
    title: "National benchmarks & career pay",
    intro:
      "What teachers earn at entry, mid-career with a master’s degree, and at the top of the scale across states and the largest school districts.",
  },
  {
    id: "career",
    title: "Job offers, extra pay & public-sector pay scales",
    intro:
      "Practical playbooks for weighing competing offers, relocating across state lines, pricing stipends and substitute work, and navigating federal GS and public/union nurse pay scales.",
  },
  {
    id: "states",
    title: "State-by-state teacher pay guides",
    intro:
      "Deep dives into how all 50 states and Washington, D.C. structure teacher salary schedules, funding rules, pensions and local bargaining, paired with live district medians and charts.",
  },
];

export interface Guide {
  slug: string;
  category: GuideCategory;
  /** Tiêu đề thẻ <title> và H1. */
  title: string;
  description: string;
  /** Một câu cho trang mục lục và thẻ nổi bật. */
  summary: string;
  /** Ngày viết và ngày sửa phần chữ gần nhất (ISO). Số liệu tự cập nhật. */
  published: string;
  updated: string;
  body: (d: GuideData) => Html;
  related: string[];
}

/** Làm tròn tới đô la (số đọc từ bảng thường đã chẵn đô la). */
export function dollars(cents: number | null): string {
  return cents === null || Number.isNaN(cents) ? "—" : formatCents(Math.round(cents / 100) * 100);
}

/** Làm tròn tới 100 đô la cho số thống kê (phân vị, trung vị). */
export function about(cents: number | null): string {
  return cents === null || Number.isNaN(cents)
    ? "—"
    : formatCents(Math.round(cents / 10_000) * 10_000);
}

/** Định dạng tiền lẻ xu hoặc làm tròn đô la cho lương giờ/ngày. */
export function rateDollars(cents: number | null): string {
  return cents === null || Number.isNaN(cents) ? "—" : formatCents(Math.round(cents));
}

export function pct(share: number | null): string {
  return share === null ? "—" : `${Math.round(share * 100)}%`;
}

export function signed(value: number | null): string {
  return value === null ? "—" : `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function times(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(2)}×`;
}

export function count(n: number): string {
  return n.toLocaleString("en-US");
}

export function yearNote(d: GuideData): string {
  return d.commonYear ? `, most of them for the ${schoolYearLabel(d.commonYear)} school year` : "";
}

export function districtLink(e: SummaryEntry): Html {
  return html`<a href="${districtPath(e.stateSlug, e.slug)}">${e.name}</a>`;
}

export function stateLink(s: Pick<GuideState, "slug" | "name">): Html {
  return html`<a href="/${s.slug}">${s.name}</a>`;
}

export function scroll(label: string, table: Html): Html {
  return html`<div class="table-scroll" role="region" aria-label="${label}" tabindex="0">${table}</div>`;
}

export function noData(): Html {
  return html`<p class="muted">Not enough published schedules yet to compute this figure.</p>`;
}

/** Bảng học khu: tên, bang (tùy chọn), và các cột số chọn. */
export function districtTable(
  caption: string,
  rows: SummaryEntry[],
  columns: { label: string; pick: (e: SummaryEntry) => number | null }[],
  showState = true,
): Html {
  if (rows.length === 0) {
    return noData();
  }
  const head = columns.map((c) => html`<th scope="col">${c.label}</th>`);
  const body = rows.map(
    (e) => html`<tr>
<th scope="row">${districtLink(e)}</th>
${showState ? html`<td>${e.stateName}</td>` : ""}
${columns.map((c) => html`<td data-cents="${c.pick(e)}">${dollars(c.pick(e))}</td>`)}
<td>${schoolYearLabel(e.schoolYear)}</td>
</tr>`,
  );
  return scroll(
    caption,
    html`<table class="schedule">
<caption>${caption}</caption>
<thead><tr><th scope="col">District</th>${showState ? html`<th scope="col">State</th>` : ""}${head}<th scope="col">School year</th></tr></thead>
<tbody>${body}</tbody>
</table>`,
  );
}

export function distributionTable(
  caption: string,
  rows: { label: string; d: Distribution | null }[],
): Html {
  const present = rows.filter((r) => r.d !== null);
  if (present.length === 0) {
    return noData();
  }
  const body = present.map((r) => {
    const d = r.d as Distribution;
    return html`<tr>
<th scope="row">${r.label}</th>
<td>${count(d.count)}</td>
<td>${about(d.p10)}</td>
<td>${about(d.p25)}</td>
<td>${about(d.p50)}</td>
<td>${about(d.p75)}</td>
<td>${about(d.p90)}</td>
</tr>`;
  });
  return scroll(
    caption,
    html`<table class="schedule">
<caption>${caption}</caption>
<thead><tr><th scope="col">Figure</th><th scope="col">Districts</th><th scope="col">10th percentile</th><th scope="col">25th</th><th scope="col">Median</th><th scope="col">75th</th><th scope="col">90th</th></tr></thead>
<tbody>${body}</tbody>
</table>`,
  );
}

export function stateTable(
  caption: string,
  states: GuideState[],
  columns: { label: string; value: (s: GuideState) => string }[],
): Html {
  if (states.length === 0) {
    return noData();
  }
  const head = columns.map((c) => html`<th scope="col">${c.label}</th>`);
  const body = states.map(
    (s, i) => html`<tr>
<td>${i + 1}</td>
<th scope="row">${stateLink(s)}</th>
<td>${count(s.districts)}</td>
${columns.map((c) => html`<td>${c.value(s)}</td>`)}
</tr>`,
  );
  return scroll(
    caption,
    html`<table class="schedule">
<caption>${caption}</caption>
<thead><tr><th scope="col">#</th><th scope="col">State</th><th scope="col">Districts</th>${head}</tr></thead>
<tbody>${body}</tbody>
</table>`,
  );
}

/**
 * Ghi chú nguồn và giới hạn viết riêng theo phạm vi từng bài (thay cho đoạn boilerplate lặp y hệt
 * ở mọi bài, D-190). Vẫn giữ tiêu đề "About these numbers".
 */
export function methodologyNote(scope: string): Html {
  return html`<h2 id="about-these-numbers">About these numbers</h2>
<p>${scope} All figures are recomputed automatically from the schedules published on ${SITE_NAME},
treating each district equally regardless of enrollment and covering base schedule pay only (not
stipends, overtime, health benefits or pension contributions). Read our
<a href="/methodology">methodology</a> and <a href="/editorial-policy">editorial policy</a> for how
documents are collected and checked.</p>`;
}
