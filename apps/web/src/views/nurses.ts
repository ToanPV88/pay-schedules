/**
 * Trang lương y tá theo đơn vị (PLAN Công đoạn 11, đợt 2, D-128): `/nurse-pay` và
 * `/nurse-pay/{state}/{đơn vị}`. Bảng là thẻ table thật, đúng như hợp đồng in (lương theo giờ);
 * không quy đổi ra lương năm.
 */
import type { NurseEmployer, NurseEmployerSummary, NurseTable } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents } from "../format";
import { jsonForScript } from "./faq";
import { adSlot, breadcrumbs, type Html, type Site } from "./layout";

export const NURSE_PATH = "/nurse-pay";

export function nurseEmployerPath(stateSlug: string, slug: string): string {
  return `${NURSE_PATH}/${stateSlug}/${slug}`;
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

const EFFECTIVE = /^Effective (\d{1,2})\/(\d{1,2})\/(\d{4})$/;

/**
 * Cột đang áp dụng hôm nay: cột có ngày hiệu lực muộn nhất mà không sau `today`; nếu không có cột
 * nào như vậy thì cột đầu ("Current", "Upon ratification"...).
 */
export function columnInForce(cols: string[], today: string): number {
  let best = -1;
  let bestDate = "";
  cols.forEach((c, j) => {
    const m = EFFECTIVE.exec(c);
    if (!m) {
      return;
    }
    const iso = `${m[3]}-${(m[1] ?? "").padStart(2, "0")}-${(m[2] ?? "").padStart(2, "0")}`;
    if (iso <= today && iso >= bestDate) {
      best = j;
      bestDate = iso;
    }
  });
  return Math.max(best, 0);
}

export function nurseTableHtml(table: NurseTable, caption: string, inForce: number): Html {
  const head = table.cols.map(
    (c, j) => html`<th scope="col"${j === inForce ? html` class="current"` : ""}>${c}</th>`,
  );
  const rows = table.rows.map((label, i) => {
    const cells = (table.cells[i] ?? []).map((cents) =>
      cents === null
        ? html`<td class="empty">—<span class="visually-hidden"> No rate in the source</span></td>`
        : html`<td data-cents="${cents}">${formatCents(cents)}</td>`,
    );
    return html`<tr><th scope="row">${label}</th>${cells}</tr>\n`;
  });
  return html`<div class="table-scroll" role="region" aria-label="${caption}" tabindex="0">
<table class="schedule" id="nurse-${table.id}">
<caption>${caption}</caption>
<thead><tr><th scope="col">${table.rowHeader}</th>${head}</tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Mức khởi điểm và cao nhất của bảng đầu, ở cột đang áp dụng. */
export function startAndTop(table: NurseTable): {
  start: number | null;
  top: number | null;
  col: string;
} {
  const j = columnInForce(table.cols, today());
  const column = table.cells.map((row) => row[j] ?? null).filter((c): c is number => c !== null);
  return {
    start: column[0] ?? null,
    top: column.length ? Math.max(...column) : null,
    col: table.cols[j] ?? "",
  };
}

export function nurseTitle(e: NurseEmployer, tables: NurseTable[]): string {
  const lpnOnly = tables.every((t) => t.title.startsWith("LPN"));
  return `${e.name} ${lpnOnly ? "LPN" : "Nurse"} Pay Scale`;
}

export function nurseDescription(e: NurseEmployer, tables: NurseTable[]): string {
  const first = tables[0];
  const s = first ? startAndTop(first) : null;
  const span =
    s && s.start !== null && s.top !== null
      ? `: ${formatCents(s.start)} to ${formatCents(s.top)} an hour`
      : "";
  return `${e.name} (${e.stateCode}) registered nurse hourly wage scale by step${span}, from the union contract published by the ${e.unionName}.`;
}

export function nurseEmployerPage(site: Site, e: NurseEmployer, tables: NurseTable[]): Html {
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Nurse pay", href: NURSE_PATH },
    { label: e.name },
  ]);
  const now = today();
  const first = tables[0];
  const s = first ? startAndTop(first) : null;
  const lede =
    s && s.start !== null && s.top !== null
      ? html`<p>Under the union contract, ${first?.title.startsWith("LPN") ? "licensed practical nurses" : "registered nurses"} start at <strong>${formatCents(s.start)} an hour</strong> and reach <strong>${formatCents(s.top)} an hour</strong> at the top step${s.col ? html` (${s.col.replace(/^Effective/, "rates effective")})` : ""}.</p>`
      : html``;
  const sections = tables.map((t) => {
    const url = safeHttpUrl(t.sourceUrl);
    const link = url
      ? html`<a href="${url}" rel="nofollow noopener">contract PDF</a>`
      : html`${t.sourceUrl}`;
    return html`<section>
<h2>${t.title}</h2>
${nurseTableHtml(t, `${e.name}: ${t.title}, hourly rates by step`, columnInForce(t.cols, now))}
<dl class="facts source">
<div><dt>Source</dt><dd>${link}${t.sourcePage ? `, page ${t.sourcePage}` : ""}, published by the ${e.unionName}</dd></div>
<div><dt>Retrieved</dt><dd>${dateText(t.fetchedAt)}</dd></div>
</dl>
</section>`;
  });
  const unit = safeHttpUrl(e.unitUrl);
  const pageUrl = `${site.origin}${nurseEmployerPath(e.stateSlug, e.slug)}`;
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
            { "@type": "ListItem", position: 3, name: e.name, item: pageUrl },
          ],
        },
        {
          "@type": "Dataset",
          name: nurseTitle(e, tables),
          description: nurseDescription(e, tables),
          url: pageUrl,
          creator: { "@type": "Organization", name: e.unionName },
          publisher: { "@type": "Organization", name: SITE_NAME, url: `${site.origin}/` },
          spatialCoverage: e.stateName,
          isAccessibleForFree: true,
        },
      ],
    }),
  )}</script>`;
  return html`${crumbs}
<h1>${nurseTitle(e, tables)}</h1>
<p class="lede">${e.stateName}</p>
${lede}
<p>Hourly rates as printed in the collective bargaining agreement between ${e.name} and the
${e.unionName}. Each column is a pay rate that takes effect on the date shown; the highlighted
column is the one in effect today.${unit ? html` <a href="${unit}" rel="nofollow noopener">Union page for this unit</a>.` : ""}</p>
${adSlot(site, "below-summary")}
${sections}
<p>Compare with <a href="${NURSE_PATH}">all union hospital nurse pay scales</a>, <a href="/va-nurse-pay">VA nurse pay</a>, or read our <a href="/guides/nurse-pay-scales-union-and-va-guide">nurse pay scales guide</a>.</p>
${adSlot(site, "page-end")}${ld}`;
}

export function nurseIndexPage(
  site: Site,
  employers: NurseEmployerSummary[],
  stateSection: Html | null = null,
): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Nurse pay" }]);
  const rows = employers.map(
    (
      e,
    ) => html`<tr><th scope="row"><a href="${nurseEmployerPath(e.stateSlug, e.slug)}">${e.name}</a></th>
<td>${e.stateName}</td>
<td>${e.minCents === null ? "—" : formatCents(e.minCents)}</td>
<td>${e.maxCents === null ? "—" : formatCents(e.maxCents)}</td></tr>\n`,
  );
  const graph: Record<string, unknown>[] = [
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
      ],
    },
  ];
  if (employers.length > 0) {
    graph.push({
      "@type": "ItemList",
      name: "Hospital union nurse pay scales",
      numberOfItems: employers.length,
      itemListElement: employers.slice(0, 15).map((e, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: e.name,
        url: `${site.origin}${nurseEmployerPath(e.stateSlug, e.slug)}`,
      })),
    });
  }
  const ld = html`<script type="application/ld+json">${raw(jsonForScript({ "@context": "https://schema.org", "@graph": graph }))}</script>`;
  return html`${crumbs}
<h1>Nurse pay scales by hospital</h1>
<p class="lead">Hourly wage scales for nurses from union contracts, by hospital and employer.
Rates are shown as printed in each contract. Federal VA nurse pay is on the
<a href="/va-nurse-pay">VA nurse pay</a> page.</p>
${adSlot(site, "below-summary")}
${
  employers.length
    ? html`<div class="table-scroll" role="region" aria-label="Employers" tabindex="0">
<table class="listing">
<thead><tr><th scope="col">Employer</th><th scope="col">State</th>
<th scope="col">Lowest hourly rate</th><th scope="col">Highest hourly rate</th></tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>`
    : ""
}
${stateSection ?? ""}
<h2 id="how-to-read">How to read a nurse wage scale</h2>
<p>Union contracts for hospital nurses usually set an hourly rate for each step, where a step stands
for years of experience as a registered nurse. A nurse hired with experience is placed on a step
according to the contract’s rules for credited experience, then moves up one step each year,
typically on the anniversary of hire. The lowest and highest rates above are the first and last
steps of the scale in force.</p>
<p>State government pay plans work differently: they list a range for each job class, often as a
monthly or annual amount, and the agency sets pay within the range. Units are shown on each
state’s page, so compare hourly with hourly and monthly with monthly.</p>
<p>Base rates do not include shift, weekend, charge or certification differentials, overtime or
on-call pay, which contracts list separately and which can add substantially to earnings. The
source contract governs; each page links to it. Read our
<a href="/guides/nurse-pay-scales-union-and-va-guide">complete guide to union hospital, VA Title 38 and state nurse pay scales</a>,
compare with <a href="/guides/teacher-vs-nurse-and-federal-pay">teacher and federal pay</a>,
browse <a href="/va-nurse-pay">VA nurse pay by facility</a>, or use the
<a href="/no-tax-on-overtime-calculator">no tax on overtime calculator</a> for hourly nurses.</p>${ld}`;
}
