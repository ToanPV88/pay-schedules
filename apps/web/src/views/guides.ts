/**
 * Mục Guides (D-173, D-190): 20 bài hướng dẫn chuyên sâu chia 4 nhóm, kết hợp giải thích thực tế
 * với số liệu và biểu đồ SVG tính lúc render từ các bảng lương đã publish trên D1.
 */
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatDate } from "../format";
import { type GuideData, type GuideState, statesBy } from "../guides";
import { ordinal } from "../ranks";
import { jsonForScript } from "./faq";
import { distributionChart } from "./guide-chart";
import {
  about,
  count,
  districtLink,
  dollars,
  GUIDE_CATEGORIES,
  GUIDES_PATH,
  type Guide,
  guidePath,
  pct,
  signed,
  times,
} from "./guide-helpers";
import { BASICS_GUIDES } from "./guides-basics";
import { BENCHMARK_GUIDES } from "./guides-benchmarks";
import { CAREER_GUIDES } from "./guides-career";
import { PILLAR_GUIDES } from "./guides-pillars";
import { PUBLIC_SECTOR_GUIDES } from "./guides-public";
import { STATE_GUIDES } from "./guides-states";
import { EAST_STATE_GUIDES } from "./guides-states-east";
import { MIDWEST_STATE_GUIDES } from "./guides-states-midwest";
import { MORE_STATE_GUIDES } from "./guides-states-more";
import { MOUNTAIN_STATE_GUIDES } from "./guides-states-mountain";
import { NORTHEAST_DC_STATE_GUIDES } from "./guides-states-northeast-dc";
import { PLAINS_GULF_STATE_GUIDES } from "./guides-states-plains-gulf";
import { SOUTH_STATE_GUIDES } from "./guides-states-south";
import { WEST_NE_STATE_GUIDES } from "./guides-states-west-ne";
import { breadcrumbs, type Html } from "./layout";

export { GUIDE_CATEGORIES, GUIDES_PATH, type Guide, guidePath };

export const GUIDES: Guide[] = [
  ...BASICS_GUIDES,
  ...BENCHMARK_GUIDES,
  ...CAREER_GUIDES,
  ...PILLAR_GUIDES,
  ...PUBLIC_SECTOR_GUIDES,
  ...STATE_GUIDES,
  ...EAST_STATE_GUIDES,
  ...MORE_STATE_GUIDES,
  ...MIDWEST_STATE_GUIDES,
  ...SOUTH_STATE_GUIDES,
  ...WEST_NE_STATE_GUIDES,
  ...MOUNTAIN_STATE_GUIDES,
  ...NORTHEAST_DC_STATE_GUIDES,
  ...PLAINS_GULF_STATE_GUIDES,
];

/** Sáu bài tiêu biểu hiển thị trên trang chủ (D-190). */
const FEATURED_SLUGS = [
  "how-to-read-a-teacher-salary-schedule",
  "teacher-salary-by-state",
  "teacher-starting-salary",
  "comparing-teacher-job-offers",
  "six-figure-teacher-salary",
  "teacher-vs-nurse-and-federal-pay",
] as const;

export function featuredGuides(): Guide[] {
  return FEATURED_SLUGS.map(guideBySlug).filter((g): g is Guide => g !== null);
}

export function guideBySlug(slug: string): Guide | null {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}

/** Bài viết nào dùng thêm số liệu tổng hợp liên ngành (`GuideExtraData`). */
const EXTRA_DATA_SLUGS = new Set([
  "teacher-contract-days-and-hours",
  "teacher-stipends-longevity-extra-duty-pay",
  "substitute-teacher-pay-explained",
  "teacher-vs-nurse-and-federal-pay",
  "federal-gs-locality-pay-guide",
  "nurse-pay-scales-union-and-va-guide",
]);

export function guideNeedsExtraData(slug: string): boolean {
  return EXTRA_DATA_SLUGS.has(slug);
}

// ---------------------------------------------------------------- trang

function byline(g: Guide, d: GuideData): Html {
  return html`<p class="byline muted">By the <a href="/about">${SITE_NAME} editorial team</a> (<a href="/editorial-policy">editorial policy</a>) · Published
<time datetime="${g.published}">${formatDate(g.published)}</time> · Text updated
<time datetime="${g.updated}">${formatDate(g.updated)}</time> · Figures recomputed from
${count(d.districts)} published schedules each time this page is generated</p>`;
}

function articleLd(g: Guide, origin: string): Html {
  const ld = jsonForScript({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: g.title,
        description: g.description,
        datePublished: g.published,
        dateModified: g.updated,
        mainEntityOfPage: `${origin}${guidePath(g.slug)}`,
        publishingPrinciples: `${origin}/editorial-policy`,
        author: {
          "@type": "Organization",
          name: `${SITE_NAME} editorial team`,
          url: `${origin}/about`,
        },
        publisher: { "@type": "Organization", name: SITE_NAME, url: `${origin}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${origin}${GUIDES_PATH}` },
          {
            "@type": "ListItem",
            position: 3,
            name: g.title,
            item: `${origin}${guidePath(g.slug)}`,
          },
        ],
      },
    ],
  });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

export function guidePage(g: Guide, d: GuideData, origin: string): Html {
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Guides", href: GUIDES_PATH },
    { label: g.title },
  ]);
  const related = g.related
    .map(guideBySlug)
    .filter((r): r is Guide => r !== null)
    .map((r) => html`<li><a href="${guidePath(r.slug)}">${r.title}</a></li>`);
  return html`${crumbs}
<article class="guide">
<h1>${g.title}</h1>
${byline(g, d)}
${g.body(d)}
</article>
<h2 id="related">Related guides</h2>
<ul>${related}</ul>
<p><a href="${GUIDES_PATH}">All ${GUIDES.length} guides</a></p>
${articleLd(g, origin)}`;
}

function guidesIndexLd(origin: string): Html {
  const ld = jsonForScript({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Teacher pay guides",
        url: `${origin}${GUIDES_PATH}`,
        description:
          "Plain-language guides to public school teacher pay, state pay systems, raises and comparing job offers.",
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${origin}/` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: GUIDES.length,
          itemListElement: GUIDES.map((g, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: g.title,
            url: `${origin}${guidePath(g.slug)}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${origin}${GUIDES_PATH}` },
        ],
      },
    ],
  });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

export function guidesIndexPage(d: GuideData, origin?: string): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Guides" }]);
  const navLinks = GUIDE_CATEGORIES.map((c) => html`<a href="#cat-${c.id}">${c.title}</a>`);
  const sections = GUIDE_CATEGORIES.map((cat) => {
    const inCat = GUIDES.filter((g) => g.category === cat.id);
    const cards = inCat.map(
      (g) => html`<li>
<a class="guide-card" href="${guidePath(g.slug)}">
<strong>${g.title}</strong>
<span class="muted">${g.summary}</span>
</a>
</li>`,
    );
    return html`<section class="guide-cat" aria-labelledby="cat-${cat.id}">
<h2 id="cat-${cat.id}">${cat.title}</h2>
<p class="muted">${cat.intro}</p>
<ul class="guide-cards">${cards}</ul>
</section>`;
  });
  return html`${crumbs}
<h1>Teacher pay guides</h1>
<p class="lede">In-depth, plain-language guides to how public school teacher pay works—covering
salary grids, lane movement, raises, job-offer math, state systems and cross-occupation
comparisons. Every benchmark updates automatically from the ${count(d.districts)} published district
salary schedules on ${SITE_NAME}.</p>
<nav class="on-page" aria-label="Guide topics"><span>Topics</span>${navLinks}</nav>
${sections}
<p>For live medians and raise trends across all districts, see
<a href="/insights">teacher pay insights</a>. For how schedules are collected and verified, see our
<a href="/methodology">methodology</a> and <a href="/editorial-policy">editorial policy</a>.</p>
${origin ? guidesIndexLd(origin) : html``}`;
}

// ---------------------------------------------------------------- phân tích trên trang bang (D-175)

function vsNation(own: number | null, nation: number | null): string {
  if (own === null || nation === null || nation === 0) {
    return "";
  }
  const diff = ((own - nation) / nation) * 100;
  if (Math.abs(diff) < 1) {
    return "about the same as the median across all districts on this site";
  }
  return `${Math.abs(diff).toFixed(0)}% ${diff > 0 ? "above" : "below"} the median across all districts on this site (${about(nation)})`;
}

function rankAmong(states: GuideState[], code: string, pick: (s: GuideState) => number | null) {
  const ranked = statesBy(states, pick);
  const i = ranked.findIndex((s) => s.code === code);
  return i < 0 ? null : { rank: i + 1, total: ranked.length };
}

/**
 * Đoạn phân tích trên trang bang: so với trung vị toàn site, hạng giữa các bang, độ chênh trong bang,
 * tốc độ tăng theo sự nghiệp, tỷ lệ đạt $100.000, học khu lớn nhất, tăng lương. Bang ít hơn
 * GUIDE_MIN_STATE học khu có số thì không có mục này.
 */
export function stateAnalysis(
  state: { code: string; slug: string; name: string },
  local: GuideData,
  national: GuideData,
): Html {
  if (local.districts < 5) {
    return html``;
  }
  const name = state.name;
  const paras: Html[] = [];
  const start = local.start;
  const max = local.max;
  const rs = rankAmong(national.states, state.code, (s) => s.medianStart);
  const rm = rankAmong(national.states, state.code, (s) => s.medianMax);
  if (start) {
    const rank = rs
      ? ` That ranks ${ordinal(rs.rank)} of the ${rs.total} states with at least five districts here.`
      : "";
    const cmp = vsNation(start.p50, national.start?.p50 ?? null);
    paras.push(html`<p>The median starting salary for a teacher with a bachelor’s degree across the
${count(start.count)} ${name} districts on this site is ${about(start.p50)}${cmp ? `, ${cmp}` : ""}.${rank}</p>`);
  }
  if (start && start.count >= 10) {
    paras.push(html`<p>Pay varies a lot inside ${name}. The best-paying tenth of districts start
teachers above ${about(start.p90)}, while the lowest-paying tenth start below ${about(start.p10)}: a
difference of about ${about(start.p90 - start.p10)} a year for the same first-year job. Half of
districts start between ${about(start.p25)} and ${about(start.p75)}.</p>`);
  }
  if (max) {
    const rank = rm ? ` (${ordinal(rm.rank)} of ${rm.total} states)` : "";
    const cmp = vsNation(max.p50, national.max?.p50 ?? null);
    const share = local.sixFigureBase === 0 ? null : local.sixFigureDistricts / local.sixFigureBase;
    const six =
      local.sixFigureDistricts > 0
        ? `${count(local.sixFigureDistricts)} of ${count(local.sixFigureBase)} districts (${pct(share)}) have a schedule that reaches $100,000 in base pay.`
        : "None of these districts has a schedule that reaches $100,000 in base pay.";
    paras.push(html`<p>At the top of the scale, the median ${name} district pays ${about(max.p50)}${rank}${cmp ? `, ${cmp}` : ""}.
${six} In the median district the top of the scale is ${times(local.careerMultiple?.p50 ?? null)}
starting pay, compared with ${times(national.careerMultiple?.p50 ?? null)} across all districts on
this site${(local.careerMultiple?.p50 ?? 0) > (national.careerMultiple?.p50 ?? 0) ? ", so experience and education are rewarded more steeply than average" : ""}.</p>`);
  }
  const big = local.largest[0];
  if (big && start) {
    const own = big.startBaCents;
    const rel =
      own === null
        ? ""
        : Math.abs(own - start.p50) < 50_000
          ? ", close to the state median"
          : `, ${about(Math.abs(own - start.p50))} ${own > start.p50 ? "above" : "below"} the state median`;
    paras.push(html`<p>The largest district with a schedule here is ${districtLink(big)}
(${count(big.enrollment ?? 0)} students). It starts teachers at ${dollars(own)}${rel}, and its
schedule tops out at ${dollars(big.maxSalaryCents)}.</p>`);
  }
  const r = local.raises;
  if (r.compared >= 5) {
    paras.push(html`<p>${count(r.compared)} ${name} districts have schedules for two consecutive
school years on this site. ${pct(r.raisedShare)} of them raised starting pay, with a median change
of ${signed(r.medianStartPct)}; the top of the scale changed by a median of ${signed(r.medianMaxPct)}.</p>`);
  }
  const stateGuide = guideBySlug(`${state.slug}-teacher-salary-guide`);
  const deepLink = stateGuide
    ? html` Read our <a href="${guidePath(stateGuide.slug)}">${name} teacher salary guide</a> or see `
    : html` See `;
  const chart = distributionChart(
    `state-dist-${state.code.toLowerCase()}`,
    `${name} teacher salary distribution`,
    `10th–90th percentile spread across published annual teacher schedules in ${name}.`,
    [
      { label: "BA, step 1", d: local.start },
      { label: "MA, step 10", d: local.ma10 },
      { label: "Top of scale", d: local.max },
    ],
  );
  return html`<section aria-labelledby="analysis-heading">
<h2 id="analysis-heading">How ${name} teacher pay compares</h2>
${paras}
${chart}
<p class="muted">Computed from each district’s latest published schedule on this site. Coverage is
not complete, so these are medians of the districts listed below, not official state figures.${deepLink}<a href="${guidePath("teacher-salary-by-state")}">teacher salary by state</a> for every state.</p>
</section>`;
}
