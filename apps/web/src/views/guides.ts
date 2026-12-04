/**
 * Mục Guides (D-173): bài hướng dẫn viết riêng cho site. Phần chữ giải thích là của site; mọi con
 * số trong bài tính lúc render từ các bảng lương đã publish (src/guides.ts), không gõ tay.
 */
import type { SummaryEntry } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents, formatDate, schoolYearLabel } from "../format";
import { type GuideData, type GuideState, SIX_FIGURES_CENTS, statesBy } from "../guides";
import { ordinal } from "../ranks";
import { jsonForScript } from "./faq";
import { breadcrumbs, type Html } from "./layout";
import { districtPath } from "./parts";
import { rankingPath } from "./rankings";

export const GUIDES_PATH = "/guides";

export function guidePath(slug: string): string {
  return `${GUIDES_PATH}/${slug}`;
}

export interface Guide {
  slug: string;
  /** Tiêu đề thẻ <title> và H1. */
  title: string;
  description: string;
  /** Một câu cho trang mục lục. */
  summary: string;
  /** Ngày viết và ngày sửa phần chữ gần nhất (ISO). Số liệu tự cập nhật. */
  published: string;
  updated: string;
  body: (d: GuideData) => Html;
  related: string[];
}

// ---------------------------------------------------------------- định dạng

/** Làm tròn tới đô la (số đọc từ bảng thường đã chẵn đô la). */
function dollars(cents: number | null): string {
  return cents === null || Number.isNaN(cents) ? "—" : formatCents(Math.round(cents / 100) * 100);
}

/** Làm tròn tới 100 đô la cho số thống kê (phân vị, trung vị). */
function about(cents: number | null): string {
  return cents === null || Number.isNaN(cents)
    ? "—"
    : formatCents(Math.round(cents / 10_000) * 10_000);
}

function pct(share: number | null): string {
  return share === null ? "—" : `${Math.round(share * 100)}%`;
}

function signed(value: number | null): string {
  return value === null ? "—" : `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function times(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(2)}×`;
}

function count(n: number): string {
  return n.toLocaleString("en-US");
}

function yearNote(d: GuideData): string {
  return d.commonYear ? `, most of them for the ${schoolYearLabel(d.commonYear)} school year` : "";
}

function districtLink(e: SummaryEntry): Html {
  return html`<a href="${districtPath(e.stateSlug, e.slug)}">${e.name}</a>`;
}

function stateLink(s: GuideState): Html {
  return html`<a href="/${s.slug}">${s.name}</a>`;
}

function scroll(label: string, table: Html): Html {
  return html`<div class="table-scroll" role="region" aria-label="${label}" tabindex="0">${table}</div>`;
}

function noData(): Html {
  return html`<p class="muted">Not enough published schedules yet to compute this figure.</p>`;
}

/** Bảng học khu: tên, bang, và các cột số chọn. */
function districtTable(
  caption: string,
  rows: SummaryEntry[],
  columns: { label: string; pick: (e: SummaryEntry) => number | null }[],
): Html {
  if (rows.length === 0) {
    return noData();
  }
  const head = columns.map((c) => html`<th scope="col">${c.label}</th>`);
  const body = rows.map(
    (e) => html`<tr>
<th scope="row">${districtLink(e)}</th>
<td>${e.stateName}</td>
${columns.map((c) => html`<td data-cents="${c.pick(e)}">${dollars(c.pick(e))}</td>`)}
<td>${schoolYearLabel(e.schoolYear)}</td>
</tr>`,
  );
  return scroll(
    caption,
    html`<table class="schedule">
<caption>${caption}</caption>
<thead><tr><th scope="col">District</th><th scope="col">State</th>${head}<th scope="col">School year</th></tr></thead>
<tbody>${body}</tbody>
</table>`,
  );
}

function distributionTable(
  caption: string,
  rows: { label: string; d: GuideData["start"] }[],
): Html {
  const present = rows.filter((r) => r.d !== null);
  if (present.length === 0) {
    return noData();
  }
  const body = present.map((r) => {
    const d = r.d as NonNullable<GuideData["start"]>;
    return html`<tr>
<th scope="row">${r.label}</th>
<td>${count(d.count)}</td>
<td>${about(d.p10)}</td>
<td>${about(d.p25)}</td>
<td>${about(d.p50)}</td>
<td>${about(d.p75)}</td>
<td>${about(d.p90)}</td>
</tr>`;
  });
  return scroll(
    caption,
    html`<table class="schedule">
<caption>${caption}</caption>
<thead><tr><th scope="col">Figure</th><th scope="col">Districts</th><th scope="col">10th percentile</th><th scope="col">25th</th><th scope="col">Median</th><th scope="col">75th</th><th scope="col">90th</th></tr></thead>
<tbody>${body}</tbody>
</table>`,
  );
}

function stateTable(
  caption: string,
  states: GuideState[],
  columns: { label: string; value: (s: GuideState) => string }[],
): Html {
  if (states.length === 0) {
    return noData();
  }
  const head = columns.map((c) => html`<th scope="col">${c.label}</th>`);
  const body = states.map(
    (s, i) => html`<tr>
<td>${i + 1}</td>
<th scope="row">${stateLink(s)}</th>
<td>${count(s.districts)}</td>
${columns.map((c) => html`<td>${c.value(s)}</td>`)}
</tr>`,
  );
  return scroll(
    caption,
    html`<table class="schedule">
<caption>${caption}</caption>
<thead><tr><th scope="col">#</th><th scope="col">State</th><th scope="col">Districts</th>${head}</tr></thead>
<tbody>${body}</tbody>
</table>`,
  );
}

const ABOUT_NUMBERS = html`<h2 id="about-these-numbers">About these numbers</h2>
<p>Every figure on this page is recomputed from the salary schedules published on ${SITE_NAME}, using
each district’s latest schedule stated as annual pay. A median or percentile treats a small and a
large district the same. The districts on this site are not a random sample of the country and
coverage differs between states, so treat state figures as a description of the districts listed
here, not an official state average. Figures are base salary from the schedule only: stipends,
extra-duty pay, retirement contributions and health benefits are not included. See the
<a href="/methodology">methodology</a> for how schedules are collected and checked.</p>`;

// ---------------------------------------------------------------- các bài

const howToRead: Guide = {
  slug: "how-to-read-a-teacher-salary-schedule",
  title: "How to read a teacher salary schedule (steps, lanes and columns explained)",
  description:
    "What steps and lanes mean on a public school salary schedule, how teachers move across it, and what typical starting, mid-career and top-of-scale pay looks like.",
  summary: "Steps, lanes, columns and the three numbers worth checking on any district’s schedule.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: ["comparing-teacher-job-offers", "teacher-raises-explained", "teacher-starting-salary"],
  body: (
    d,
  ) => html`<p class="lede">Most public school districts in the United States do not negotiate
salaries teacher by teacher. They publish a <strong>salary schedule</strong>: a grid that fixes pay
for every combination of experience and education. Once you can read the grid, you can work out
what a job pays before you apply.</p>

<h2 id="grid">The grid: steps down, lanes across</h2>
<p>A schedule has two dimensions. <strong>Steps</strong> usually run down the side and stand for
years of credited service: step 1 for a first-year teacher, step 2 after one year, and so on. Some
districts label steps with years (0, 1, 2…), some with letters, and a few skip steps or group
several years into one row. <strong>Lanes</strong> (also called columns or classes) run across the
top and stand for education: a bachelor’s degree, a bachelor’s plus a number of graduate credits,
a master’s degree, a master’s plus credits, and sometimes a doctorate. Each cell is the annual base
salary for that step and lane.</p>
<p>Lane names are not standard. One district writes “BA+15”, another “Class II”, another “Column
C”. The schedule or the collective bargaining agreement around it defines each lane, usually as a
number of graduate semester hours earned after a degree. ${SITE_NAME} keeps the district’s own
labels and, where the mapping is unambiguous, also maps lanes to common levels (BA, MA and so on)
so that districts can be compared.</p>

<h2 id="three-numbers">The three numbers worth checking</h2>
<p>Across the ${count(d.districts)} district schedules on this site${yearNote(d)}, three cells say
most of what you need to know about a schedule:</p>
<dl class="stats">
<div><dt>Median starting pay (bachelor’s, step 1)</dt><dd>${about(d.start?.p50 ?? null)}</dd></div>
<div><dt>Median master’s, step 10</dt><dd>${about(d.ma10?.p50 ?? null)}</dd></div>
<div><dt>Median top of the scale</dt><dd>${about(d.max?.p50 ?? null)}</dd></div>
</dl>
<ul>
<li><strong>Starting pay</strong> (bachelor’s, step 1) is what a new teacher with no credited
experience earns. It is the number most districts advertise.</li>
<li><strong>Master’s at step 10</strong> is a reasonable picture of a mid-career teacher who has
earned a graduate degree. In the median district it is ${times(d.ma10Multiple)} starting pay.</li>
<li><strong>The top of the scale</strong> is the highest cell on the schedule: the most a teacher can
reach in base pay, usually in the last step of the highest lane. In the median district it is
${times(d.careerMultiple?.p50 ?? null)} starting pay.</li>
</ul>
<p>You can see how every district on the site ranks on each of these in the
<a href="${rankingPath("start")}">starting pay</a>, <a href="${rankingPath("ma10")}">master’s step
10</a> and <a href="${rankingPath("max")}">top of scale</a> rankings.</p>

<h2 id="moving">How a teacher moves through the schedule</h2>
<p><strong>Down a step.</strong> In a normal year a teacher moves down one step on the first day of the
new contract year. This “step increase” is separate from any raise the district gives to the whole
schedule. In some years, often during budget trouble, districts “freeze” steps, so teachers stay
on the same row. The contract usually says what happens then.</p>
<p><strong>Across a lane.</strong> A teacher moves right when they finish the education the next lane
requires and submit transcripts by the district’s deadline. Many districts only accept graduate
credits that relate to the teaching assignment, or that were approved in advance, so it is worth
reading the lane rules before enrolling in a course.</p>
<p><strong>Where you start.</strong> An experienced teacher joining a new district is placed on a
step based on credited prior experience. Districts differ a great deal here: some credit every
year taught elsewhere, others cap outside experience at a fixed number of years. The placement
decides your salary for the rest of your time in the district, so ask about it before you accept
an offer.</p>

<h2 id="longevity">Longevity steps and gaps</h2>
<p>Many schedules do not grow evenly. The last few rows are often “longevity” steps that only
start after, for example, 15, 20 or 25 years, with no change in between. A schedule with 30 rows can
therefore take 30 years to top out even if only 20 rows differ. When you compare two districts,
look at when the big jumps come, not only at the final number. The calculator on each district page
lets you pick a step and lane and see the exact cell.</p>

<h2 id="what-it-leaves-out">What a salary schedule does not show</h2>
<ul>
<li><strong>Stipends and extra-duty pay</strong> for coaching, advising clubs, teaching an extra period
or summer school. See <a href="/coaching-stipends">coaching stipends</a>.</li>
<li><strong>Contract length.</strong> A salary for 180 days is not the same as one for 190 days. See
<a href="/teacher-contracts">teacher contracts</a> for days and hours where we have them.</li>
<li><strong>Benefits and retirement.</strong> Health insurance premiums and pension contributions can
change take-home pay by thousands of dollars a year.</li>
<li><strong>Cost of living.</strong> A higher schedule in an expensive area may buy less than a lower
one elsewhere.</li>
</ul>
${ABOUT_NUMBERS}`,
};

const byState: Guide = {
  slug: "teacher-salary-by-state",
  title: "Teacher salary by state: median starting and top pay compared",
  description:
    "Which states have the highest and lowest median teacher starting pay and top of scale, computed from published district salary schedules.",
  summary: "States ranked by median starting pay and by the top of the salary scale.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "teacher-starting-salary",
    "six-figure-teacher-salary",
    "teacher-pay-largest-districts",
  ],
  body: (d) => {
    const byStart = statesBy(d.states, (s) => s.medianStart);
    const byMax = statesBy(d.states, (s) => s.medianMax);
    const hiStart = byStart[0];
    const loStart = byStart[byStart.length - 1];
    const hiMax = byMax[0];
    const loMax = byMax[byMax.length - 1];
    const startGap =
      hiStart && loStart && hiStart !== loStart
        ? html`<p>Among the ${count(byStart.length)} states with at least five districts on this site,
${stateLink(hiStart)} has the highest median starting pay at ${about(hiStart.medianStart)}, and
${stateLink(loStart)} the lowest at ${about(loStart.medianStart)}: a gap of
${about((hiStart.medianStart ?? 0) - (loStart.medianStart ?? 0))} a year for the same first-year
job.</p>`
        : "";
    const maxGap =
      hiMax && loMax && hiMax !== loMax
        ? html`<p>The spread is wider at the top of the scale. In ${stateLink(hiMax)} the median district
tops out at ${about(hiMax.medianMax)}; in ${stateLink(loMax)}, at ${about(loMax.medianMax)}.
A state can rank high for starting pay and lower for the top of the scale, or the other way round,
depending on how steeply its districts reward experience.</p>`
        : "";
    return html`<p class="lede">Teacher pay in the United States is set district by district, so the
same job can pay very differently across state lines. This page compares states using the
${count(d.districts)} district salary schedules on ${SITE_NAME}${yearNote(d)}.</p>
<h2 id="starting">Median starting pay by state</h2>
${startGap}
${stateTable("States ranked by median starting pay (bachelor’s, step 1)", byStart, [
  { label: "Median starting pay", value: (s) => about(s.medianStart) },
  { label: "Median master’s, step 10", value: (s) => about(s.medianMa10) },
])}
<h2 id="top">Median top of the scale by state</h2>
${maxGap}
${stateTable("States ranked by median top of scale", byMax, [
  { label: "Median top of scale", value: (s) => about(s.medianMax) },
  { label: "Top ÷ start", value: (s) => times(s.careerMultiple) },
  { label: "Districts reaching $100,000", value: (s) => pct(s.sixFigureShare) },
])}
<h2 id="why">Why states differ so much</h2>
<p>Three things drive most of the gap. First, <strong>how schools are funded</strong>: states that pay
a larger share of school costs, or that set a statewide minimum salary, pull low-paying districts
up. Second, <strong>collective bargaining</strong>: in states where teachers bargain contracts with
their districts, schedules tend to have more lanes and longer step ladders. Third, <strong>local
cost of living and tax base</strong>: wealthy suburbs around large cities can fund higher schedules
than rural districts in the same state.</p>
<p>That is also why a state median hides a lot. Open any state page to see every district we have,
from the lowest to the highest paying, and compare a district with its neighbours.</p>
<h2 id="how-to-use">How to use this comparison</h2>
<ul>
<li>If you are moving, compare a specific district with its neighbours rather than relying on the
state median. Use <a href="/compare">compare</a> to put two districts side by side.</li>
<li>Check the top of the scale as well as starting pay: over a career the top of the scale and how
fast you reach it matter more than the first year.</li>
<li>Remember that a state with more districts on this site gives a more reliable median than one
with five or six.</li>
</ul>
${ABOUT_NUMBERS}`;
  },
};

const starting: Guide = {
  slug: "teacher-starting-salary",
  title: "Teacher starting salary: what new teachers are paid",
  description:
    "The range of first-year teacher pay across published district salary schedules, the highest-paying districts for new teachers, and how to start higher than step 1.",
  summary:
    "The range of first-year pay, the highest-paying districts and how to start above step 1.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "how-to-read-a-teacher-salary-schedule",
    "teacher-salary-by-state",
    "comparing-teacher-job-offers",
  ],
  body: (d) => {
    const s = d.start;
    const range = s
      ? html`<p>Across ${count(s.count)} districts, the median starting salary for a teacher with a
bachelor’s degree is ${about(s.p50)}. Half of districts pay between ${about(s.p25)} and
${about(s.p75)}. One district in ten pays less than ${about(s.p10)}, and one in ten pays more than
${about(s.p90)}. The full range on this site runs from ${dollars(s.min)} to ${dollars(s.max)}.</p>`
      : noData();
    return html`<p class="lede">Starting pay is the first cell on a salary schedule: bachelor’s degree,
step 1. It is the figure districts advertise and the one new teachers compare first. Here is what
it looks like across the ${count(d.districts)} districts on ${SITE_NAME}${yearNote(d)}.</p>
<h2 id="range">The range of starting pay</h2>
${range}
${distributionTable("Starting pay compared with master’s step 10 and top of scale", [
  { label: "Starting pay (bachelor’s, step 1)", d: d.start },
  { label: "Master’s, step 10", d: d.ma10 },
  { label: "Top of scale", d: d.max },
])}
<h2 id="highest">Highest starting pay</h2>
<p>These districts pay the most to a first-year teacher with a bachelor’s degree. The full list is in
the <a href="${rankingPath("start")}">starting pay rankings</a>.</p>
${districtTable("Highest starting pay on this site", d.topStart, [
  { label: "Starting pay", pick: (e) => e.startBaCents },
  { label: "Top of scale", pick: (e) => e.maxSalaryCents },
])}
<h2 id="start-higher">How to start higher than step 1</h2>
<ul>
<li><strong>Credited experience.</strong> Years taught in another district, and sometimes relevant
work outside teaching, can place you several steps down the schedule. Ask how many years the
district will credit and whether there is a cap.</li>
<li><strong>Graduate credits.</strong> Credits earned before you are hired usually count toward a
higher lane from day one. Bring transcripts.</li>
<li><strong>Hard-to-staff subjects.</strong> Some districts pay signing bonuses or stipends for
special education, science, math or bilingual positions. These are often outside the salary
schedule, so look for a stipend schedule or ask HR.</li>
<li><strong>Contract length.</strong> Two districts with the same starting pay can differ in the
number of contract days. Divide salary by days to compare a daily rate.</li>
</ul>
<h2 id="beyond">Look beyond the first year</h2>
<p>The highest starting pay is not always the best career deal. In the median district the top of the
scale is ${times(d.careerMultiple?.p50 ?? null)} starting pay, but the ratio ranges from
${times(d.careerMultiple?.p10 ?? null)} in the flattest tenth of schedules to
${times(d.careerMultiple?.p90 ?? null)} in the steepest. A district that starts lower but rewards
experience generously can pay more over a career.</p>
${ABOUT_NUMBERS}`;
  },
};

const midCareer: Guide = {
  slug: "teacher-pay-with-masters-degree",
  title: "Teacher pay with a master’s degree after 10 years",
  description:
    "What a mid-career teacher with a master’s degree earns at step 10 on published district salary schedules, and how much a master’s adds to pay.",
  summary: "What a master’s degree and ten years of experience are worth on a typical schedule.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "how-to-read-a-teacher-salary-schedule",
    "six-figure-teacher-salary",
    "teacher-raises-explained",
  ],
  body: (d) => {
    const m = d.ma10;
    const range = m
      ? html`<p>Across ${count(m.count)} districts with a master’s lane, a teacher at step 10 earns a
median of ${about(m.p50)}. The middle half of districts pay between ${about(m.p25)} and
${about(m.p75)}; the top tenth pay more than ${about(m.p90)}.</p>
<p>Compared with starting pay in the same district, master’s step 10 is ${times(d.ma10Multiple)} in
the median district. That multiple combines two things: nine step increases and the move from the
bachelor’s lane to the master’s lane.</p>`
      : noData();
    const topMa = d.states.length > 0 ? statesBy(d.states, (s) => s.medianMa10) : [];
    return html`<p class="lede">Master’s degree at step 10 is the standard mid-career benchmark on
${SITE_NAME}: a teacher about ten years into the job who has completed a graduate degree. It shows
how a district rewards both experience and education.</p>
<h2 id="range">What master’s step 10 pays</h2>
${range}
<h2 id="states">By state</h2>
${stateTable("States ranked by median master’s step 10", topMa, [
  { label: "Median master’s, step 10", value: (s) => about(s.medianMa10) },
  { label: "Median starting pay", value: (s) => about(s.medianStart) },
])}
<h2 id="worth-it">Is a master’s degree worth it for pay?</h2>
<p>On most schedules a master’s degree moves a teacher into a higher lane for the rest of their
career, so the extra pay repeats every year. To judge whether it pays off in a specific district:</p>
<ol>
<li>Open the district’s page and find the difference between the bachelor’s and master’s lanes
at the step you are on, and at the steps ahead of you.</li>
<li>Add the differences over the years you expect to stay. That is the extra base pay.</li>
<li>Compare it with tuition and fees after any district tuition reimbursement.</li>
<li>Check the lane rules: some districts require the degree to be in education or in your subject,
or approved in advance.</li>
</ol>
<p>Lanes between the bachelor’s and master’s (for example BA+15 or BA+30) and beyond the master’s
(MA+30, MA+60, doctorate) can matter as much as the degree itself. Many teachers move across lanes
with graduate credits long after finishing a degree.</p>
<p>See every district’s figure in the <a href="${rankingPath("ma10")}">master’s step 10 rankings</a>.</p>
${ABOUT_NUMBERS}`;
  },
};

const sixFigures: Guide = {
  slug: "six-figure-teacher-salary",
  title: "Can teachers earn $100,000? Top of the salary scale by district",
  description:
    "How many district salary schedules reach $100,000, which districts pay the most at the top of the scale, and how long it takes to get there.",
  summary: "How many schedules reach $100,000, where, and how long the climb takes.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "teacher-pay-with-masters-degree",
    "teacher-salary-by-state",
    "how-to-read-a-teacher-salary-schedule",
  ],
  body: (d) => {
    const share = d.sixFigureBase === 0 ? null : d.sixFigureDistricts / d.sixFigureBase;
    const leaders = statesBy(d.states, (s) => s.sixFigureShare);
    return html`<p class="lede">A six-figure base salary is possible in public school teaching, but it
depends heavily on where you teach. This page looks at the top cell of every schedule on
${SITE_NAME}${yearNote(d)}.</p>
<h2 id="how-many">How many schedules reach ${formatCents(SIX_FIGURES_CENTS)}</h2>
<p>Of the ${count(d.sixFigureBase)} district schedules with a top-of-scale figure,
${count(d.sixFigureDistricts)} (${pct(share)}) reach ${formatCents(SIX_FIGURES_CENTS)} or more in
base pay. The median top of the scale is ${about(d.max?.p50 ?? null)}; the top tenth of districts
reach more than ${about(d.max?.p90 ?? null)}.</p>
<h2 id="highest">Highest top of scale</h2>
${districtTable("Highest top-of-scale salaries on this site", d.topMax, [
  { label: "Top of scale", pick: (e) => e.maxSalaryCents },
  { label: "Starting pay", pick: (e) => e.startBaCents },
])}
<h2 id="states">Share of districts reaching $100,000, by state</h2>
${stateTable(
  "States ranked by share of districts whose top of scale is $100,000 or more",
  leaders,
  [
    { label: "Reaching $100,000", value: (s) => pct(s.sixFigureShare) },
    { label: "Median top of scale", value: (s) => about(s.medianMax) },
  ],
)}
<h2 id="how-long">How long it takes</h2>
<p>The top of a schedule is usually the last step of the highest lane. Reaching it typically takes
both a long career in the same district and graduate education well beyond a master’s degree, such
as a master’s plus 30 or 60 credits, or a doctorate. Many schedules have 20 to 30 steps, and the last
few are often longevity steps that only begin after long service. A teacher who changes districts
may not have all prior years credited, which can push the top further away.</p>
<p>To see how long it takes in a particular district, open its page and look at where the highest
lane crosses ${formatCents(SIX_FIGURES_CENTS)}, if it does. The step growth table shows how much
pay rises in each row.</p>
<h2 id="beyond-base">Pay beyond the schedule</h2>
<p>Many teachers earn more than their schedule cell through stipends for coaching, department
leadership or extra classes, and through summer school. These are not counted here. See
<a href="/coaching-stipends">coaching stipends</a> for what districts pay for athletics and
activities.</p>
<p>The full list is in the <a href="${rankingPath("max")}">top of scale rankings</a>.</p>
${ABOUT_NUMBERS}`;
  },
};

const raises: Guide = {
  slug: "teacher-raises-explained",
  title: "How teacher raises work: step increases vs. schedule increases",
  description:
    "The two kinds of teacher raises, how often districts raise their salary schedules, and the median change from one school year to the next.",
  summary: "Step increases, across-the-board raises and how much schedules changed in a year.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "how-to-read-a-teacher-salary-schedule",
    "teacher-starting-salary",
    "comparing-teacher-job-offers",
  ],
  body: (d) => {
    const r = d.raises;
    const data =
      r.compared === 0
        ? html`<p>Not enough districts on this site have schedules for two consecutive school years yet.
This section fills in automatically as earlier years are added.</p>`
        : html`<p>${count(r.compared)} districts on this site have schedules for two consecutive school
years. Of these, ${pct(r.raisedShare)} raised starting pay from one year to the next and
${pct(r.flatShare)} left it unchanged. The median change was ${signed(r.medianStartPct)} for
starting pay and ${signed(r.medianMaxPct)} for the top of the scale. ${count(r.bigRaises)}
${r.bigRaises === 1 ? "district" : "districts"} raised starting pay by 5% or more.</p>
<p>The largest changes are listed on the <a href="/insights#raises">insights page</a>.</p>`;
    return html`<p class="lede">Teachers on a salary schedule can get a raise in two different ways,
and it is easy to mix them up. Knowing which is which helps you read a contract offer and compare
districts.</p>
<h2 id="two-kinds">Two kinds of raise</h2>
<p><strong>A step increase</strong> is the move from one row of the schedule to the next as you gain a
year of experience. The schedule itself does not change; you move down it. Step increases are
usually automatic, but a district can freeze them, typically in a contract or budget agreement.</p>
<p><strong>A schedule increase</strong> (often called a cost-of-living, general or across-the-board
raise) changes the numbers in the schedule. It is usually a percentage applied to every cell, though
some contracts raise the lower steps more to make starting pay competitive, or add a new step at the
top. A schedule increase is negotiated or set by the board and applies to everyone on the schedule.</p>
<p>In a year with both, a teacher’s pay rises by the step increase and the schedule increase
together. When a district announces a “3% raise”, it usually means the schedule increase only.</p>
<h2 id="data">How much schedules changed in a year</h2>
${data}
<h2 id="read-contract">Reading a raise in a contract</h2>
<ul>
<li>Check whether the percentage applies to every cell or only some steps or lanes.</li>
<li>Look for “off-schedule” payments: one-time bonuses that do not change the schedule and do not
count toward future raises or, in many states, toward retirement.</li>
<li>Multi-year contracts often list a raise for each year. ${SITE_NAME} shows the schedule for the
school year in force.</li>
<li>Check the effective date. A raise that starts mid-year is worth less in that year.</li>
</ul>
${ABOUT_NUMBERS}`;
  },
};

const largest: Guide = {
  slug: "teacher-pay-largest-districts",
  title: "Teacher pay in the largest school districts",
  description:
    "Starting pay, master’s step 10 and top of the scale in the largest public school districts with published salary schedules.",
  summary: "Starting, mid-career and top pay in the biggest districts on the site.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: ["teacher-salary-by-state", "teacher-starting-salary", "comparing-teacher-job-offers"],
  body: (d) => {
    const first = d.largest[0];
    const lead = first
      ? html`<p>The largest district with a published schedule on this site is ${districtLink(first)}
(${first.stateName}), with ${count(first.enrollment ?? 0)} students. Its starting pay is
${dollars(first.startBaCents)} and its schedule tops out at ${dollars(first.maxSalaryCents)}.</p>`
      : "";
    return html`<p class="lede">Large districts hire the most teachers every year, so their schedules
matter to more job seekers than any other. Here are the ${count(d.largest.length)} largest
districts on ${SITE_NAME} by enrollment, with their latest schedule.</p>
${lead}
${districtTable("Largest districts by enrollment", d.largest, [
  { label: "Starting pay", pick: (e) => e.startBaCents },
  { label: "Master’s, step 10", pick: (e) => e.maStep10Cents },
  { label: "Top of scale", pick: (e) => e.maxSalaryCents },
])}
<h2 id="big-vs-small">Do big districts pay more?</h2>
<p>Not necessarily. Large urban districts often have to compete with their own suburbs, which may
pay more at the top of the scale or offer smaller classes. On the other hand, large districts tend to
have more lanes, more stipend positions and more room to move between schools without losing
credited years. Compare a large district with the districts around it on its page, under “nearby
districts”.</p>
<h2 id="enrollment">About enrollment</h2>
<p>Enrollment figures come from the National Center for Education Statistics (Common Core of Data)
and are the most recent available, which may lag the current school year.</p>
${ABOUT_NUMBERS}`;
  },
};

const offers: Guide = {
  slug: "comparing-teacher-job-offers",
  title: "How to compare teacher job offers between districts",
  description:
    "A practical checklist for comparing teaching jobs: step placement, lanes, contract days, stipends, benefits and how pay grows, using published salary schedules.",
  summary: "A checklist for weighing two offers: placement, lanes, days, stipends and growth.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "how-to-read-a-teacher-salary-schedule",
    "teacher-raises-explained",
    "teacher-starting-salary",
  ],
  body: (d) => html`<p class="lede">Two teaching offers with the same advertised salary can be worth
very different amounts over five or ten years. Because public districts publish their schedules,
you can compare offers precisely before you sign.</p>
<h2 id="checklist">A checklist</h2>
<ol>
<li><strong>Find your cell, not the starting cell.</strong> Ask each district which step and lane you
will be placed on, given your credited experience and graduate credits. Then look up that exact cell
with the calculator on the district page.</li>
<li><strong>Look five and ten years ahead.</strong> Follow your lane down the schedule. Some districts
give large steps early and flatten out; others are flat early and generous later. For reference,
master’s step 10 is ${times(d.ma10Multiple)} starting pay in the median district on this site.</li>
<li><strong>Check the lane rules.</strong> If you plan to take graduate courses, find out which
credits count and how often you can move lanes.</li>
<li><strong>Divide by contract days.</strong> A longer school year means more work for the same
salary. Where we have the contract, the district’s contract page lists the days.</li>
<li><strong>Add stipends you will actually earn.</strong> Coaching, advising and extra periods are
paid on separate schedules. See <a href="/coaching-stipends">coaching stipends</a>.</li>
<li><strong>Price the benefits.</strong> Ask for the employee share of health premiums for the
coverage you need, and the employee pension contribution rate. Both come out of every paycheck.</li>
<li><strong>Consider stability.</strong> A multi-year contract tells you raises in advance. A
district with frequent step freezes may pay less in practice than its schedule suggests.</li>
</ol>
<h2 id="tools">Tools on this site</h2>
<ul>
<li><a href="/calculator">Calculator</a>: pick a district, lane and step and see the salary.</li>
<li><a href="/compare">Compare</a>: put two districts side by side at the same lane and step.</li>
<li><a href="/rankings">Rankings</a>: see where a district stands in its state and nationally.</li>
<li><a href="/teacher-contracts">Teacher contracts</a>: days, hours and other terms where we have
them.</li>
</ul>
<h2 id="benchmarks">Benchmarks</h2>
<p>Across the ${count(d.districts)} districts on ${SITE_NAME}${yearNote(d)}, the median starting
pay is ${about(d.start?.p50 ?? null)}, the median master’s step 10 is ${about(d.ma10?.p50 ?? null)}
and the median top of the scale is ${about(d.max?.p50 ?? null)}. An offer well below these in a
high-cost area is worth questioning; one well above them in a low-cost area is a strong offer.</p>
${ABOUT_NUMBERS}`,
};

const lanes: Guide = {
  slug: "how-to-move-across-salary-lanes",
  title: "How to move across salary lanes: BA to MA and MA+30 explained",
  description:
    "How teachers move to a higher lane on a salary schedule: what counts as graduate credit, deadlines, approval rules, and how much a lane change is worth.",
  summary: "What counts toward a higher lane, the paperwork, and how to price a lane change.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "teacher-pay-with-masters-degree",
    "how-to-read-a-teacher-salary-schedule",
    "teacher-stipends-longevity-extra-duty-pay",
  ],
  body: (
    d,
  ) => html`<p class="lede">Steps reward years of service; lanes reward education. Moving one
lane to the right is the only raise most teachers can earn by their own effort, and it usually
lasts for the rest of their career in the district. It is also where the most paperwork mistakes
happen.</p>

<h2 id="what-lanes-are">What a lane stands for</h2>
<p>Each lane on a schedule is defined by a level of education beyond the bachelor’s degree. A
typical set is BA, BA+15, BA+30, MA, MA+15, MA+30, MA+45 or MA+60, and sometimes a doctorate. The
number is usually graduate semester hours earned after the degree named. Some districts use quarter
hours, continuing-education units or “salary credits” from district courses instead, and some
name lanes by letter or class. The definitions are in the salary schedule notes or the collective
bargaining agreement, not on the grid itself.</p>
<p>On ${SITE_NAME}, each district’s lanes keep their original labels. Where a lane clearly maps to
a common level, it is also mapped so that districts can be compared.</p>

<h2 id="what-counts">What usually counts, and what often does not</h2>
<ul>
<li><strong>Usually counts:</strong> graduate-level credit from a regionally accredited institution,
earned after the degree that defines your current lane.</li>
<li><strong>Often needs approval first:</strong> courses outside your teaching area, credits from
online providers, and district professional development offered for “salary credit”.</li>
<li><strong>Often does not count:</strong> undergraduate courses, courses taken before the lower
degree was conferred, and credits already used to reach your current lane.</li>
</ul>
<p>Rules differ a great deal between districts, so read your contract and ask human resources in
writing before you pay for a course you are counting on.</p>

<h2 id="timing">Deadlines and timing</h2>
<p>Most districts move teachers across lanes only on set dates, often at the start of the contract
year and sometimes at mid-year. To be paid in the new lane you normally have to file an official
transcript by a deadline, which can fall weeks before the change takes effect. Missing it can cost
a full semester or year of the higher pay, so build the deadline into your course plan.</p>

<h2 id="worth">How much a lane change is worth</h2>
<p>The value of a lane change is the difference between two cells in the same row, repeated every
year you stay. Across the ${count(d.districts)} districts on ${SITE_NAME}${yearNote(d)}, a teacher with
a master’s degree at step 10 earns a median of ${about(d.ma10?.p50 ?? null)}, or
${times(d.ma10Multiple)} starting pay. Part of that is nine years of steps and part is the move
from the bachelor’s to the master’s lane; the split differs by district.</p>
<p>To price a change in your own district:</p>
<ol>
<li>Open the district page and find your step in your current lane and in the target lane.</li>
<li>Subtract to get the yearly difference, then repeat for the steps ahead of you. Lanes often
spread apart at higher steps, so the gap usually grows.</li>
<li>Multiply by the years you expect to stay, and compare with tuition after any district
reimbursement.</li>
<li>If your state’s pension is based on final salary, a higher lane late in a career can also raise
your pension.</li>
</ol>

<h2 id="caps">Caps and dead ends</h2>
<p>Some schedules stop at MA+30 or MA+45, so further credits add nothing. Some cap how many credits
you can count in one year. A few districts have frozen lane movement in hard budget years. Check the
highest lane on your schedule before planning a long program.</p>
${ABOUT_NUMBERS}`,
};

const stipends: Guide = {
  slug: "teacher-stipends-longevity-extra-duty-pay",
  title: "Teacher stipends, longevity pay and extra duty pay explained",
  description:
    "The pay teachers earn beyond the salary schedule: coaching and activity stipends, extra duty pay, longevity payments, and how they are calculated.",
  summary: "Pay beyond the schedule: coaching and activity stipends, extra duty and longevity.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "six-figure-teacher-salary",
    "comparing-teacher-job-offers",
    "how-to-read-a-teacher-salary-schedule",
  ],
  body: (
    d,
  ) => html`<p class="lede">The salary schedule sets base pay, but many teachers earn more. Stipends
for coaching and activities, pay for extra duties and longevity payments are set out in separate
tables, usually in the collective bargaining agreement or a board-approved supplemental schedule.</p>

<h2 id="stipends">Coaching and activity stipends</h2>
<p>A stipend is a fixed payment for a role outside the normal teaching day: head or assistant coach
of a sport, band or choir director, yearbook or newspaper adviser, department chair, club sponsor.
Districts set stipends in one of two ways:</p>
<ul>
<li><strong>A flat dollar amount</strong> for each position, sometimes with steps for years in that
role.</li>
<li><strong>A percentage of a base salary</strong>, often the bachelor’s step 1 cell or another
reference cell. When the schedule rises, these stipends rise with it.</li>
</ul>
<p>Head coaches of large varsity sports usually earn the most, and the gap between a head and an
assistant position can be large. See <a href="/coaching-stipends">coaching stipends</a> for
schedules that districts publish, by district and state.</p>

<h2 id="extra-duty">Extra duty and hourly pay</h2>
<p>Extra duty pay covers work beyond the contract day that is not a season-long role: teaching a
sixth class period, summer school, tutoring, curriculum writing, chaperoning, or professional
development outside contract hours. It is usually paid per hour or per class at a rate set in the
contract, sometimes a fraction of the teacher’s own daily rate. Look for “extended day”,
“curriculum rate” or “hourly rate” in the contract.</p>

<h2 id="longevity">Longevity pay</h2>
<p>Longevity pay rewards long service after a teacher has reached the last regular step. It takes
two common forms:</p>
<ul>
<li><strong>Longevity steps</strong> built into the schedule, such as extra rows at 15, 20 or 25
years. These are part of base salary and appear on the grid.</li>
<li><strong>Longevity payments</strong> outside the schedule: a yearly amount added after a set
number of years. These do not appear on the grid, so the schedule understates pay for veteran
teachers.</li>
</ul>
<p>Whether longevity counts toward retirement depends on the state pension system and how the
payment is classified; check with your district or pension system.</p>

<h2 id="other">Other supplements</h2>
<ul>
<li><strong>National Board certification</strong> stipends, paid by some districts and some
states.</li>
<li><strong>Hard-to-staff and high-need</strong> supplements for subjects such as special
education, math, science or bilingual education, or for certain schools.</li>
<li><strong>Advanced degree</strong> stipends in districts that pay a flat amount for a degree
instead of, or in addition to, a separate lane.</li>
</ul>

<h2 id="compare">Comparing districts</h2>
<p>When you compare offers, add only the stipends you will actually earn. A district with a lower
schedule but a well-paid coaching position you will hold for years can pay more in total. For base
pay benchmarks, the median top of the scale across the ${count(d.districts)} districts on this site
is ${about(d.max?.p50 ?? null)}.</p>
${ABOUT_NUMBERS}`,
};

const substitute: Guide = {
  slug: "substitute-teacher-pay-explained",
  title: "Substitute teacher pay explained: daily rates, long-term rates and requirements",
  description:
    "How school districts pay substitute teachers: daily and half-day rates, higher rates for long-term and certified substitutes, and how to compare districts.",
  summary: "Daily, half-day and long-term rates, and why certified substitutes often earn more.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "teacher-starting-salary",
    "comparing-teacher-job-offers",
    "teacher-stipends-longevity-extra-duty-pay",
  ],
  body: (
    d,
  ) => html`<p class="lede">Substitute teachers are usually paid by the day, not on the salary
schedule. Rates are set by each district’s board and published in a substitute pay table, a board
resolution or a staffing agency contract.</p>

<h2 id="daily">Daily and half-day rates</h2>
<p>The basic unit is a full-day rate, with a half-day rate for assignments under a set number of
hours. Many districts pay more as a substitute works more days in the same school year, or more days
in the district overall.</p>

<h2 id="tiers">Tiers by qualification</h2>
<p>Districts often pay different rates depending on the substitute’s qualifications: no degree
(where the state allows it), a bachelor’s degree, or a teaching certificate. Retired teachers from
the district sometimes have their own rate.</p>

<h2 id="long-term">Long-term substitutes</h2>
<p>When a substitute covers the same position for an extended period, such as a parental leave,
many districts switch to a higher long-term rate after a set number of consecutive days. Some pay a
certified long-term substitute on the teacher salary schedule, often at bachelor’s step 1, which on
this site has a median of ${about(d.start?.p50 ?? null)} a year across ${count(d.start?.count ?? 0)}
districts.</p>

<h2 id="agencies">Agencies</h2>
<p>Some districts hire substitutes through staffing agencies. The agency then sets the pay, and it
may differ from the district’s own published rate.</p>

<h2 id="compare">How to compare districts</h2>
<ul>
<li>Compare the rate for your qualification level, not the lowest tier.</li>
<li>Check whether the rate rises after a number of days, and whether the count resets each year.</li>
<li>Look at long-term rates if you are interested in extended assignments.</li>
</ul>
<p>See <a href="/substitute-teacher-pay">substitute teacher pay</a> for rates published by school
districts, by state.</p>
${ABOUT_NUMBERS}`,
};

const contractDays: Guide = {
  slug: "teacher-contract-days-and-hours",
  title: "Teacher contract days and hours: what a teaching contract covers",
  description:
    "How many days and hours a teacher contract covers, the difference between student days and teacher work days, and how to turn a salary into a daily rate.",
  summary: "Student days vs. work days, the contract day, and turning salary into a daily rate.",
  published: "2026-12-04",
  updated: "2026-12-04",
  related: [
    "comparing-teacher-job-offers",
    "teacher-starting-salary",
    "teacher-stipends-longevity-extra-duty-pay",
  ],
  body: (d) => html`<p class="lede">A teacher’s salary pays for a set number of days, not a calendar
year. Knowing what the contract covers lets you compare districts fairly and understand when extra
work should be paid.</p>

<h2 id="days">Student days and teacher days</h2>
<p>Most states set a minimum number of instructional days or hours for students. Teacher contracts
add work days on top: days before school starts, professional development days and records days at
the end of a term. The total is the number of contract days the salary covers. It is usually printed
on the salary schedule or in the contract, and it varies between districts in the same state.</p>

<h2 id="hours">The contract day</h2>
<p>Contracts also define the length of the work day, the duty-free lunch period, and planning time.
Work outside those hours, such as an extra class or evening events beyond those the contract
requires, is often paid at an hourly or extra duty rate.</p>

<h2 id="daily-rate">Turning salary into a daily rate</h2>
<p>Divide the annual salary by the number of contract days. For example, the median starting salary
on this site, ${about(d.start?.p50 ?? null)}, works out to about
${d.start ? about(d.start.p50 / 185) : "—"} a day over a 185-day contract and about
${d.start ? about(d.start.p50 / 190) : "—"} over 190 days. The daily rate is a fairer comparison
between districts with different calendars, and some contracts use it to pay for extra days.</p>

<h2 id="leave">Leave</h2>
<p>Contracts list sick days, personal days and other leave, and whether unused days carry over or are
paid out at retirement. These have real value even though they do not show on the salary
schedule.</p>

<h2 id="where">Where to find it</h2>
<p>District pages on this site show contract days when the schedule states them, and
<a href="/teacher-contracts">teacher contracts</a> lists work days, sick leave and personal days for
districts where we have read the contract.</p>
${ABOUT_NUMBERS}`,
};

export const GUIDES: Guide[] = [
  howToRead,
  starting,
  byState,
  midCareer,
  sixFigures,
  raises,
  largest,
  offers,
  lanes,
  stipends,
  contractDays,
  substitute,
];

export function guideBySlug(slug: string): Guide | null {
  return GUIDES.find((g) => g.slug === slug) ?? null;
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
<p><a href="${GUIDES_PATH}">All guides</a></p>
${articleLd(g, origin)}`;
}

export function guidesIndexPage(d: GuideData): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: "Guides" }]);
  const items = GUIDES.map(
    (g) => html`<li><a href="${guidePath(g.slug)}"><strong>${g.title}</strong></a><br>
<span class="muted">${g.summary}</span></li>`,
  );
  return html`${crumbs}
<h1>Teacher pay guides</h1>
<p class="lede">Plain-language guides to how public school pay works, with figures computed from the
${count(d.districts)} district salary schedules on ${SITE_NAME}. The numbers update automatically
as schedules are added.</p>
<ul class="guide-list">${items}</ul>
<p>For trends across all districts, see <a href="/insights">teacher pay insights</a>. For how the data
is collected and checked, see the <a href="/methodology">methodology</a>.</p>`;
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
  return html`<section aria-labelledby="analysis-heading">
<h2 id="analysis-heading">How ${name} teacher pay compares</h2>
${paras}
<p class="muted">Computed from each district’s latest published schedule on this site. Coverage is
not complete, so these are medians of the districts listed below, not official state figures. See
<a href="${guidePath("teacher-salary-by-state")}">teacher salary by state</a> for every state.</p>
</section>`;
}
