/**
 * Trang bảng lương liên bang (DECISIONS.md D-065, D-200): OPM General Schedule (bảng cơ bản và vùng
 * locality) và bảng lương y tá VA theo cơ sở. Bảng là thẻ table thật, đọc được khi tắt JavaScript.
 */
import type { PayTable, PayTableInfo, VaStation } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents } from "../format";
import { jsonForScript } from "./faq";
import { breadcrumbs, type Html } from "./layout";

export const FEDERAL_PATH = "/federal-pay";
export const VA_NURSE_PATH = "/va-nurse-pay";

export function gsPath(slug: string): string {
  return `${FEDERAL_PATH}/gs/${slug}`;
}

export function vaStationPath(groupSlug: string): string {
  return `${VA_NURSE_PATH}/${groupSlug}`;
}

function safeHttpUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

function dateText(iso: string | null): string {
  if (!iso) {
    return "";
  }
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      });
}

function jsonLdGraph(graph: Record<string, unknown>[]): Html {
  return html`<script type="application/ld+json">${raw(jsonForScript({ "@context": "https://schema.org", "@graph": graph }))}</script>`;
}

/** Bảng ngạch × bậc. Ô có chú thích (vd. "*": trần lương) hiện dấu sao và title. */
export function payTableHtml(table: PayTable, caption: string): Html {
  const head = table.cols.map((c) => html`<th scope="col">${c}</th>`);
  const rows = table.rows.map((label, i) => {
    const cells = (table.cells[i] ?? []).map((cell) => {
      if (!cell) {
        return html`<td class="empty">—<span class="visually-hidden"> No amount in the source</span></td>`;
      }
      const mark = cell.note
        ? html`<sup title="${table.notes ?? cell.note}">${cell.note}</sup>`
        : "";
      return html`<td data-cents="${cell.cents}">${formatCents(cell.cents)}${mark}</td>`;
    });
    return html`<tr><th scope="row">${label}</th>${cells}</tr>\n`;
  });
  return html`<div class="table-scroll" role="region" aria-label="${caption}" tabindex="0">
<table class="schedule" id="pay-${table.id}">
<caption>${caption}</caption>
<thead><tr><th scope="col">${table.rowHeader}</th>${head}</tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>`;
}

function sourceFacts(table: PayTable, publisher: string): Html {
  const url = safeHttpUrl(table.sourceUrl);
  const link = url
    ? html`<a href="${url}" rel="nofollow noopener">${publisher}</a> (official ${url.endsWith(".xlsx") ? "workbook" : "table"})`
    : html`${table.sourceUrl}`;
  const effective = table.effectiveDate
    ? html`<div><dt>Effective</dt><dd>${dateText(table.effectiveDate)}</dd></div>`
    : "";
  const notes = table.notes
    ? html`<div><dt>Note in the source</dt><dd>${table.notes}</dd></div>`
    : "";
  return html`<dl class="facts source">
<div><dt>Source</dt><dd>${link}</dd></div>
<div><dt>Title in the source</dt><dd>${table.title}</dd></div>
${effective}${notes}
<div><dt>Retrieved</dt><dd>${dateText(table.fetchedAt)}</dd></div>
</dl>`;
}

/** Hàng thấp nhất / cao nhất của một bảng, cho phần tóm tắt. */
function range(table: PayTable): { low: number | null; high: number | null } {
  const values = table.cells.flat().flatMap((c) => (c ? [c.cents] : []));
  return {
    low: values.length ? Math.min(...values) : null,
    high: values.length ? Math.max(...values) : null,
  };
}

// ---------------------------------------------------------------- General Schedule

export interface FederalIndexData {
  year: number;
  base: PayTable | null;
  localities: PayTableInfo[];
  vaYear: number | null;
  origin?: string;
}

export function federalIndexPage(data: FederalIndexData): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Federal pay" }]);
  const list = data.localities.map((t) => html`<li><a href="${gsPath(t.slug)}">${t.name}</a></li>`);
  const base = data.base
    ? html`<h2>${data.year} General Schedule base pay</h2>
<p>The base table applies before locality pay. Almost every GS employee also receives a locality
payment, so check the table for your locality pay area below.</p>
${payTableHtml(data.base, `${data.year} General Schedule annual rates by grade and step (base, before locality pay)`)}
${sourceFacts(data.base, "U.S. Office of Personnel Management")}`
    : "";
  const va = data.vaYear
    ? html`<h2>VA nurse pay</h2>
<p>Registered nurses at the Department of Veterans Affairs are paid on local nurse pay schedules
set by each VA facility. <a href="${VA_NURSE_PATH}">See ${data.vaYear} VA nurse pay by facility</a>.</p>`
    : "";
  const ld = data.origin
    ? jsonLdGraph([
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${data.origin}/` },
            {
              "@type": "ListItem",
              position: 2,
              name: "Federal pay",
              item: `${data.origin}${FEDERAL_PATH}`,
            },
          ],
        },
        {
          "@type": "Dataset",
          name: `${data.year} Federal General Schedule (GS) Pay Tables`,
          description: `Official ${data.year} OPM General Schedule base table and ${data.localities.length} locality pay areas by grade and step.`,
          url: `${data.origin}${FEDERAL_PATH}`,
          creator: { "@type": "Organization", name: "U.S. Office of Personnel Management" },
          publisher: { "@type": "Organization", name: SITE_NAME, url: `${data.origin}/` },
          temporalCoverage: String(data.year),
          spatialCoverage: "United States",
          isAccessibleForFree: true,
        },
      ])
    : html``;
  return html`${crumbs}
<h1>${data.year} GS pay scale: federal pay tables</h1>
<p class="lead">Official ${data.year} General Schedule (GS) pay tables from the U.S. Office of
Personnel Management: the base table and every locality pay area, by grade and step.</p>
${base}
<h2 id="localities">${data.year} GS locality pay tables</h2>
<ul class="columns">${list}</ul>
<section aria-labelledby="gs-guide-heading">
<h2 id="gs-guide-heading">How General Schedule grades, steps and locality pay work</h2>
<p>The General Schedule covers most white-collar federal civilian employees across 15 grades
(GS-1 through GS-15) and 10 steps within each grade. Waiting periods between steps follow a fixed
federal calendar: 1 year for steps 1–4, 2 years for steps 4–7 and 3 years for steps 7–10—so moving
from step 1 to step 10 within one grade takes 18 years unless an employee earns a quality step
increase or a grade promotion.</p>
<p>Locality pay adjusts the base table to reflect regional private-sector wages. Every metropolitan
area has its own OPM locality table, while areas outside named metros use the “Rest of U.S.”
table. Note that senior GS-15 steps in high-locality areas are capped by law at Level IV of the
Executive Schedule (marked with an asterisk in the table). Read our
<a href="/guides/federal-gs-locality-pay-guide">complete guide to the federal GS pay scale and locality pay</a>,
compare with <a href="/guides/teacher-vs-nurse-and-federal-pay">teacher and nurse pay</a>,
or estimate overtime deductions with the <a href="/no-tax-on-overtime-calculator">no tax on overtime calculator</a>.</p>
</section>
${va}${ld}`;
}

export interface GsLocalityData {
  table: PayTable;
  localities: PayTableInfo[];
  origin?: string;
}

export function gsLocalityPage(data: GsLocalityData): Html {
  const { table } = data;
  const name = table.family === "gs" ? "General Schedule base" : table.name;
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Federal pay", href: FEDERAL_PATH },
    { label: name },
  ]);
  const { low, high } = range(table);
  const others = data.localities
    .filter((t) => t.slug !== table.slug)
    .map((t) => html`<li><a href="${gsPath(t.slug)}">${t.name}</a></li>`);
  const summary =
    low !== null && high !== null
      ? html`<p class="lead">In ${table.year}, General Schedule annual pay in the ${name} locality pay
area runs from ${formatCents(low)} (GS-1, step 1) to ${formatCents(high)}.</p>`
      : "";
  const ld = data.origin
    ? jsonLdGraph([
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${data.origin}/` },
            {
              "@type": "ListItem",
              position: 2,
              name: "Federal pay",
              item: `${data.origin}${FEDERAL_PATH}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name,
              item: `${data.origin}${gsPath(table.slug)}`,
            },
          ],
        },
        {
          "@type": "Dataset",
          name: `${table.year} GS Pay Scale: ${name}`,
          description: `${table.year} General Schedule annual rates by grade and step for ${name}, from the U.S. Office of Personnel Management.`,
          url: `${data.origin}${gsPath(table.slug)}`,
          creator: { "@type": "Organization", name: "U.S. Office of Personnel Management" },
          temporalCoverage: String(table.year),
          isAccessibleForFree: true,
        },
      ])
    : html``;
  return html`${crumbs}
<h1>${table.year} GS pay: ${name}</h1>
${summary}
${payTableHtml(table, `${table.year} General Schedule annual rates by grade and step, ${name}`)}
${sourceFacts(table, "U.S. Office of Personnel Management")}
<p>New to federal pay tables? Read our <a href="/guides/federal-gs-locality-pay-guide">guide to federal GS grades, steps and locality pay</a>.</p>
<h2>Other locality pay areas</h2>
<ul class="columns">${others}</ul>${ld}`;
}

// ---------------------------------------------------------------- VA nurses

export function vaIndexPage(year: number, stations: VaStation[], origin?: string): Html {
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Federal pay", href: FEDERAL_PATH },
    { label: "VA nurse pay" },
  ]);
  const rows = stations.map(
    (s) => html`<tr><th scope="row"><a href="${vaStationPath(s.groupSlug)}">${s.name}</a></th>
<td>${s.stateName ?? "—"}</td><td>${s.tables}</td>
<td>${s.minCents === null ? "—" : formatCents(s.minCents)}</td>
<td>${s.maxCents === null ? "—" : formatCents(s.maxCents)}</td></tr>\n`,
  );
  const ld = origin
    ? jsonLdGraph([
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
            {
              "@type": "ListItem",
              position: 2,
              name: "Federal pay",
              item: `${origin}${FEDERAL_PATH}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "VA nurse pay",
              item: `${origin}${VA_NURSE_PATH}`,
            },
          ],
        },
        {
          "@type": "Dataset",
          name: `${year} VA Registered Nurse Locality Pay Schedules`,
          description: `Official ${year} Title 38 VA registered nurse locality pay schedules across ${stations.length} VA medical facilities.`,
          url: `${origin}${VA_NURSE_PATH}`,
          creator: { "@type": "Organization", name: "U.S. Department of Veterans Affairs" },
          publisher: { "@type": "Organization", name: SITE_NAME, url: `${origin}/` },
          temporalCoverage: String(year),
          spatialCoverage: "United States",
          isAccessibleForFree: true,
        },
      ])
    : html``;
  return html`${crumbs}
<h1>VA nurse pay ${year} by facility</h1>
<p class="lead">Each VA facility sets locality pay schedules for its registered nurses (Title 38).
These are the official ${year} schedules published by the VA Office of the Chief Human Capital
Officer, by facility (station).</p>
<div class="table-scroll" role="region" aria-label="VA facilities" tabindex="0">
<table class="listing">
<thead><tr><th scope="col">Facility</th><th scope="col">State</th><th scope="col">Schedules</th>
<th scope="col">Lowest</th><th scope="col">Highest</th></tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>
<section aria-labelledby="va-guide-heading">
<h2 id="va-guide-heading">How Title 38 VA nurse locality pay works</h2>
<p>Unlike General Schedule civil servants, Department of Veterans Affairs registered nurses are
paid under 38 U.S.C. Chapter 74 (Title 38) locality pay systems. Each VA medical center surveys
competing hospitals in its local labor market and publishes separate annual schedules by nurse
grade (Nurse I through Nurse V) and step—which is why two VA facilities in the same state can have
different pay tables. VA nurses also earn federal benefits (FERS pension, Thrift Savings Plan
matching, FEHB health insurance) and separate evening, night, weekend and holiday differentials.</p>
<p>Read our <a href="/guides/nurse-pay-scales-union-and-va-guide">guide to union hospital, VA Title 38 and state nurse pay scales</a>,
compare union hospital hourly tables on our <a href="/nurse-pay">hospital nurse pay page</a>,
or see our <a href="/guides/teacher-vs-nurse-and-federal-pay">public-sector pay comparison guide</a>.</p>
</section>${ld}`;
}

export function vaStationPage(
  name: string,
  tables: PayTable[],
  stationSlug?: string,
  origin?: string,
): Html {
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Federal pay", href: FEDERAL_PATH },
    { label: "VA nurse pay", href: VA_NURSE_PATH },
    { label: name },
  ]);
  const year = tables[0]?.year ?? "";
  const toc = tables.map((t) => html`<li><a href="#pay-${t.id}">${t.title}</a></li>`);
  const sections = tables.map(
    (t) => html`<section>
<h2>${t.title}</h2>
${t.area ? html`<p>Applies in: ${t.area}</p>` : ""}
${payTableHtml(t, `${t.title}, annual rates by grade and step`)}
${sourceFacts(t, "VA Office of the Chief Human Capital Officer")}
</section>`,
  );
  const ld =
    origin && stationSlug
      ? jsonLdGraph([
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
              {
                "@type": "ListItem",
                position: 2,
                name: "Federal pay",
                item: `${origin}${FEDERAL_PATH}`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: "VA nurse pay",
                item: `${origin}${VA_NURSE_PATH}`,
              },
              {
                "@type": "ListItem",
                position: 4,
                name,
                item: `${origin}${vaStationPath(stationSlug)}`,
              },
            ],
          },
          {
            "@type": "Dataset",
            name: `${name} VA Nurse Pay Schedule ${year}`,
            description: `${year} Title 38 registered nurse locality pay tables for ${name}, published by the VA Office of the Chief Human Capital Officer.`,
            url: `${origin}${vaStationPath(stationSlug)}`,
            creator: { "@type": "Organization", name: "U.S. Department of Veterans Affairs" },
            temporalCoverage: String(year),
            isAccessibleForFree: true,
          },
        ])
      : html``;
  return html`${crumbs}
<h1>${name}: nurse pay ${year}</h1>
<p class="lead">${tables.length} nurse locality pay schedules (annual rates by grade and step) for
this VA facility.</p>
<ul>${toc}</ul>
${sections}
<p>Compare with <a href="/nurse-pay">union hospital nurse pay scales</a> or read our
<a href="/guides/nurse-pay-scales-union-and-va-guide">guide to VA Title 38 and union nurse pay</a>.</p>${ld}`;
}
