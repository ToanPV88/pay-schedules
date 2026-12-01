/**
 * Trang theo ngành và Employer Hub (D-166): `/teachers`, `/{ngành}`, `/{ngành}/{bang}`,
 * `/{ngành}/{bang}/{employer}`, `/employers/{bang}/{employer}`. Chỉ dựng từ dữ liệu đã qua đủ cổng
 * publish (packages/db/src/employers.ts). Số liệu hiện đúng như tài liệu in; quy đổi sang năm chỉ khi
 * có căn cứ và luôn nói căn cứ (annualEquivalent).
 */
import {
  annualEquivalent,
  EMPLOYERS_PATH,
  type Employer,
  type EmployerOccupationSummary,
  type EmployerSchedule,
  OCCUPATIONS,
  type OccupationAvailability,
  type OccupationDef,
  type OccupationEmployerItem,
  type OccupationRate,
  type OccupationStateCount,
  ratePayBasisDef,
  type StateCount,
} from "@pay-schedules/db";
import { html } from "hono/html";
import { formatCents, formatDate, plural, safeHttpUrl } from "../format";
import { breadcrumbs, type Html } from "./layout";

export const TEACHERS_PATH = "/teachers";

export function occupationPath(slug: string, stateSlug?: string, employerSlug?: string): string {
  return [`/${slug}`, stateSlug, employerSlug].filter(Boolean).join("/");
}

export function employerHubPath(stateSlug: string, employerSlug: string): string {
  return `${EMPLOYERS_PATH}/${stateSlug}/${employerSlug}`;
}

function occupationDef(slug: string): OccupationDef {
  const def = OCCUPATIONS.find((o) => o.slug === slug);
  if (!def) {
    throw new Error(`unknown occupation: ${slug}`);
  }
  return def;
}

const HOME = { label: "Home", href: "/" };

// ---------------------------------------------------------------- /teachers

export interface TeachersHubData {
  states: StateCount[];
  districtsWithSchedule: number;
}

/** Trang danh mục giáo viên: dẫn tới các trang bang và học khu hiện có, không lặp nội dung chúng. */
export function teachersHubPage(data: TeachersHubData): Html {
  const crumbs = breadcrumbs([HOME, { label: "Teachers" }]);
  const states = data.states
    .filter((s) => s.withSchedule > 0)
    .map(
      (s) =>
        html`<li><a href="/${s.slug}">${s.name}</a> <span class="muted">${plural(s.withSchedule, "district", "districts")}</span></li>`,
    );
  return html`${crumbs}
<h1>Teacher salary schedules</h1>
<p class="lead">Official teacher salary schedules from ${data.districtsWithSchedule.toLocaleString("en-US")}
public school districts. Pick a state to find a district, or use a tool below.</p>
<h2>Browse by state</h2>
<ul class="columns">${states}</ul>
<h2>Related teacher pay</h2>
<ul>
<li><a href="/rankings">Teacher salary rankings</a></li>
<li><a href="/coaching-stipends">Coaching stipends</a></li>
<li><a href="/substitute-teacher-pay">Substitute teacher pay</a></li>
<li><a href="/teacher-contracts">Teacher contracts</a></li>
<li><a href="/calculator">Salary calculator</a> and <a href="/compare">district comparison</a></li>
</ul>`;
}

// ---------------------------------------------------------------- hub ngành, bang

export function occupationHubPage(slug: string, states: OccupationStateCount[]): Html {
  const def = occupationDef(slug);
  const crumbs = breadcrumbs([HOME, { label: def.label }]);
  const items = states.map(
    (s) =>
      html`<li><a href="${occupationPath(slug, s.stateSlug)}">${s.stateName}</a> <span class="muted">${plural(s.employers, "employer", "employers")}</span></li>`,
  );
  return html`${crumbs}
<h1>${def.labelSingular} pay schedules</h1>
<p class="lead">Official ${def.label.toLowerCase()} pay schedules published by cities, counties and
other public employers, with a link to each source document.</p>
<h2>Browse by state</h2>
<ul class="columns">${items}</ul>`;
}

export function occupationStatePage(
  slug: string,
  state: { name: string; slug: string },
  employers: OccupationEmployerItem[],
): Html {
  const def = occupationDef(slug);
  const crumbs = breadcrumbs([
    HOME,
    { label: def.label, href: occupationPath(slug) },
    { label: state.name },
  ]);
  const rows = employers.map(
    (
      e,
    ) => html`<tr><th scope="row"><a href="${occupationPath(slug, state.slug, e.slug)}">${e.name}</a></th>
<td>${formatDate(e.latestEffective)}</td><td>${e.rateCount}</td></tr>\n`,
  );
  return html`${crumbs}
<h1>${state.name} ${def.labelSingular.toLowerCase()} pay schedules</h1>
<p class="lead">${plural(employers.length, "employer", "employers")} in ${state.name} with an
official ${def.labelSingular.toLowerCase()} pay schedule.</p>
<div class="table-scroll" role="region" aria-label="Employers" tabindex="0">
<table class="listing">
<thead><tr><th scope="col">Employer</th><th scope="col">Effective</th><th scope="col">Pay rates</th></tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>`;
}

// ---------------------------------------------------------------- trang employer × ngành

function rateCell(rate: OccupationRate): Html {
  if (rate.amountCents === null) {
    return html`<td>${rate.note ?? "—"}</td>`;
  }
  const basis = ratePayBasisDef(rate.payBasis);
  const unit =
    rate.payBasis === "stipend"
      ? `stipend, ${rate.stipendPeriod?.replace("_", " ") ?? ""}`
      : basis.unit;
  const eq = annualEquivalent(rate);
  const note = eq
    ? html`<br><small class="muted">≈ ${formatCents(eq.cents)} per year, ${eq.source === "document" ? "using" : "based on"} ${eq.basis}</small>`
    : "";
  return html`<td>${formatCents(rate.amountCents)} <small>${unit}</small>${note}</td>`;
}

/** Nhóm dòng lương theo chức danh/grade/lane, mỗi nhóm là một hàng với các bậc theo cột. */
function pivot(
  rates: OccupationRate[],
): { key: string; head: OccupationRate; byStep: Map<number, OccupationRate[]> }[] {
  const groups = new Map<
    string,
    { key: string; head: OccupationRate; byStep: Map<number, OccupationRate[]> }
  >();
  for (const r of rates) {
    const key = `${r.classificationId}|${r.grade ?? ""}|${r.lane ?? ""}`;
    let g = groups.get(key);
    if (!g) {
      g = { key, head: r, byStep: new Map() };
      groups.set(key, g);
    }
    const cell = g.byStep.get(r.stepPos) ?? [];
    cell.push(r);
    g.byStep.set(r.stepPos, cell);
  }
  return [...groups.values()];
}

function scheduleTable(schedule: EmployerSchedule): Html {
  const groups = pivot(schedule.rates);
  const steps = new Map<number, string>();
  for (const r of schedule.rates) {
    steps.set(r.stepPos, r.stepLabel);
  }
  const positions = [...steps.keys()].sort((a, b) => a - b);
  const head = positions.map((p) => html`<th scope="col">${steps.get(p)}</th>`);
  const rows = groups.map((g) => {
    const label = [g.head.title, g.head.grade ? `Grade ${g.head.grade}` : null, g.head.lane]
      .filter(Boolean)
      .join(" · ");
    const cells = positions.map((p) => {
      const rates = g.byStep.get(p);
      return rates?.length ? html`${rates.map(rateCell)}` : html`<td>—</td>`;
    });
    return html`<tr><th scope="row">${label}</th>${cells}</tr>\n`;
  });
  return html`<div class="table-scroll" role="region" aria-label="${schedule.title || schedule.periodLabel}" tabindex="0">
<table class="schedule">
<caption>${schedule.title || "Pay schedule"} (${schedule.periodLabel})</caption>
<thead><tr><th scope="col">Classification</th>${head}</tr></thead>
<tbody>
${rows}</tbody>
</table>
</div>`;
}

function sourceFacts(schedule: EmployerSchedule): Html {
  const url = safeHttpUrl(schedule.source.url);
  const link = url
    ? html`<a href="${url}" rel="nofollow noopener">${new URL(url).host}</a>`
    : html`${schedule.source.url}`;
  return html`<dl class="facts source">
<div><dt>Source</dt><dd>${link}${schedule.source.page ? html`, page ${schedule.source.page}` : ""}</dd></div>
<div><dt>Effective</dt><dd>${formatDate(schedule.effectiveFrom)}${schedule.effectiveTo ? html` to ${formatDate(schedule.effectiveTo)}` : ""}</dd></div>
<div><dt>Retrieved</dt><dd>${formatDate(schedule.source.fetchedAt)}</dd></div>
<div><dt>Document fingerprint</dt><dd><code>${schedule.source.sha256.slice(0, 12)}</code></dd></div>
</dl>`;
}

export function employerSchedulePage(
  occupationSlug: string,
  employer: Employer,
  schedules: EmployerSchedule[],
): Html {
  const def = occupationDef(occupationSlug);
  const crumbs = breadcrumbs([
    HOME,
    { label: def.label, href: occupationPath(occupationSlug) },
    {
      label: employer.stateName ?? "",
      href: occupationPath(occupationSlug, employer.stateSlug ?? ""),
    },
    { label: employer.name },
  ]);
  const sections = schedules.map(
    (s) => html`<section>${scheduleTable(s)}${sourceFacts(s)}</section>`,
  );
  return html`${crumbs}
<h1>${employer.name}: ${def.labelSingular.toLowerCase()} pay schedule</h1>
<p class="lead">Official ${def.labelSingular.toLowerCase()} pay rates for ${employer.name}, as published
by the employer. Figures appear exactly as printed in the source; amounts per year are shown only when
the document gives the basis for converting them.</p>
${sections}
<p><a href="${employerHubPath(employer.stateSlug ?? "", employer.slug)}">All pay schedules for ${employer.name}</a></p>`;
}

// ---------------------------------------------------------------- Employer Hub

export interface EmployerHubData {
  employer: Employer;
  /** Đường dẫn trang giáo viên của học khu liên kết, nếu employer là học khu có bảng published. */
  teacherPath: string | null;
  occupations: EmployerOccupationSummary[];
}

export function employerHubPage(data: EmployerHubData): Html {
  const { employer } = data;
  const crumbs = breadcrumbs([HOME, { label: employer.stateName ?? "" }, { label: employer.name }]);
  const links: Html[] = [];
  if (data.teacherPath) {
    links.push(html`<li><a href="${data.teacherPath}">Teachers</a></li>`);
  }
  for (const o of data.occupations) {
    const def = OCCUPATIONS.find((x) => x.slug === o.slug);
    if (def?.generic) {
      links.push(
        html`<li><a href="${occupationPath(o.slug, employer.stateSlug ?? "", employer.slug)}">${def.label}</a> <span class="muted">effective ${formatDate(o.latestEffective)}</span></li>`,
      );
    }
  }
  const place = [employer.city, employer.county].filter(Boolean).join(", ");
  return html`${crumbs}
<h1>${employer.name}</h1>
<p class="lead">Pay schedules published for ${employer.name}${place ? html` (${place})` : ""}.</p>
<ul>${links}</ul>
<dl class="facts">
<div><dt>Employer ID</dt><dd><code>${employer.uid}</code></dd></div>
</dl>`;
}

export function availableOccupationSlugs(list: OccupationAvailability[]): Set<string> {
  return new Set(list.map((o) => o.slug));
}
