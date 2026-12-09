/**
 * Trang tổng hợp điều khoản hợp đồng giáo viên (D-147): `/teacher-contracts` (các bang) và
 * `/teacher-contracts/{state}` (bảng mọi học khu của bang, sắp xếp được). Bảng là thẻ table thật,
 * đọc được khi tắt JavaScript; site.js sắp xếp tại chỗ, không JavaScript thì link tiêu đề cột
 * nhờ server sắp.
 */
import type { State, StateContractRow, StateContractStats } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { formatDate, plural } from "../format";
import { contractPath } from "./contract";
import { jsonForScript } from "./faq";
import { adSlot, breadcrumbs, type Html, type Site } from "./layout";

export const CONTRACTS_PATH = "/teacher-contracts";
/** Bang có ít hơn số này học khu thì không có trang tổng hợp. */
export const MIN_CONTRACT_DISTRICTS = 5;

export type ContractSort = "name" | "work" | "cap" | "personal" | "end";
export type SortDir = "asc" | "desc";
export const CONTRACT_SORTS: readonly ContractSort[] = ["name", "work", "cap", "personal", "end"];

export function contractsStatePath(
  slug: string,
  sort: ContractSort = "name",
  dir: SortDir = "asc",
) {
  const base = `${CONTRACTS_PATH}/${slug}`;
  return sort === "name" && dir === "asc" ? base : `${base}?sort=${sort}&dir=${dir}`;
}

/** Tích lũy không giới hạn xếp trên mọi trần có số khi sắp giảm dần. */
const UNLIMITED_RANK = 100_000;

function sortValue(r: StateContractRow, key: ContractSort): number | string | null {
  switch (key) {
    case "name":
      return r.name.toLowerCase();
    case "work":
      return r.workDays;
    case "cap":
      return r.sickUnlimited ? UNLIMITED_RANK : r.sickDaysMax;
    case "personal":
      return r.personalDays;
    case "end":
      return r.termEnd;
  }
}

/** Sắp ở server (khi không có JavaScript); ô thiếu số luôn xếp cuối. */
export function sortContracts(
  rows: StateContractRow[],
  key: ContractSort,
  dir: SortDir,
): StateContractRow[] {
  return [...rows].sort((a, b) => {
    const x = sortValue(a, key);
    const y = sortValue(b, key);
    if (x === null || y === null) {
      return Number(x === null) - Number(y === null);
    }
    const order =
      typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return dir === "asc" ? order : -order;
  });
}

function header(
  state: State,
  key: ContractSort,
  label: string,
  sort: ContractSort,
  dir: SortDir,
): Html {
  const first: SortDir = key === "name" ? "asc" : "desc";
  const active = sort === key;
  const next: SortDir = active ? (dir === "asc" ? "desc" : "asc") : first;
  const href = `${contractsStatePath(state.slug, key, next)}#contracts-table`;
  const link = html`<a href="${href}" data-sort-first="${first}">${label}</a>`;
  if (!active) {
    return html`<th scope="col">${link}</th>`;
  }
  return html`<th scope="col" aria-sort="${dir === "asc" ? "ascending" : "descending"}">${link}</th>`;
}

function cell(value: number | string | null, shown: string | null): Html {
  if (value === null || shown === null) {
    return html`<td data-sort-value="">—</td>`;
  }
  return html`<td data-sort-value="${value}">${shown}</td>`;
}

function median(stats: StateContractStats["workDays"]): string {
  return stats.value === null ? "—" : String(stats.value);
}

export interface ContractsStatePageData {
  state: State;
  rows: StateContractRow[];
  stats: StateContractStats;
  sort: ContractSort;
  dir: SortDir;
}

export function contractsStateTitle(state: State): string {
  return `${state.name} Teacher Contracts: Work Days, Sick Leave and Personal Days by District`;
}

export function contractsStateDescription(state: State, stats: StateContractStats): string {
  const parts: string[] = [];
  if (stats.workDays.value !== null) {
    parts.push(`median work year ${stats.workDays.value} days`);
  }
  if (stats.personalDays.value !== null) {
    parts.push(`${stats.personalDays.value} personal days`);
  }
  const what = parts.length > 0 ? ` (${parts.join(", ")})` : "";
  return `Teacher contract terms for ${stats.districts} ${state.name} school districts${what}, each quoted from the district's collective bargaining agreement.`;
}

function contractsLd(
  site: Site,
  crumbs: { name: string; path: string }[],
  listName: string,
  listItems: { name: string; path: string }[],
): Html {
  const graph: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((it, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: it.name,
        item: `${site.origin}${it.path}`,
      })),
    },
  ];
  if (listItems.length > 0) {
    graph.push({
      "@type": "ItemList",
      name: listName,
      numberOfItems: listItems.length,
      itemListElement: listItems.slice(0, 25).map((it, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: it.name,
        url: `${site.origin}${it.path}`,
      })),
    });
  }
  const ld = jsonForScript({
    "@context": "https://schema.org",
    "@graph": graph,
  });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

export function contractsStatePage(site: Site, data: ContractsStatePageData): Html {
  const { state, stats, sort, dir } = data;
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Teacher contracts", href: CONTRACTS_PATH },
    { label: state.name },
  ]);
  const sorted = sortContracts(data.rows, sort, dir);
  const rows = sorted.map((r) => {
    const cap = r.sickUnlimited
      ? "No limit"
      : r.sickDaysMax === null
        ? null
        : String(r.sickDaysMax);
    return html`<tr>
<th scope="row" data-sort-value="${r.name.toLowerCase()}"><a href="${contractPath(state.slug, r.slug)}">${r.name}</a>${r.city ? html` <span class="muted">${r.city}</span>` : html``}</th>
${cell(r.workDays, r.workDays === null ? null : String(r.workDays))}${cell(sortValue(r, "cap"), cap)}${cell(r.personalDays, r.personalDays === null ? null : String(r.personalDays))}${cell(r.termEnd, r.termEnd ? formatDate(r.termEnd) : null)}
</tr>
`;
  });
  const unlimited =
    stats.sickUnlimited > 0
      ? html` ${plural(stats.sickUnlimited, "district allows", "districts allow")} unlimited accumulation.`
      : html``;
  return html`${crumbs}
<h1>${contractsStateTitle(state)}</h1>
<p class="lede">Terms from the teachers’ collective bargaining agreements of ${plural(stats.districts, "school district", "school districts")} in ${state.name}. Each figure links to the district’s page, where the contract wording is quoted with its page number.</p>
<dl class="facts">
<div><dt>Median work year</dt><dd>${median(stats.workDays)} days</dd></div>
<div><dt>Median sick leave cap</dt><dd>${median(stats.sickDaysMax)} days</dd></div>
<div><dt>Median personal days</dt><dd>${median(stats.personalDays)}</dd></div>
</dl>
<p class="muted">Medians count only districts where the term could be read.${unlimited}</p>
${adSlot(site, "below-summary")}
<div class="table-scroll" role="region" aria-label="Teacher contract terms by district" tabindex="0">
<table class="districts" id="contracts-table" data-sortable="true">
<caption>Select a column heading to sort. A dash means the term could not be read with confidence from the agreement.</caption>
<thead><tr>${header(state, "name", "District", sort, dir)}${header(state, "work", "Work days", sort, dir)}${header(state, "cap", "Sick leave cap (days)", sort, dir)}${header(state, "personal", "Personal days", sort, dir)}${header(state, "end", "Contract ends", sort, dir)}</tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>
<p class="muted">Terms are read automatically from each agreement and shown only when the reading is unambiguous. The agreement governs; see the <a href="/methodology">methodology</a>.</p>
${adSlot(site, "page-end")}
${contractsLd(
  site,
  [
    { name: "Home", path: "/" },
    { name: "Teacher contracts", path: CONTRACTS_PATH },
    { name: state.name, path: contractsStatePath(state.slug) },
  ],
  `${state.name} teacher contracts`,
  sorted.map((r) => ({ name: r.name, path: contractPath(state.slug, r.slug) })),
)}`;
}

export function contractsHubPage(
  site: Site,
  states: { name: string; slug: string; districts: number }[],
): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Teacher contracts" }]);
  const items = states.map(
    (s) =>
      html`<li><a href="${contractsStatePath(s.slug)}">${s.name}</a> <span class="muted">${plural(s.districts, "district", "districts")}</span></li>`,
  );
  return html`${crumbs}
<h1>Teacher Contracts by State: Work Days, Sick Leave and Personal Days</h1>
<p class="lede">How many days teachers work, how much sick leave they can bank and how many personal days they get, read from each school district’s collective bargaining agreement.</p>
<ul class="result-list">
${items}</ul>
<section aria-labelledby="contracts-guide-heading">
<h2 id="contracts-guide-heading">What collective bargaining agreements cover beyond base pay</h2>
<p>Two school districts with identical salary schedules can offer very different working conditions.
Published teacher contracts set the rules behind the paycheck:</p>
<ul>
<li><strong>Contract work days:</strong> Most public school contracts run roughly 180 to 195 work days per year; working ten extra days for the same annual salary lowers the effective daily rate by more than 5%.</li>
<li><strong>Sick leave accumulation caps:</strong> Some districts cap unused sick days at 90 to 180 days, while others allow unlimited banking that can later offset retirement service credit or earn a severance payout.</li>
<li><strong>Personal days and contract duration:</strong> Personal leave days and multi-year contract expiration dates tell you when the next round of salary negotiations will reopen.</li>
</ul>
<p>Read our <a href="/guides/teacher-contract-days-and-hours">guide to teacher contract days, hours and daily rates</a>, or compare districts side by side with <a href="/compare">Compare</a>.</p>
</section>
${adSlot(site, "page-end")}
${contractsLd(
  site,
  [
    { name: "Home", path: "/" },
    { name: "Teacher contracts", path: CONTRACTS_PATH },
  ],
  "Teacher contracts by state",
  states.map((s) => ({ name: `${s.name} teacher contracts`, path: contractsStatePath(s.slug) })),
)}`;
}
