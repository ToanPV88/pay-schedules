/**
 * Lương y tá công chức của chính quyền bang (D-130): `/nurse-pay/state-government` và
 * `/nurse-pay/{state}/state-government`. Mức tối thiểu và tối đa của từng ngạch như bảng lương
 * công chức của bang in (năm, tháng hoặc giờ); không quy đổi. Đây là y tá do bang tuyển dụng,
 * không phải bệnh viện tư.
 */
import type { StateNursePlan, StatePayBasis } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents, formatDate, safeHttpUrl } from "../format";
import { jsonForScript } from "./faq";
import { adSlot, breadcrumbs, type Html, type Site } from "./layout";
import { NURSE_PATH } from "./nurses";

export const STATE_NURSE_PATH = `${NURSE_PATH}/state-government`;

export function stateNursePath(stateSlug: string): string {
  return `${NURSE_PATH}/${stateSlug}/state-government`;
}

const PER: Record<StatePayBasis, string> = {
  annual: "a year",
  monthly: "a month",
  hourly: "an hour",
};

const BASIS_WORD: Record<StatePayBasis, string> = {
  annual: "Annual",
  monthly: "Monthly",
  hourly: "Hourly",
};

function span(p: StateNursePlan): { low: number; high: number } {
  return {
    low: Math.min(...p.classes.map((c) => c.minCents)),
    high: Math.max(...p.classes.map((c) => c.maxCents)),
  };
}

export function stateNurseTitle(p: StateNursePlan): string {
  return `${p.employer} Nurse Pay: State Employee RN Salary Ranges`;
}

export function stateNurseDescription(p: StateNursePlan): string {
  const s = span(p);
  return `Salary ranges for registered nurses employed by the ${p.employer} (${p.classes.length} job classes): ${formatCents(s.low)} to ${formatCents(s.high)} ${PER[p.basis]}, from the state civil-service pay plan.`;
}

export function stateNursePage(site: Site, p: StateNursePlan): Html {
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Nurse pay", href: NURSE_PATH },
    { label: "State government nurses", href: STATE_NURSE_PATH },
    { label: p.stateName },
  ]);
  const s = span(p);
  const rows = p.classes.map(
    (c) =>
      html`<tr><th scope="row">${c.title}</th><td data-cents="${c.minCents}">${formatCents(c.minCents)}</td><td data-cents="${c.maxCents}">${formatCents(c.maxCents)}</td></tr>\n`,
  );
  const url = safeHttpUrl(p.sourceUrl);
  const link = url
    ? html`<a href="${url}" rel="nofollow noopener">state pay plan</a>`
    : html`${p.sourceUrl}`;
  const pageUrl = `${site.origin}${stateNursePath(p.stateSlug)}`;
  const ld = html`<script type="application/ld+json">${raw(
    jsonForScript({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${site.origin}/` },
            {
              "@type": "ListItem",
              position: 2,
              name: "Nurse pay",
              item: `${site.origin}${NURSE_PATH}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "State government nurses",
              item: `${site.origin}${STATE_NURSE_PATH}`,
            },
            { "@type": "ListItem", position: 4, name: p.stateName, item: pageUrl },
          ],
        },
        {
          "@type": "Dataset",
          name: stateNurseTitle(p),
          description: stateNurseDescription(p),
          url: pageUrl,
          creator: { "@type": "Organization", name: p.employer },
          publisher: { "@type": "Organization", name: SITE_NAME, url: `${site.origin}/` },
          spatialCoverage: p.stateName,
          isAccessibleForFree: true,
        },
      ],
    }),
  )}</script>`;
  return html`${crumbs}
<h1>${p.employer} nurse pay</h1>
<p class="lede">Registered nurses employed by the state government</p>
<p>Nurses in ${p.stateName} state jobs (state hospitals, prisons, veterans homes and health
departments) are paid within the salary range of their job class. Across the ${p.classes.length}
registered nurse classes below, ranges run from <strong>${formatCents(s.low)}</strong> to
<strong>${formatCents(s.high)} ${PER[p.basis]}</strong>.</p>
<p>These are pay ranges of the ${p.employer} only. Nurses at private, nonprofit, county or
university hospitals are paid on their own employer's scale.</p>
${adSlot(site, "below-summary")}
<div class="table-scroll" role="region" aria-label="${p.employer} nurse salary ranges" tabindex="0">
<table class="schedule" id="state-nurse-${p.stateCode.toLowerCase()}">
<caption>${p.employer}: registered nurse classes, ${BASIS_WORD[p.basis].toLowerCase()} salary range</caption>
<thead><tr><th scope="col">Job class</th><th scope="col">${BASIS_WORD[p.basis]} minimum</th><th scope="col">${BASIS_WORD[p.basis]} maximum</th></tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>
<dl class="facts source">
<div><dt>Source</dt><dd>${link} of the ${p.employer}</dd></div>
${p.effective ? html`<div><dt>Effective</dt><dd>${formatDate(p.effective)}</dd></div>` : ""}
<div><dt>Retrieved</dt><dd>${formatDate(p.fetchedAt.slice(0, 10))}</dd></div>
</dl>
<p>Pay within the range depends on the employee's step or time in the class; shift, location
and recruitment differentials are paid on top and are not included. Read our
<a href="/guides/nurse-pay-scales-union-and-va-guide">guide to union hospital, VA and state government nurse pay</a>.</p>
${adSlot(site, "page-end")}${ld}`;
}

export function stateNurseIndexPage(site: Site, plans: StateNursePlan[]): Html {
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Nurse pay", href: NURSE_PATH },
    { label: "State government nurses" },
  ]);
  const ld = html`<script type="application/ld+json">${raw(
    jsonForScript({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${site.origin}/` },
            {
              "@type": "ListItem",
              position: 2,
              name: "Nurse pay",
              item: `${site.origin}${NURSE_PATH}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "State government nurses",
              item: `${site.origin}${STATE_NURSE_PATH}`,
            },
          ],
        },
        {
          "@type": "ItemList",
          name: "State government registered nurse pay plans",
          numberOfItems: plans.length,
          itemListElement: plans.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: p.employer,
            url: `${site.origin}${stateNursePath(p.stateSlug)}`,
          })),
        },
      ],
    }),
  )}</script>`;
  return html`${crumbs}
<h1>State government nurse pay by state</h1>
<p class="lead">Salary ranges for registered nurses employed by state governments, from each
state's civil-service pay plan. Amounts are shown as each plan prints them.</p>
${adSlot(site, "below-summary")}
${stateNurseListing(plans)}
<p>See also: <a href="${NURSE_PATH}">union hospital nurse pay scales</a>, <a href="/va-nurse-pay">VA nurse pay</a>, and our <a href="/guides/nurse-pay-scales-union-and-va-guide">nurse pay scales guide</a>.</p>${ld}`;
}

export function stateNurseListing(plans: StateNursePlan[]): Html {
  const rows = plans.map((p) => {
    const s = span(p);
    return html`<tr><th scope="row"><a href="${stateNursePath(p.stateSlug)}">${p.employer}</a></th>
<td>${p.classes.length}</td><td>${formatCents(s.low)} to ${formatCents(s.high)} ${PER[p.basis]}</td></tr>\n`;
  });
  return html`<div class="table-scroll" role="region" aria-label="State governments" tabindex="0">
<table class="listing">
<thead><tr><th scope="col">State employer</th><th scope="col">RN classes</th><th scope="col">Salary range</th></tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>`;
}
