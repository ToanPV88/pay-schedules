/**
 * Trang Insights (D-136, D-191, D-199): báo cáo xu hướng lương giáo viên có biểu đồ SVG tĩnh,
 * phân tích sâu và dữ liệu có cấu trúc Article + Dataset tính trực tiếp từ D1.
 */
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents, schoolYearLabel } from "../format";
import type { Insights } from "../insights";
import { jsonForScript } from "./faq";
import { barChart, careerSpreadChart, distributionChart } from "./guide-chart";
import { GUIDES_PATH, guidePath } from "./guide-helpers";
import { breadcrumbs, type Html } from "./layout";
import { districtPath } from "./parts";
import { rankingPath } from "./rankings";

export const INSIGHTS_PATH = "/insights";

function money(cents: number | null): string {
  return cents === null ? "—" : formatCents(Math.round(cents / 100) * 100);
}

function percent(value: number | null, digits = 1): string {
  return value === null ? "—" : `${value >= 0 ? "+" : ""}${value.toFixed(digits)}%`;
}

function stat(label: string, value: string): Html {
  return html`<div><dt>${label}</dt><dd>${value}</dd></div>`;
}

function distributionSection(data: Insights): Html {
  const chart = distributionChart(
    "insights-dist",
    "Teacher salary distribution across published districts",
    "10th–90th percentile range across each district’s latest published annual teacher schedule.",
    [
      { label: "BA, step 1", d: data.startDist },
      { label: "MA, step 10", d: data.ma10Dist },
      { label: "Top of scale", d: data.maxDist },
    ],
  );
  const spreadNote =
    data.startDist && data.maxDist
      ? html`<p>The middle half of published districts start a bachelor’s-degree teacher between
<strong>${money(data.startDist.p25)}</strong> and <strong>${money(data.startDist.p75)}</strong>
(10th to 90th percentile: ${money(data.startDist.p10)} to ${money(data.startDist.p90)}). At the top
of the schedule, the middle half runs from <strong>${money(data.maxDist.p25)}</strong> to
<strong>${money(data.maxDist.p75)}</strong>, with the top tenth of districts exceeding
<strong>${money(data.maxDist.p90)}</strong> in base pay alone.</p>`
      : html``;
  return html`<h2 id="distribution">How teacher pay is distributed across districts</h2>
${spreadNote}
${chart}`;
}

function sixFiguresSection(data: Insights): Html {
  if (data.sixFigureBase === 0) {
    return html``;
  }
  const share = Math.round((data.sixFigureDistricts / data.sixFigureBase) * 100);
  return html`<h2 id="six-figures">How many districts reach $100,000 in base pay</h2>
<p>Across the ${data.sixFigureBase.toLocaleString("en-US")} districts with a published top-of-scale
figure on this site, <strong>${data.sixFigureDistricts.toLocaleString("en-US")} districts
(${share}%)</strong> reach at least $100,000 in annual base salary—without counting coaching
stipends, extra-duty pay or summer school. Six-figure base schedules are concentrated in high-cost
coastal and suburban metros with long step ladders and master’s-plus credit columns. For the full
breakdown by state and highest-paying schedules, see our
<a href="${guidePath("six-figure-teacher-salary")}">guide to six-figure teacher salaries</a>.</p>`;
}

function raisesSection(data: Insights): Html {
  if (data.compared === 0) {
    return html`<h2 id="raises">Raises from the previous school year</h2>
<p>Not enough districts have two consecutive years of schedules on this site yet.</p>`;
  }
  const share = data.raisedShare === null ? "—" : `${Math.round(data.raisedShare * 100)}%`;
  const rows = data.topRaises.map(
    (r) => html`<tr>
<th scope="row"><a href="${districtPath(r.change.stateSlug, r.change.slug)}">${r.change.name}</a></th>
<td>${r.change.stateName}</td>
<td data-cents="${r.change.previousStartCents}">${money(r.change.previousStartCents)}</td>
<td data-cents="${r.change.startCents}">${money(r.change.startCents)}</td>
<td>${percent(r.startPct)}</td>
</tr>`,
  );
  const table =
    rows.length > 0
      ? html`<div class="table-scroll" role="region" aria-label="Largest raises in starting pay" tabindex="0">
<table class="schedule" id="top-raises">
<caption>Largest raises in starting pay (bachelor’s, step 1) from one school year to the next</caption>
<thead><tr><th scope="col">District</th><th scope="col">State</th><th scope="col">Previous year</th><th scope="col">Latest year</th><th scope="col">Change</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</div>`
      : "";
  return html`<h2 id="raises">Raises from the previous school year</h2>
<p>Of the ${data.compared.toLocaleString("en-US")} districts with schedules for two consecutive school
years on this site, ${share} raised starting pay. The median change was
${percent(data.medianStartPct)} for starting pay and ${percent(data.medianMaxPct)} for the top of the
scale. Remember that comparing two schedules captures only the <em>on-schedule</em> (base table)
adjustment—individual teachers below the top step also earn a vertical step increase unless steps
were frozen (see <a href="${guidePath("teacher-raises-explained")}">how teacher raises work</a>).</p>
${table}`;
}

function statesSection(data: Insights): Html {
  if (data.states.length === 0) {
    return html``;
  }
  const topByStart = [...data.states]
    .filter((s): s is typeof s & { medianStartCents: number } => s.medianStartCents !== null)
    .sort((a, b) => b.medianStartCents - a.medianStartCents)
    .slice(0, 10)
    .map((s, idx) => ({ label: s.name, cents: s.medianStartCents, highlight: idx === 0 }));
  const topSpread = [...data.states]
    .filter(
      (s): s is typeof s & { medianStartCents: number; medianMaxCents: number } =>
        s.medianStartCents !== null &&
        s.medianMaxCents !== null &&
        s.medianMaxCents > s.medianStartCents,
    )
    .sort((a, b) => b.medianMaxCents - a.medianMaxCents)
    .slice(0, 10)
    .map((s) => ({
      label: s.name,
      startCents: s.medianStartCents,
      maxCents: s.medianMaxCents,
    }));
  const rows = data.states.map(
    (s) => html`<tr>
<th scope="row"><a href="/${s.slug}">${s.name}</a></th>
<td>${s.districts.toLocaleString("en-US")}</td>
<td data-cents="${s.medianStartCents}">${money(s.medianStartCents)}</td>
<td data-cents="${s.medianMaxCents}">${money(s.medianMaxCents)}</td>
</tr>`,
  );
  return html`<h2 id="states">Median teacher pay by state</h2>
<p>States with at least five published districts on this site. Notice that the highest-starting
states and the highest top-of-scale states do not always match: some states compress pay toward
starting steps to aid recruiting, while others reward 15 to 25 years of experience and graduate
credits much more steeply. For every district in a state, see the
<a href="${rankingPath("start")}">rankings</a> or our
<a href="${guidePath("teacher-salary-by-state")}">state-by-state guide</a>.</p>
${barChart(
  "insights-top-start",
  "Top 10 states by median starting teacher pay",
  "Median BA step 1 across published districts in states with at least five districts on this site.",
  topByStart,
)}
${careerSpreadChart(
  "insights-state-spread",
  "Top 10 states by top-of-scale pay: starting to maximum",
  "Left dot shows median BA step 1; right dot shows median top of scale for the ten highest top-of-scale states.",
  topSpread,
)}
<div class="table-scroll" role="region" aria-label="Median teacher pay by state" tabindex="0">
<table class="schedule" id="state-medians">
<caption>Median of each district’s latest schedule</caption>
<thead><tr><th scope="col">State</th><th scope="col">Districts</th><th scope="col">Starting pay</th><th scope="col">Top of scale</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</div>`;
}

function insightsLd(data: Insights, origin: string | undefined): Html {
  if (!origin) {
    return html``;
  }
  const url = `${origin}${INSIGHTS_PATH}`;
  const description = `Medians, percentiles, raise trends and state benchmarks computed directly from ${data.districts.toLocaleString("en-US")} published US public school district teacher salary schedules.`;
  const ld = jsonForScript({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: "Teacher pay insights: medians, raises and trends by state",
        description,
        mainEntityOfPage: url,
        publishingPrinciples: `${origin}/editorial-policy`,
        author: {
          "@type": "Organization",
          name: `${SITE_NAME} editorial team`,
          url: `${origin}/about`,
        },
        publisher: { "@type": "Organization", name: SITE_NAME, url: `${origin}/` },
      },
      {
        "@type": "Dataset",
        name: "US Public School Teacher Salary Schedule Benchmarks",
        description,
        url,
        creator: { "@type": "Organization", name: SITE_NAME, url: `${origin}/` },
        spatialCoverage: "United States",
        isAccessibleForFree: true,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "Insights", item: url },
        ],
      },
    ],
  });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

export function insightsPage(data: Insights, origin?: string): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Insights" }]);
  const year = data.commonYear ? ` (mostly ${schoolYearLabel(data.commonYear)})` : "";
  const multiple =
    data.careerMultiple === null
      ? ""
      : html`<h2 id="career">How much pay grows over a career</h2>
<p>In the median district, the top of the salary scale is <strong>${data.careerMultiple.toFixed(2)}
times</strong> starting pay. Most of that growth comes from two separate mechanisms: moving down a
row each year of credited service (steps) and moving right across columns as you complete a master’s
degree or post-master’s graduate credits (lanes). Two districts with identical starting pay can
diverge by tens of thousands of dollars by year 10 depending on how steep their ladders are—see
<a href="${guidePath("teacher-step-freezes-and-longevity-traps")}">step freezes and career curves</a>.</p>`;
  return html`${crumbs}
<h1>Teacher pay insights</h1>
<p class="lead">Trends and benchmarks computed directly from the ${data.districts.toLocaleString("en-US")} public school
district salary schedules published on this site${year}.</p>
<dl class="stats">
${stat("Median starting pay (bachelor’s, step 1)", money(data.medianStartCents))}
${stat("Median master’s, step 10", money(data.medianMa10Cents))}
${stat("Median top of scale", money(data.medianMaxCents))}
</dl>
${distributionSection(data)}
${multiple}
${sixFiguresSection(data)}
${raisesSection(data)}
${statesSection(data)}
<h2 id="about-these-numbers">About these numbers</h2>
<p>Every figure on this page is computed automatically from each district’s latest published annual
teacher schedule on this site, so a large and a small district count equally. Because coverage
differs by state, these medians describe the districts published here rather than an official state
or federal average. Figures reflect base salary from the schedule only; coaching stipends, extra
duty pay, health insurance and pensions are excluded. Read our
<a href="/methodology">methodology</a>, <a href="/editorial-policy">editorial policy</a> or browse
all <a href="${GUIDES_PATH}">teacher pay guides</a>.</p>${insightsLd(data, origin)}`;
}
