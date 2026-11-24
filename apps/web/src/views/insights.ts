/**
 * Trang Insights (D-136): xu hướng lương giáo viên tính từ chính các bảng lương trên site.
 */
import { html } from "hono/html";
import { formatCents, schoolYearLabel } from "../format";
import type { Insights } from "../insights";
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
scale.</p>
${table}`;
}

function statesSection(data: Insights): Html {
  if (data.states.length === 0) {
    return html``;
  }
  const rows = data.states.map(
    (s) => html`<tr>
<th scope="row"><a href="/${s.slug}">${s.name}</a></th>
<td>${s.districts.toLocaleString("en-US")}</td>
<td data-cents="${s.medianStartCents}">${money(s.medianStartCents)}</td>
<td data-cents="${s.medianMaxCents}">${money(s.medianMaxCents)}</td>
</tr>`,
  );
  return html`<h2 id="states">Median teacher pay by state</h2>
<p>States with at least five districts on this site. For every district in a state, see the
<a href="${rankingPath("start")}">rankings</a>.</p>
<div class="table-scroll" role="region" aria-label="Median teacher pay by state" tabindex="0">
<table class="schedule" id="state-medians">
<caption>Median of each district’s latest schedule</caption>
<thead><tr><th scope="col">State</th><th scope="col">Districts</th><th scope="col">Starting pay</th><th scope="col">Top of scale</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</div>`;
}

export function insightsPage(data: Insights): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Insights" }]);
  const year = data.commonYear ? ` (mostly ${schoolYearLabel(data.commonYear)})` : "";
  const multiple =
    data.careerMultiple === null
      ? ""
      : html`<h2 id="career">How much pay grows over a career</h2>
<p>In the median district, the top of the salary scale is ${data.careerMultiple.toFixed(2)} times
starting pay. Most of that growth comes from years of service (steps) and from extra education
(lanes such as a master’s degree or credits beyond it).</p>`;
  return html`${crumbs}
<h1>Teacher pay insights</h1>
<p class="lead">Trends computed from the ${data.districts.toLocaleString("en-US")} public school
district salary schedules published on this site${year}.</p>
<dl class="stats">
${stat("Median starting pay (bachelor’s, step 1)", money(data.medianStartCents))}
${stat("Median master’s, step 10", money(data.medianMa10Cents))}
${stat("Median top of scale", money(data.medianMaxCents))}
</dl>
${multiple}
${raisesSection(data)}
${statesSection(data)}
<h2 id="about-these-numbers">About these numbers</h2>
<p>Every figure is a median of each district’s latest published schedule, so a large and a small
district count the same. The districts on this site are not a random sample of the country, and
coverage differs a lot between states. Figures are base salary from the schedule only; stipends,
benefits and extra duty pay are not included. See the <a href="/methodology">methodology</a>.</p>`;
}
