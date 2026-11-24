/**
 * Trang tin tuyển dụng (D-135). Tin lấy từ USAJOBS; mỗi tin chỉ có tóm tắt và link về USAJOBS để
 * nộp đơn. Không dùng logo hay con dấu của chính phủ, ghi rõ site không phải trang chính thức.
 */
import type { JobOccupation, JobPosting, JobStateCount } from "@pay-schedules/db";
import { html } from "hono/html";
import { formatCents } from "../format";
import { breadcrumbs, type Html } from "./layout";

export const JOBS_PATH = "/jobs";
export const JOBS_PAGE_SIZE = 50;

export const OCCUPATION_INFO: Record<JobOccupation, { label: string; plural: string }> = {
  teacher: { label: "Teacher", plural: "Teacher jobs" },
  coach: { label: "Coach", plural: "Coach and sports jobs" },
  nurse: { label: "Nurse", plural: "Nurse jobs" },
};

export function occupationBySlug(slug: string): JobOccupation | null {
  return slug in OCCUPATION_INFO ? (slug as JobOccupation) : null;
}

export function jobsPath(occupation: JobOccupation | null, state?: string, page = 1): string {
  const base = occupation ? `${JOBS_PATH}/${occupation}` : JOBS_PATH;
  const q = new URLSearchParams();
  if (state) {
    q.set("state", state);
  }
  if (page > 1) {
    q.set("p", String(page));
  }
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
}

export function payText(p: Pick<JobPosting, "payMinCents" | "payMaxCents" | "payPeriod">): string {
  const lo = p.payMinCents;
  const hi = p.payMaxCents;
  if (lo === null && hi === null) {
    return "Not listed";
  }
  const unit = p.payPeriod === "year" ? " a year" : p.payPeriod === "hour" ? " an hour" : "";
  const money = (c: number) => formatCents(p.payPeriod === "hour" ? c : Math.round(c / 100) * 100);
  if (lo !== null && hi !== null && hi !== lo) {
    return `${money(lo)}–${money(hi)}${unit}`;
  }
  return `${money((lo ?? hi) as number)}${unit}`;
}

export interface JobsPageData {
  occupation: JobOccupation | null;
  state: JobStateCount | null;
  states: JobStateCount[];
  postings: JobPosting[];
  total: number;
  page: number;
}

function tabs(current: JobOccupation | null, state?: string): Html {
  const items: [JobOccupation | null, string][] = [
    [null, "All"],
    ["teacher", "Teachers"],
    ["coach", "Coaches"],
    ["nurse", "Nurses"],
  ];
  const links = items.map(([occ, label]) => {
    const here = occ === current ? html` aria-current="page"` : "";
    return html`<a href="${jobsPath(occ, state)}"${here}>${label}</a>`;
  });
  return html`<nav class="tabs" aria-label="Occupation">${links}</nav>`;
}

function stateFilter(data: JobsPageData): Html {
  if (data.states.length === 0) {
    return html``;
  }
  const base = data.occupation ? `${JOBS_PATH}/${data.occupation}` : JOBS_PATH;
  const options = data.states.map(
    (s) =>
      html`<option value="${s.code}"${data.state?.code === s.code ? html` selected` : ""}>${s.name} (${s.jobs})</option>`,
  );
  return html`<form class="job-filter" method="get" action="${base}">
<label for="job-state">State</label>
<select id="job-state" name="state"><option value="">All states</option>${options}</select>
<button type="submit">Show jobs</button>
</form>`;
}

function postingRow(p: JobPosting): Html {
  const closes = p.closesOn ? html`Closes ${shortDate(p.closesOn)}` : html`Open until filled`;
  const employer = p.district ? p.district.name : p.employer;
  const schedule = p.district?.hasSchedule
    ? html`<p class="job-meta"><a href="${p.district.path}">See the ${p.district.name} teacher salary schedule</a></p>`
    : "";
  return html`<li class="job">
<h3><a href="${p.url}" rel="nofollow noopener" target="_blank">${p.title}</a></h3>
<p class="job-meta">${employer} · ${p.location}</p>
<p class="job-meta"><strong>${payText(p)}</strong> · Posted ${shortDate(p.postedOn)} · ${closes}</p>
${schedule}
</li>`;
}

export function jobsPage(data: JobsPageData): Html {
  const occ = data.occupation ? OCCUPATION_INFO[data.occupation] : null;
  const where = data.state ? ` in ${data.state.name}` : "";
  const heading = `${occ ? occ.plural : "Teacher, coach and nurse jobs"}${where}`;
  const crumbs = breadcrumbs(
    occ
      ? [{ label: "Home", href: "/" }, { label: "Jobs", href: JOBS_PATH }, { label: occ.plural }]
      : [{ label: "Home", href: "/" }, { label: "Jobs" }],
  );
  const pages = Math.max(1, Math.ceil(data.total / JOBS_PAGE_SIZE));
  const pager: Html[] = [];
  if (data.page > 1) {
    pager.push(
      html`<a href="${jobsPath(data.occupation, data.state?.code, data.page - 1)}" rel="prev">Previous</a>`,
    );
  }
  if (pages > 1) {
    pager.push(html`<span>Page ${data.page} of ${pages}</span>`);
  }
  if (data.page < pages) {
    pager.push(
      html`<a href="${jobsPath(data.occupation, data.state?.code, data.page + 1)}" rel="next">Next</a>`,
    );
  }
  const list =
    data.postings.length > 0
      ? html`<p>${data.total.toLocaleString("en-US")} open ${data.total === 1 ? "listing" : "listings"}, newest first.</p>
<ul class="job-list">${data.postings.map(postingRow)}</ul>
${pager.length > 0 ? html`<nav class="pagination" aria-label="Pages">${pager}</nav>` : ""}`
      : html`<p>No open listings right now. Listings are refreshed once a day.</p>`;
  return html`${crumbs}
<h1>${heading}</h1>
<p class="lead">Open teacher, coach and nurse positions from public school districts’ own job
boards and from federal agencies, with the advertised pay when the posting states it. Click a
listing to read the full posting and apply on the employer’s site.</p>
${tabs(data.occupation, data.state?.code)}
${stateFilter(data)}
${list}
<p class="job-note">Listings come from school districts’ job boards, from
<a href="https://www.edjoin.org/" rel="nofollow noopener">EDJOIN</a>, and from
<a href="https://www.usajobs.gov/" rel="nofollow noopener">USAJOBS</a>, the federal government’s job site,
and are refreshed daily. This site is not affiliated with USAJOBS, OPM, EDJOIN, any school district or hiring agency;
the employer’s posting is the official version. For federal pay scales, see
<a href="/federal-pay">federal pay tables</a> and <a href="/va-nurse-pay">VA nurse pay</a>.</p>`;
}
