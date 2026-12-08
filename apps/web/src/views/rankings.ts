/**
 * Trang xếp hạng học khu theo ba mốc lương (DECISIONS.md D-116): /rankings, /rankings/<mốc>,
 * /rankings/<mốc>/<bang>. Số liệu là mốc của năm mới nhất mỗi học khu (ranks.ts).
 */
import type { SummaryEntry } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { formatCents, schoolYearLabel } from "../format";
import { median } from "../insights";
import { MILESTONES, type Milestone, ranking } from "../ranks";
import { jsonForScript } from "./faq";
import { barChart } from "./guide-chart";
import { guideBySlug, guidePath } from "./guides";
import { breadcrumbs, type Html } from "./layout";
import { districtPath } from "./parts";

export interface MilestoneInfo {
  slug: string;
  /** Tiêu đề ngắn. */
  label: string;
  /** Định nghĩa đầy đủ cho câu dẫn. */
  definition: string;
}

export const MILESTONE_INFO: Record<Milestone, MilestoneInfo> = {
  start: {
    slug: "starting-pay",
    label: "Starting pay",
    definition: "the first step of the bachelor’s degree column, what a new teacher is paid",
  },
  ma10: {
    slug: "masters-step-10",
    label: "Master’s, step 10",
    definition: "the master’s degree column at step 10, a typical mid-career salary",
  },
  max: {
    slug: "top-of-scale",
    label: "Top of the scale",
    definition: "the highest salary on the schedule, the most a teacher can reach",
  },
};

/** Số học khu trên trang xếp hạng toàn quốc của một mốc. */
export const NATIONAL_LIMIT = 100;
/** Số học khu mỗi mốc trên trang tổng quan /rankings. */
export const OVERVIEW_LIMIT = 10;
/** Trang xếp hạng của bang có ít học khu hơn thì không cho index (nội dung mỏng). */
export const MIN_INDEXED_STATE = 5;

/** Trang xếp hạng có ít nhất một dòng thì mới đáng index (trang rỗng chỉ in "No districts have this figure yet"). */
export function rankingHasRows(
  entries: SummaryEntry[],
  milestone: Milestone,
  stateSlug?: string,
): boolean {
  const scoped = stateSlug ? entries.filter((e) => e.stateSlug === stateSlug) : entries;
  return ranking(scoped, milestone).length > 0;
}

/**
 * Đường dẫn trang bang và trang xếp hạng đủ điều kiện index, cho /sitemap-pages.xml.
 * Cùng luật với meta noindex của các trang đó: bang cần ít nhất một học khu có bảng; xếp hạng
 * theo bang cần từ MIN_INDEXED_STATE học khu và ít nhất một dòng.
 */
export function indexablePagePaths(entries: SummaryEntry[]): string[] {
  if (entries.length === 0) {
    return [];
  }
  const paths = ["/rankings"];
  const perState = new Map<string, number>();
  for (const e of entries) {
    perState.set(e.stateSlug, (perState.get(e.stateSlug) ?? 0) + 1);
  }
  const slugs = [...perState.keys()].sort();
  for (const slug of slugs) {
    paths.push(`/${slug}`);
  }
  for (const m of MILESTONES) {
    if (rankingHasRows(entries, m)) {
      paths.push(rankingPath(m));
    }
    for (const slug of slugs) {
      if ((perState.get(slug) ?? 0) >= MIN_INDEXED_STATE && rankingHasRows(entries, m, slug)) {
        paths.push(rankingPath(m, slug));
      }
    }
  }
  return paths;
}

export function milestoneBySlug(slug: string): Milestone | null {
  return MILESTONES.find((m) => MILESTONE_INFO[m].slug === slug) ?? null;
}

export function rankingPath(milestone: Milestone, stateSlug?: string): string {
  const base = `/rankings/${MILESTONE_INFO[milestone].slug}`;
  return stateSlug ? `${base}/${stateSlug}` : base;
}

export interface StateLink {
  slug: string;
  name: string;
  count: number;
}

/** Các bang có học khu có số ở mốc, theo tên. */
export function statesWithData(entries: SummaryEntry[], milestone: Milestone): StateLink[] {
  const states = new Map<string, StateLink>();
  for (const e of entries) {
    const has =
      milestone === "start"
        ? e.startBaCents
        : milestone === "ma10"
          ? e.maStep10Cents
          : e.maxSalaryCents;
    if (has === null) {
      continue;
    }
    const s = states.get(e.stateSlug) ?? { slug: e.stateSlug, name: e.stateName, count: 0 };
    s.count += 1;
    states.set(e.stateSlug, s);
  }
  return [...states.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function rankTable(rows: ReturnType<typeof ranking>, caption: string, showState: boolean): Html {
  const body = rows.map(
    (
      r,
    ) => html`<tr><td>${r.rank}</td><th scope="row"><a href="${districtPath(r.entry.stateSlug, r.entry.slug)}">${r.entry.name}</a></th>${showState ? html`<td>${r.entry.stateName}</td>` : html``}<td>${schoolYearLabel(r.entry.schoolYear)}</td><td class="num">${formatCents(r.cents)}</td></tr>
`,
  );
  return html`<div class="table-scroll" role="region" aria-label="${caption}" tabindex="0">
<table class="rank-table">
<caption>${caption}</caption>
<thead><tr><th scope="col">Rank</th><th scope="col">District</th>${showState ? html`<th scope="col">State</th>` : html``}<th scope="col">School year</th><th scope="col">Salary</th></tr></thead>
<tbody>
${body}</tbody>
</table>
</div>`;
}

function milestoneTabs(current: Milestone, stateSlug?: string): Html {
  const links = MILESTONES.map((m) =>
    m === current
      ? html`<a href="${rankingPath(m, stateSlug)}" aria-current="page">${MILESTONE_INFO[m].label}</a>`
      : html`<a href="${rankingPath(m, stateSlug)}">${MILESTONE_INFO[m].label}</a>`,
  );
  return html`<nav class="tabs" aria-label="Salary milestone">${links}</nav>`;
}

function stateList(states: StateLink[], milestone: Milestone): Html {
  if (states.length === 0) {
    return html``;
  }
  const items = states.map(
    (s) =>
      html`<li><a href="${rankingPath(milestone, s.slug)}">${s.name}</a> <span class="muted">${s.count.toLocaleString("en-US")}</span></li>`,
  );
  return html`<h2 id="by-state">By state</h2>
<ul class="chip-list">${items}</ul>`;
}

const NOTE = html`<p class="muted">Only districts whose latest published teacher schedule is an annual salary schedule are ranked. Districts with the same amount share a rank. Figures come from each district’s own document; check the district page for the source.</p>`;

/** Tiêu đề và mô tả SERP có số liệu trực tiếp từ bảng xếp hạng (D-198). */
export function rankingMeta(
  entries: SummaryEntry[],
  milestone: Milestone,
  state: { slug: string; name: string } | null,
): { title: string; description: string } {
  const info = MILESTONE_INFO[milestone];
  const scoped = state ? entries.filter((e) => e.stateSlug === state.slug) : entries;
  const rows = ranking(scoped, milestone);
  const top = rows[0];
  const med = median(rows.map((r) => r.cents));
  if (state) {
    const title = `Highest ${state.name} teacher ${info.label.toLowerCase()} by district`;
    const description =
      top && med !== null
        ? `${rows.length.toLocaleString("en-US")} ${state.name} school districts ranked by teacher ${info.label.toLowerCase()}: #1 ${top.entry.name} (${formatCents(top.cents)}), state median ${formatCents(med)}.`
        : `${state.name} school districts ranked by teacher ${info.label.toLowerCase()}: ${info.definition}.`;
    return { title, description };
  }
  const title = `Highest teacher ${info.label.toLowerCase()} by school district`;
  const description =
    top && med !== null
      ? `Top ${NATIONAL_LIMIT} US school districts ranked by teacher ${info.label.toLowerCase()}: #1 ${top.entry.name}, ${top.entry.stateCode} (${formatCents(top.cents)}); median ${formatCents(med)} across ${rows.length.toLocaleString("en-US")} districts.`
      : `The top ${NATIONAL_LIMIT} school districts ranked by teacher ${info.label.toLowerCase()}: ${info.definition}. Rankings by state too.`;
  return { title, description };
}

export function rankingsOverviewPage(entries: SummaryEntry[], origin?: string): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Rankings" }]);
  const sections = MILESTONES.map((m) => {
    const info = MILESTONE_INFO[m];
    const rows = ranking(entries, m);
    if (rows.length === 0) {
      return html``;
    }
    return html`<section aria-labelledby="rank-${info.slug}">
<h2 id="rank-${info.slug}">${info.label}</h2>
<p>Ranked by ${info.definition}.</p>
${rankTable(rows.slice(0, OVERVIEW_LIMIT), `Top ${OVERVIEW_LIMIT} districts by ${info.label.toLowerCase()}`, true)}
<p><a href="${rankingPath(m)}">See the top ${NATIONAL_LIMIT} and rankings by state</a></p>
</section>`;
  });
  const ld = origin
    ? html`<script type="application/ld+json">${raw(
        jsonForScript({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
            { "@type": "ListItem", position: 2, name: "Rankings", item: `${origin}/rankings` },
          ],
        }),
      )}</script>`
    : html``;
  return html`${crumbs}
<h1>Teacher salary rankings</h1>
<p class="lede">School districts ranked at three points of the salary schedule: starting pay, mid-career pay with a master’s degree, and the top of the scale.</p>
${sections}
<section aria-labelledby="rank-more">
<h2 id="rank-more">More pay rankings</h2>
<ul>
<li><a href="/coaching-stipends">High school coaching stipends by state and sport</a></li>
<li><a href="/substitute-teacher-pay">Substitute teacher pay by state and district</a></li>
<li><a href="/nurse-pay">Nurse pay scales by hospital</a></li>
</ul>
</section>
${NOTE}${ld}`;
}

export function rankingPage(
  entries: SummaryEntry[],
  milestone: Milestone,
  state: { slug: string; name: string } | null,
  origin?: string,
): Html {
  const info = MILESTONE_INFO[milestone];
  const scoped = state ? entries.filter((e) => e.stateSlug === state.slug) : entries;
  const rows = ranking(scoped, milestone);
  const crumbItems = [
    { label: "Home", href: "/" },
    { label: "Rankings", href: "/rankings" },
    state ? { label: info.label, href: rankingPath(milestone) } : { label: info.label },
  ];
  if (state) {
    crumbItems.push({ label: state.name });
  }
  const where = state ? state.name : "the United States";
  const shown = state ? rows : rows.slice(0, NATIONAL_LIMIT);
  const caption = state
    ? `${state.name} districts by ${info.label.toLowerCase()}`
    : `Top ${shown.length} districts by ${info.label.toLowerCase()}`;
  const count = rows.length.toLocaleString("en-US");
  const lede = state
    ? html`All ${count} ${state.name} districts on this site, ranked by ${info.definition}.`
    : html`The ${shown.length} highest-paying of ${count} districts on this site, ranked by ${info.definition}.`;
  const stateGuide = state ? guideBySlug(`${state.slug}-teacher-salary-guide`) : null;
  const guideLink =
    state && stateGuide
      ? html` · <a href="${guidePath(stateGuide.slug)}">${state.name} teacher salary guide</a>`
      : html``;
  const back = state
    ? html`<p><a href="/${state.slug}">All ${state.name} districts and schedules</a> · <a href="${rankingPath(milestone)}">National ranking</a>${guideLink}</p>`
    : stateList(statesWithData(entries, milestone), milestone);

  const chart = barChart(
    `rank-chart-${info.slug}-${state?.slug ?? "us"}`,
    `Top ${Math.min(10, shown.length)} districts by ${info.label.toLowerCase()} in ${where}`,
    `Highest published annual ${info.label.toLowerCase()} (${info.definition}) across ${count} ranked districts in ${where}.`,
    shown.slice(0, 10).map((r, i) => ({
      label: state ? r.entry.name : `${r.entry.name} (${r.entry.stateCode})`,
      cents: r.cents,
      highlight: i === 0,
    })),
  );

  const top = rows[0];
  const med = median(rows.map((r) => r.cents));
  const faqs: { question: string; answer: string }[] = [];
  if (top) {
    const place = state ? state.name : "the United States";
    const topLabel = state ? top.entry.name : `${top.entry.name} (${top.entry.stateName})`;
    faqs.push({
      question: `Which school district has the highest teacher ${info.label.toLowerCase()} in ${place}?`,
      answer: `${topLabel} ranks #1 in ${place} for teacher ${info.label.toLowerCase()} at ${formatCents(top.cents)} per year (${schoolYearLabel(top.entry.schoolYear)} schedule), out of ${count} published annual salary schedules on this site.`,
    });
  }
  if (med !== null && rows.length >= 2) {
    const place = state ? state.name : "the United States";
    const bottom = rows[rows.length - 1];
    const rangeBit =
      top && bottom
        ? ` Published schedules range from ${formatCents(bottom.cents)} to ${formatCents(top.cents)}.`
        : "";
    faqs.push({
      question: `What is the median teacher ${info.label.toLowerCase()} in ${place}?`,
      answer: `Across ${count} published school district salary schedules in ${place}, the median ${info.label.toLowerCase()} is ${formatCents(med)} per year.${rangeBit}`,
    });
  }

  let ld = html``;
  if (origin) {
    const crumbLd = [
      { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
      { "@type": "ListItem", position: 2, name: "Rankings", item: `${origin}/rankings` },
      {
        "@type": "ListItem",
        position: 3,
        name: info.label,
        item: `${origin}${rankingPath(milestone)}`,
      },
      ...(state
        ? [
            {
              "@type": "ListItem",
              position: 4,
              name: state.name,
              item: `${origin}${rankingPath(milestone, state.slug)}`,
            },
          ]
        : []),
    ];
    const graph: Record<string, unknown>[] = [
      { "@type": "BreadcrumbList", itemListElement: crumbLd },
    ];
    if (shown.length > 0) {
      graph.push({
        "@type": "ItemList",
        name: `${info.label}: teacher salary ranking, ${where}`,
        numberOfItems: shown.length,
        itemListElement: shown.slice(0, 10).map((r, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${r.entry.name} (${formatCents(r.cents)})`,
          url: `${origin}${districtPath(r.entry.stateSlug, r.entry.slug)}`,
        })),
      });
    }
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

  const faqBlock =
    faqs.length > 0
      ? html`<section aria-labelledby="ranking-faq-heading">
<h2 id="ranking-faq-heading">Questions people ask</h2>
<dl class="faq">${faqs.map((f) => html`<dt>${f.question}</dt><dd>${f.answer}</dd>`)}</dl>
</section>`
      : html``;

  return html`${breadcrumbs(crumbItems)}
<h1>${info.label}: teacher salary ranking, ${where}</h1>
<p class="lede">${lede}</p>
${milestoneTabs(milestone, state?.slug)}
${chart}
${rows.length > 0 ? rankTable(shown, caption, !state) : html`<p>No districts have this figure yet.</p>`}
${faqBlock}
${back}
${NOTE}${ld}`;
}
