/**
 * Trang xếp hạng (PLAN Công đoạn 11, đợt 3): phụ cấp HLV theo bang và theo môn
 * (`/coaching-stipends`, `/coaching-stipends/{state}`), lương dạy thay theo bang
 * (`/substitute-teacher-pay`, `/substitute-teacher-pay/{state}`). Số liệu lấy thẳng từ các bảng
 * đã đăng; mỗi ô dẫn về trang của học khu, nơi có bảng đầy đủ và tài liệu gốc.
 */
import { median, type State, type StipendLine, type SubstituteRate } from "@pay-schedules/db";
import { html } from "hono/html";
import { formatCents } from "../format";
import { coachingPath, substitutePath } from "./extra";
import { adSlot, breadcrumbs, type Html, type Site } from "./layout";

export const COACHING_RANKING_PATH = "/coaching-stipends";
export const SUBSTITUTE_RANKING_PATH = "/substitute-teacher-pay";
/** Một bang có trang xếp hạng riêng khi có ít nhất chừng này học khu (PLAN: đủ để so sánh). */
export const MIN_DISTRICTS = 5;

export const SPORTS = [
  { key: "football", label: "Head football", word: /\bfootball\b/i },
  { key: "basketball", label: "Head basketball", word: /\bbasketball\b/i },
  { key: "baseball", label: "Head baseball", word: /\bbaseball\b/i },
  { key: "volleyball", label: "Head volleyball", word: /\bvolleyball\b/i },
  { key: "band", label: "Band director", word: /\bband\b/i },
] as const;

export type SportKey = (typeof SPORTS)[number]["key"];

const NOT_HEAD =
  /\b(assistant|asst|assist|jv|junior varsity|junior high|jr\.?|freshman|frosh|middle|ms|7th|8th|9th|elementary|elem|intermediate|sub[\s-]?varsity|co-?head|second|2nd|volunteer|grade|level ii|aide)\b/i;
const HEAD = /\b(head|varsity|hs|high school|director)\b/i;

/**
 * Môn của một hàng khi hàng là người phụ trách chính ở cấp trung học (head varsity coach, band
 * director); null với trợ lý, cấp cơ sở, hay hàng khác.
 */
export function sportOf(label: string): SportKey | null {
  if (NOT_HEAD.test(label)) {
    return null;
  }
  for (const s of SPORTS) {
    if (!s.word.test(label)) {
      continue;
    }
    if (s.key === "band") {
      return /\bband\b.*\bdirector\b|\bdirector\b.*\bbands?\b|\bhead band\b/i.test(label)
        ? "band"
        : null;
    }
    return HEAD.test(label) || label.trim().split(/\s+/).length <= 2 ? s.key : null;
  }
  return null;
}

export interface DistrictStipends {
  districtName: string;
  districtSlug: string;
  stateCode: string;
  stateName: string;
  stateSlug: string;
  schoolYear: string;
  /** Mức cao nhất in cho người phụ trách chính của mỗi môn. */
  amounts: Partial<Record<SportKey, number>>;
}

export function byDistrict(lines: StipendLine[]): DistrictStipends[] {
  const out = new Map<string, DistrictStipends>();
  for (const l of lines) {
    const sport = sportOf(l.label);
    if (!sport) {
      continue;
    }
    const key = `${l.stateSlug}/${l.districtSlug}`;
    const d = out.get(key) ?? {
      districtName: l.districtName,
      districtSlug: l.districtSlug,
      stateCode: l.stateCode,
      stateName: l.stateName,
      stateSlug: l.stateSlug,
      schoolYear: l.schoolYear,
      amounts: {},
    };
    d.amounts[sport] = Math.max(d.amounts[sport] ?? 0, l.maxCents);
    out.set(key, d);
  }
  return [...out.values()];
}

function sportMedian(rows: DistrictStipends[], sport: SportKey): number | null {
  return median(rows.map((r) => r.amounts[sport]).filter((v): v is number => v !== undefined));
}

function money(cents: number | null | undefined): string {
  return cents === null || cents === undefined ? "—" : formatCents(cents);
}

function cell(d: DistrictStipends, sport: SportKey): Html {
  const v = d.amounts[sport];
  return v === undefined
    ? html`<td class="empty">—<span class="visually-hidden"> Not listed</span></td>`
    : html`<td data-cents="${v}">${formatCents(v)}</td>`;
}

const STIPEND_NOTE = html`<p class="note">Amounts are the highest stipend each district lists for
the head varsity coach of the sport (or the band director). Districts that pay by years of
experience list several amounts; the top one is shown. Districts that do not list a sport show a
dash. Each district links to its full stipend table and source document.</p>`;

function stipendTable(rows: DistrictStipends[], caption: string, showState: boolean): Html {
  const head = SPORTS.map((s) => html`<th scope="col">${s.label}</th>`);
  const body = rows.map(
    (
      d,
    ) => html`<tr><th scope="row"><a href="${coachingPath(d.stateSlug, d.districtSlug)}">${d.districtName}</a></th>
${showState ? html`<td>${d.stateCode}</td>` : ""}${SPORTS.map((s) => cell(d, s.key))}</tr>\n`,
  );
  return html`<div class="table-scroll" role="region" aria-label="${caption}" tabindex="0">
<table class="listing">
<caption>${caption}</caption>
<thead><tr><th scope="col">District</th>${showState ? html`<th scope="col">State</th>` : ""}${head}</tr></thead>
<tbody>
${body}</tbody>
</table>
</div>`;
}

export function sortByFootball(rows: DistrictStipends[]): DistrictStipends[] {
  return [...rows].sort(
    (a, b) =>
      (b.amounts.football ?? -1) - (a.amounts.football ?? -1) ||
      (b.amounts.basketball ?? -1) - (a.amounts.basketball ?? -1) ||
      a.districtName.localeCompare(b.districtName),
  );
}

export interface StateGroup<T> {
  state: State;
  rows: T[];
}

interface InState {
  stateCode: string;
  stateName: string;
  stateSlug: string;
}

export function groupByState<T extends InState>(rows: T[]): StateGroup<T>[] {
  const out = new Map<string, StateGroup<T>>();
  for (const r of rows) {
    const g = out.get(r.stateCode) ?? {
      state: { code: r.stateCode, name: r.stateName, slug: r.stateSlug },
      rows: [],
    };
    g.rows.push(r);
    out.set(r.stateCode, g);
  }
  return [...out.values()].sort((a, b) => b.rows.length - a.rows.length);
}

function stateLink(base: string, g: StateGroup<unknown>): Html {
  return g.rows.length >= MIN_DISTRICTS
    ? html`<a href="${base}/${g.state.slug}">${g.state.name}</a>`
    : html`${g.state.name}`;
}

export function coachingHubPage(site: Site, rows: DistrictStipends[]): Html {
  const groups = groupByState(rows);
  const stateRows = groups.map(
    (
      g,
    ) => html`<tr><th scope="row">${stateLink(COACHING_RANKING_PATH, g)}</th><td>${g.rows.length}</td>
<td>${money(sportMedian(g.rows, "football"))}</td>
<td>${money(sportMedian(g.rows, "basketball"))}</td></tr>\n`,
  );
  const top = sortByFootball(rows.filter((r) => r.amounts.football !== undefined)).slice(0, 25);
  return html`${breadcrumbs([{ label: "Home", href: "/" }, { label: "Coaching stipends" }])}
<h1>High school coaching stipends by state and sport</h1>
<p class="lead">What school districts pay head coaches and band directors on top of salary, from
${rows.length} districts' published stipend schedules.</p>
${adSlot(site, "below-summary")}
<h2>By state</h2>
<div class="table-scroll" role="region" aria-label="Coaching stipends by state" tabindex="0">
<table class="listing">
<thead><tr><th scope="col">State</th><th scope="col">Districts</th>
<th scope="col">Median head football</th><th scope="col">Median head basketball</th></tr></thead>
<tbody>
${stateRows}</tbody>
</table>
</div>
<h2>Highest head football coach stipends</h2>
${stipendTable(top, "Top 25 districts by head football coach stipend", true)}
<section aria-labelledby="coaching-context-heading">
<h2 id="coaching-context-heading">How high school coaching stipends are structured</h2>
<p>School districts set extra-duty stipends in one of three ways: a flat annual dollar amount per
sport, a percentage of the base teacher salary schedule (often tied to BA step 1), or a separate
experience ladder where veteran coaches move up steps each season. Large suburban districts often
pay a separate athletic coordinator supplement or extended-year contract days on top of the
coaching stipend.</p>
<p>Base salary schedules exclude coaching pay. For a closer look at extra-duty pay, department
chair stipends and longevity bonuses, read our
<a href="/guides/teacher-stipends-longevity-extra-duty-pay">guide to teacher stipends and extra-duty pay</a>.</p>
</section>
${STIPEND_NOTE}
${adSlot(site, "page-end")}`;
}

export function coachingStatePage(site: Site, state: State, rows: DistrictStipends[]): Html {
  const sorted = sortByFootball(rows);
  const medians = SPORTS.map(
    (s) => html`<li>${s.label}: <strong>${money(sportMedian(rows, s.key))}</strong></li>`,
  );
  return html`${breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Coaching stipends", href: COACHING_RANKING_PATH },
    { label: state.name },
  ])}
<h1>${state.name} High School Coaching Stipends by District</h1>
<p class="lead">Stipends ${rows.length} ${state.name} school districts pay head coaches and band
directors, from each district's published stipend schedule. Median across these districts:</p>
<ul>${medians}</ul>
${adSlot(site, "below-summary")}
${stipendTable(sorted, `${state.name} coaching stipends by district`, false)}
${STIPEND_NOTE}
${adSlot(site, "page-end")}`;
}

function substituteTable(rows: SubstituteRate[], caption: string, showState: boolean): Html {
  const body = rows.map(
    (
      r,
    ) => html`<tr><th scope="row"><a href="${substitutePath(r.stateSlug, r.districtSlug)}">${r.districtName}</a></th>
${showState ? html`<td>${r.stateCode}</td>` : ""}<td data-cents="${r.minCents}">${formatCents(r.minCents)}</td><td data-cents="${r.maxCents}">${formatCents(r.maxCents)}</td><td>${r.schoolYear}</td></tr>\n`,
  );
  return html`<div class="table-scroll" role="region" aria-label="${caption}" tabindex="0">
<table class="listing">
<caption>${caption}</caption>
<thead><tr><th scope="col">District</th>${showState ? html`<th scope="col">State</th>` : ""}
<th scope="col">Lowest daily rate</th><th scope="col">Highest daily rate</th><th scope="col">School year</th></tr></thead>
<tbody>
${body}</tbody>
</table>
</div>`;
}

const SUBSTITUTE_NOTE = html`<p class="note">Daily pay for substitute teachers as printed by each
district. Where a district lists several rates (by degree, certification or long-term
assignments), the lowest and highest are shown. Each district links to its full rate list and
source document.</p>`;

export function substituteHubPage(site: Site, rows: SubstituteRate[]): Html {
  const groups = groupByState(rows);
  const stateRows = groups.map(
    (
      g,
    ) => html`<tr><th scope="row">${stateLink(SUBSTITUTE_RANKING_PATH, g)}</th><td>${g.rows.length}</td>
<td>${money(median(g.rows.map((r) => r.minCents)))}</td><td>${money(median(g.rows.map((r) => r.maxCents)))}</td></tr>\n`,
  );
  const top = [...rows].sort((a, b) => b.maxCents - a.maxCents).slice(0, 25);
  return html`${breadcrumbs([{ label: "Home", href: "/" }, { label: "Substitute teacher pay" }])}
<h1>Substitute teacher pay by state and district</h1>
<p class="lead">Daily pay for substitute teachers from ${rows.length} school districts' published
rates.</p>
${adSlot(site, "below-summary")}
<h2>By state</h2>
<div class="table-scroll" role="region" aria-label="Substitute pay by state" tabindex="0">
<table class="listing">
<thead><tr><th scope="col">State</th><th scope="col">Districts</th>
<th scope="col">Median lowest daily rate</th><th scope="col">Median highest daily rate</th></tr></thead>
<tbody>
${stateRows}</tbody>
</table>
</div>
<h2>Highest substitute daily rates</h2>
${substituteTable(top, "Top 25 districts by highest substitute daily rate", true)}
<section aria-labelledby="sub-context-heading">
<h2 id="sub-context-heading">Why substitute daily rates vary inside the same district</h2>
<p>Most school districts publish several tiers of daily substitute pay rather than a single flat
rate. The lowest rate typically covers day-to-day coverage by a non-certified or emergency-permit
substitute, while higher tiers reward licensed teachers, retired district educators, building-based
permanent subs and <strong>long-term assignments</strong> (often kicking in after 10 to 20
consecutive days in the same classroom, when lesson planning and grading are expected).</p>
<p>For a detailed breakdown of day-to-day vs. long-term tiers, half-day rules and how substitute
pay compares with salaried teachers’ daily rates, read our
<a href="/guides/substitute-teacher-pay-explained">substitute teacher pay guide</a>.</p>
</section>
${SUBSTITUTE_NOTE}
${adSlot(site, "page-end")}`;
}

export function substituteStatePage(site: Site, state: State, rows: SubstituteRate[]): Html {
  return html`${breadcrumbs([
    { label: "Home", href: "/" },
    { label: "Substitute teacher pay", href: SUBSTITUTE_RANKING_PATH },
    { label: state.name },
  ])}
<h1>${state.name} Substitute Teacher Pay by District</h1>
<p class="lead">Daily substitute teacher pay in ${rows.length} ${state.name} school districts.
Median lowest daily rate: <strong>${money(median(rows.map((r) => r.minCents)))}</strong>; median
highest: <strong>${money(median(rows.map((r) => r.maxCents)))}</strong>.</p>
${adSlot(site, "below-summary")}
${substituteTable(rows, `${state.name} substitute teacher daily pay by district`, false)}
${SUBSTITUTE_NOTE}
${adSlot(site, "page-end")}`;
}
