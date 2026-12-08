/**
 * Nhóm bài "National benchmarks & career pay" (5 bài, D-173, D-190): lương khởi điểm, lương thạc sĩ
 * bậc 10, mốc $100.000, so sánh theo bang và các học khu lớn nhất.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents } from "../format";
import { SIX_FIGURES_CENTS, statesBy } from "../guides";
import { barChart, careerSpreadChart, distributionChart } from "./guide-chart";
import {
  about,
  count,
  distributionTable,
  districtLink,
  districtTable,
  dollars,
  type Guide,
  guidePath,
  methodologyNote,
  noData,
  pct,
  stateLink,
  stateTable,
  times,
  yearNote,
} from "./guide-helpers";
import { rankingPath } from "./rankings";

const starting: Guide = {
  slug: "teacher-starting-salary",
  category: "benchmarks",
  title: "Teacher starting salary: what new teachers are paid across districts",
  description:
    "The national distribution of first-year teacher pay from published district schedules, the highest-paying districts for new teachers, why entry pay varies so widely, and how to start above step 1.",
  summary:
    "First-year pay percentiles, the highest-paying districts and how new hires start above step 1.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "how-to-read-a-teacher-salary-schedule",
    "teacher-salary-by-state",
    "comparing-teacher-job-offers",
    "teacher-step-freezes-and-longevity-traps",
  ],
  body: (d) => {
    const s = d.start;
    const range = s
      ? html`<p>Across ${count(s.count)} districts with a published bachelor’s starting cell, the
median first-year salary is ${about(s.p50)}. The middle half of districts fall between
${about(s.p25)} and ${about(s.p75)}. One district in ten starts below ${about(s.p10)}, while the
top tenth start above ${about(s.p90)}—a spread of about ${about(s.p90 - s.p10)} a year between the
10th and 90th percentiles for the same first-year classroom job. Across the entire dataset, starting
pay runs from ${dollars(s.min)} to ${dollars(s.max)}.</p>`
      : noData();
    const topStates = statesBy(d.states, (st) => st.medianStart).slice(0, 10);
    return html`<p class="lede">Starting pay—bachelor’s degree, step 1—is the benchmark most school
districts put at the top of job postings and the first figure graduating teachers compare. Yet two
new teachers holding identical licenses can earn tens of thousands of dollars apart in year one
depending on state funding floors, local property wealth and collective bargaining. Here is what
entry-level pay looks like across the ${count(d.districts)} districts on ${SITE_NAME}${yearNote(d)}.</p>

<h2 id="range">The national distribution of starting pay</h2>
${range}
${distributionChart(
  "starting-dist",
  "Starting teacher pay compared with mid-career and top of scale",
  "10th–90th percentile lines, 25th–75th percentile boxes and medians across published schedules.",
  [
    { label: "BA, step 1", d: d.start },
    { label: "MA, step 10", d: d.ma10 },
    { label: "Top of scale", d: d.max },
  ],
)}
${distributionTable("Starting pay compared with master’s step 10 and top of scale", [
  { label: "Starting pay (bachelor’s, step 1)", d: d.start },
  { label: "Master’s, step 10", d: d.ma10 },
  { label: "Top of scale", d: d.max },
])}

<h2 id="highest">Highest-paying districts for new teachers</h2>
<p>Districts at the top of the starting-pay table tend to cluster in high-cost coastal metros,
affluent suburban elementary and high school districts, and states that fund schools heavily through
state formulas or strong local tax bases. See the full top-100 list and state-by-state tables in
our <a href="${rankingPath("start")}">starting pay rankings</a>.</p>
${districtTable("Highest starting pay on this site", d.topStart, [
  { label: "Starting pay", pick: (e) => e.startBaCents },
  { label: "Top of scale", pick: (e) => e.maxSalaryCents },
])}
${barChart(
  "starting-top-states",
  "Top 10 states by median starting teacher salary",
  "Median BA step 1 across states with at least five published districts on this site.",
  topStates.map((st) => ({ label: st.name, cents: st.medianStart ?? 0 })),
)}

<h2 id="why-entry-varies">Why first-year pay varies so much</h2>
<p>Three structural forces explain most of the gap between a ${about(s?.p10 ?? null)} starting
salary and a ${about(s?.p90 ?? null)} starting salary:</p>
<ul>
<li><strong>State statutory minimum salaries.</strong> Several states set a statewide floor—and
periodically raise it by legislation—which lifts rural and lower-wealth districts immediately.
States without a meaningful statutory floor leave entry pay entirely to local tax capacity.</li>
<li><strong>Local property-tax disparities.</strong> Even inside the same state, districts with
large commercial or high-value residential tax bases can fund starting pay $10,000 to $20,000
above neighboring counties.</li>
<li><strong>Schedule compression choices.</strong> Over the last several years, many districts have
redirected raise budgets toward early steps to fill vacancies—compressing the gap between step 1
and step 10. That raises year-one pay, but sometimes slows mid-career growth.</li>
</ul>

<h2 id="start-higher">Six ways to start above bachelor’s, step 1</h2>
<p>Even if you are new to a district, you do not always have to land on the very first cell:</p>
<ol>
<li><strong>Bring transcripts for post-BA credits.</strong> Credits earned during a fifth-year
credential program, student-teaching residency or master’s degree frequently place first-year
teachers directly into BA+15, BA+30 or MA from day one.</li>
<li><strong>Ask about related non-teaching experience.</strong> Career-and-technical education
(CTE) teachers, nurses, speech-language pathologists, counselors and sometimes STEM career switchers
can receive step credit for years worked in industry.</li>
<li><strong>Claim prior public, charter or private teaching service.</strong> Confirm how many
years transfer, whether part-time or long-term substitute years count, and obtain official
employment verification letters from former HR departments early.</li>
<li><strong>Look for shortage-area stipends and signing bonuses.</strong> Special education,
bilingual/ESL, physics, chemistry, math and world-language teachers frequently qualify for annual
stipends or recruitment bonuses printed outside the base grid.</li>
<li><strong>Check dual-credit or extra-period opportunities.</strong> High school teachers who take
on a sixth teaching period or coach an athletic team can add several thousand dollars in year one
(see <a href="/coaching-stipends">coaching stipends</a>).</li>
<li><strong>Compare daily rates, not just annual numbers.</strong> A 180-day contract and a 195-day
contract at the same annual salary are not equal—see our
<a href="${guidePath("teacher-contract-days-and-hours")}">contract days and daily rate guide</a>.</li>
</ol>

<h2 id="beyond">Why the highest starting offer is not always the best career offer</h2>
<p>Across the districts on ${SITE_NAME}, the median top of the scale is
${times(d.careerMultiple?.p50 ?? null)} starting pay, but that career multiplier ranges from
${times(d.careerMultiple?.p10 ?? null)} in the flattest tenth of districts to
${times(d.careerMultiple?.p90 ?? null)} in the steepest tenth. A district that starts $3,000 lower
in year one—but grants steady 3.5% annual steps and generous master’s lanes—often overtakes a
higher-starting, flat-curve competitor by year five or six. Before choosing, put your finalists
side by side on our <a href="/compare">compare tool</a>.</p>
${methodologyNote("Starting-pay percentiles and rankings count every district on this site whose latest published annual schedule includes a bachelor’s step 1 cell.")}`;
  },
};

const byState: Guide = {
  slug: "teacher-salary-by-state",
  category: "benchmarks",
  title: "Teacher salary by state: median starting and top pay compared",
  description:
    "How every state compares on median teacher starting pay, master’s step 10, top of the salary scale, career growth multiple and six-figure districts, computed from published schedules.",
  summary:
    "States ranked by starting pay, mid-career pay, top of scale and career growth multiple.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "teacher-starting-salary",
    "six-figure-teacher-salary",
    "moving-states-as-a-teacher-pay-guide",
    "california-teacher-salary-guide",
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
        ? html`<p>Among the ${count(byStart.length)} states with at least five districts on this
site, ${stateLink(hiStart)} posts the highest median starting salary at
${about(hiStart.medianStart)}, while ${stateLink(loStart)} posts the lowest at
${about(loStart.medianStart)}—a gap of
${about((hiStart.medianStart ?? 0) - (loStart.medianStart ?? 0))} a year for the exact same
first-year job.</p>`
        : "";
    const maxGap =
      hiMax && loMax && hiMax !== loMax
        ? html`<p>The gap widens dramatically by the top of the scale. In ${stateLink(hiMax)}, the
median district tops out at ${about(hiMax.medianMax)}; in ${stateLink(loMax)}, the median district
tops out at ${about(loMax.medianMax)}—a difference of
${about((hiMax.medianMax ?? 0) - (loMax.medianMax ?? 0))} per year. Notice that several states rank
much higher on top-of-scale pay than on entry pay (or the reverse), depending on how steeply their
schedules reward experience and graduate credits.</p>`
        : "";
    const spreadRows = byMax
      .filter((s) => (s.medianStart ?? 0) > 0 && (s.medianMax ?? 0) > 0)
      .slice(0, 12)
      .map((s) => ({
        label: s.name,
        startCents: s.medianStart as number,
        maxCents: s.medianMax as number,
      }));
    return html`<p class="lede">Because American public schools are run by more than thirteen
thousand local school districts—under fifty different state funding formulas and labor laws—teacher
pay changes sharply the moment you cross a state line. This guide compares states across starting
pay, mid-career pay and career maximums using the ${count(d.districts)} published schedules on
${SITE_NAME}${yearNote(d)}.</p>

<h2 id="visual-spread">Starting pay to top of scale in the highest-paying states</h2>
<p>Comparing entry pay alongside top-of-scale pay shows two facts at once: where new teachers start
and how far a career climbs inside the same state.</p>
${careerSpreadChart(
  "state-career-spread",
  "Starting pay vs. top of scale in the top 12 states by median maximum salary",
  "Left dot: state median BA step 1. Right dot: state median top of scale (states with ≥ 5 districts).",
  spreadRows,
)}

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

<h2 id="why">Four structural reasons state pay differs so sharply</h2>
<ol>
<li><strong>Collective bargaining laws.</strong> States where school boards are legally required to
bargain salary schedules with teacher unions—such as California, New York, Washington, New Jersey,
Massachusetts and Illinois—consistently show both higher top-of-scale pay and steeper career
multiples. In states where collective bargaining is prohibited or restricted, schedules tend to be
flatter and degree bonuses smaller.</li>
<li><strong>State funding formulas and statutory floors.</strong> States that fund a large share of
school budgets from statewide income and sales taxes—or that enforce a strong statutory minimum
salary—compress the gap between wealthy suburbs and rural counties. States that lean heavily on
local property taxes often exhibit huge spreads inside the same metro area.</li>
<li><strong>Cost of living and regional labor markets.</strong> High housing costs in coastal
corridors force districts to pay higher nominal salaries to keep schools staffed. Nominal salaries
are not adjusted for local housing, state income tax or healthcare costs, so a $68,000 schedule in
a lower-cost Midwest county can yield more disposable income than $85,000 in a high-cost coastal
suburb.</li>
<li><strong>Retirement and Social Security design.</strong> Roughly a third of US public teachers
work in states—including California, Texas, Ohio, Illinois and Massachusetts—where teachers do not
participate in federal Social Security and instead contribute larger shares (often 8% to 14%) to a
state pension fund. Take-home pay and long-term retirement value depend heavily on those rules.</li>
</ol>

<h2 id="deep-dives">State-by-state deep dives</h2>
<p>A state median always hides large local differences between major metros, inner-ring suburbs and
rural districts. Explore our state deep dives for detailed structures and live district lists:</p>
<ul>
<li><a href="${guidePath("california-teacher-salary-guide")}">California teacher salary guide</a> (Form J-90, unit columns and Basic Aid vs. LCFF districts)</li>
<li><a href="${guidePath("texas-teacher-salary-guide")}">Texas teacher salary guide</a> (ISD schedules, master’s stipends and TIA)</li>
<li><a href="${guidePath("new-york-teacher-salary-guide")}">New York teacher salary guide</a> (union grids, downstate vs. upstate spread and longevity)</li>
<li><a href="${guidePath("ohio-teacher-salary-guide")}">Ohio teacher salary guide</a> (SERB contracts, indexed schedules and leave terms)</li>
<li><a href="${guidePath("washington-teacher-salary-guide")}">Washington teacher salary guide</a> (post-McCleary local bargaining and TRI pay)</li>
</ul>

<h2 id="how-to-use">How to use state medians wisely</h2>
<ul>
<li><strong>Always drill down to the county or metro level.</strong> Click any state name in the
tables above to open every published district in that state and sort by starting pay, MA step 10 or
maximum pay.</li>
<li><strong>Look at district counts.</strong> States with dozens or hundreds of published schedules
give a much tighter picture of the local market than states with only five or ten districts loaded
so far.</li>
<li><strong>Compare specific offers head to head.</strong> Use <a href="/compare">our compare
tool</a> to match exact cells across districts—even across state lines.</li>
</ul>
${methodologyNote("Only states with at least five districts on this site are included in the state tables and charts above. Figures are unweighted medians of published annual district schedules—not official state averages—and are not adjusted for cost of living or state taxes.")}`;
  },
};

const midCareer: Guide = {
  slug: "teacher-pay-with-masters-degree",
  category: "benchmarks",
  title: "Teacher pay with a master’s degree after 10 years (MA, step 10)",
  description:
    "What mid-career teachers with a master’s degree earn at step 10 across published salary schedules, state medians, whether a master’s degree pays off, and alternative paths to higher lanes.",
  summary:
    "Mid-career MA step 10 pay by state, degree payback analysis and alternative ways to move lanes.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "how-to-move-across-salary-lanes",
    "six-figure-teacher-salary",
    "teacher-raises-explained",
    "teacher-starting-salary",
  ],
  body: (d) => {
    const m = d.ma10;
    const range = m
      ? html`<p>Across ${count(m.count)} districts on ${SITE_NAME} whose schedules map cleanly to a
master’s degree column at step 10, the median mid-career teacher earns ${about(m.p50)}. The middle
half of districts pay between ${about(m.p25)} and ${about(m.p75)}; the lowest tenth pay under
${about(m.p10)}, while the top tenth exceed ${about(m.p90)}.</p>
<p>Measured against bachelor’s step 1 inside the exact same district, master’s step 10 pays
${times(d.ma10Multiple)} starting salary in the median district. That jump reflects two separate
forces stacked together: nine years of annual step advancement plus the permanent column shift from
BA to MA.</p>`
      : noData();
    const topMa = d.states.length > 0 ? statesBy(d.states, (s) => s.medianMa10) : [];
    return html`<p class="lede">Master’s degree at step 10 is the clearest mid-career yardstick in
public education: roughly a decade in the classroom combined with an earned graduate degree. Unlike
starting pay—which can be artificially boosted to attract recruits—MA step 10 reveals whether a
district truly invests in retaining experienced educators.</p>

<h2 id="range">What master’s step 10 pays nationally</h2>
${range}
${barChart(
  "ma10-top-states",
  "Top 10 states by median teacher pay at master’s, step 10",
  "State medians for districts with an identifiable MA column at step 10 (states with ≥ 5 districts).",
  topMa.slice(0, 10).map((s) => ({ label: s.name, cents: s.medianMa10 ?? 0 })),
)}

<h2 id="states">Master’s step 10 by state</h2>
${stateTable("States ranked by median master’s step 10", topMa, [
  { label: "Median master’s, step 10", value: (s) => about(s.medianMa10) },
  { label: "Median starting pay", value: (s) => about(s.medianStart) },
])}

<h2 id="worth-it">When does a master’s degree actually pay for itself?</h2>
<p>The financial return on a master’s degree varies wildly by state and district—not because tuition
varies that much, but because <strong>salary schedule design</strong> varies enormously:</p>
<ul>
<li><strong>High-return lane schedules:</strong> In many Northeast, Midwest and West Coast union
districts, moving from BA to MA adds $4,000 to $9,000 per year—and unlocks further columns
(MA+15, MA+30, MA+45) plus higher steps that BA-only teachers cannot access at all. Over a 20-year
career, an affordable state-university master’s degree can generate $100,000+ in extra gross base
pay plus higher lifetime pension checks.</li>
<li><strong>Modest-return stipend schedules:</strong> In districts that use a single experience
column and pay a flat $1,000 to $2,000 annual master’s stipend (common across Texas and parts of
the Southeast), a $25,000 private-university degree can take 15 to 25 years to break even on cash
pay alone.</li>
<li><strong>State-mandated master’s states:</strong> A few states (notably New York and parts of
New England) effectively require a master’s degree within the first several years to maintain
professional certification—turning the question from “whether” into “how to finish affordably and
early so the higher lane compounds sooner.”</li>
</ul>

<h2 id="how-to-price">Four steps to run your own district payback math</h2>
<ol>
<li><strong>Check the BA vs. MA spread at multiple steps.</strong> Open your district page on
${SITE_NAME} and look at the Key facts box (which computes the exact MA-over-BA dollar difference at
step 10 when both lanes exist). Then inspect steps 5, 10, 15 and the top step in both columns.</li>
<li><strong>Check whether the BA column caps early.</strong> In many districts, a BA teacher stops
getting step raises at step 10 or 12, while an MA teacher climbs to step 20 or 25. Avoiding a BA
salary ceiling is often worth far more than the initial column differential.</li>
<li><strong>Factor in tuition reimbursement and loan forgiveness.</strong> Check your contract for
annual tuition reimbursement and confirm whether your school qualifies for federal Teacher Loan
Forgiveness or Public Service Loan Forgiveness (PSLF).</li>
<li><strong>Compare a degree with credit-only lanes.</strong> If your district offers a BA+30 or
BA+45 column that pays nearly as much as MA, approved graduate credits or clock hours may give you
half the raise at a fraction of the cost while you decide whether to complete a full degree.</li>
</ol>

<h2 id="beyond-ma">Looking past the master’s column</h2>
<p>For career teachers, the master’s column is rarely the final stop. On schedules with MA+30, MA+45
or MA+60 columns, continuing graduate credits often deliver an even faster return on investment
than the master’s degree itself—because approved post-master’s courses typically cost far less per
credit than a full degree program. See every district’s mid-career figure in the
<a href="${rankingPath("ma10")}">master’s step 10 rankings</a>.</p>
${methodologyNote("Master’s step 10 medians include only published annual teacher schedules where an unambiguous MA column and a 10th step cell are present. Districts that pay a separate flat master’s stipend outside a lane column are excluded from the MA column median.")}`;
  },
};

const sixFigures: Guide = {
  slug: "six-figure-teacher-salary",
  category: "benchmarks",
  title: "Can teachers earn $100,000? Top of the salary scale by district",
  description:
    "How many public school district schedules reach $100,000 in base pay, which states and districts pay the most at the top of the scale, and how many years and credits it really takes to get there.",
  summary:
    "Where six-figure base teacher pay exists, which states lead and how long the climb actually takes.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "teacher-pay-with-masters-degree",
    "teacher-salary-by-state",
    "teacher-step-freezes-and-longevity-traps",
    "teacher-stipends-longevity-extra-duty-pay",
  ],
  body: (d) => {
    const share = d.sixFigureBase === 0 ? null : d.sixFigureDistricts / d.sixFigureBase;
    const leaders = statesBy(d.states, (s) => s.sixFigureShare);
    const chartStates = leaders.filter((s) => (s.sixFigureShare ?? 0) > 0).slice(0, 12);
    return html`<p class="lede">Can a public school classroom teacher earn $100,000 a year in base
salary without becoming a principal? Yes—and it is far more common than national average headlines
suggest—but it is concentrated heavily in specific states, unionized suburban corridors and
experienced educators with advanced graduate credits.</p>

<h2 id="how-many">How many district schedules actually reach ${formatCents(SIX_FIGURES_CENTS)}</h2>
<p>Across the ${count(d.sixFigureBase)} published annual teacher schedules on ${SITE_NAME}${yearNote(d)}
with a top-of-scale cell, <strong>${count(d.sixFigureDistricts)} (${pct(share)})</strong> reach
${formatCents(SIX_FIGURES_CENTS)} or more in base salary alone—before coaching stipends, summer
school or extra periods.</p>
<dl class="stats">
<div><dt>Schedules reaching $100,000+</dt><dd>${count(d.sixFigureDistricts)} (${pct(share)})</dd></div>
<div><dt>Median top of scale</dt><dd>${about(d.max?.p50 ?? null)}</dd></div>
<div><dt>90th percentile top of scale</dt><dd>${about(d.max?.p90 ?? null)}</dd></div>
</dl>

<h2 id="highest">Districts with the highest top of scale</h2>
<p>The highest published top-of-scale cells on ${SITE_NAME} come primarily from high-cost coastal
and metropolitan districts—often high school districts, suburban union districts in California, New
York, Illinois, New Jersey and Massachusetts, or schedules that include doctorate and multi-decade
longevity steps. Always click through to the district page to verify the source document and check
whether the top cell requires a doctorate or 25+ years of service.</p>
${districtTable("Highest top-of-scale salaries on this site", d.topMax, [
  { label: "Top of scale", pick: (e) => e.maxSalaryCents },
  { label: "Starting pay", pick: (e) => e.startBaCents },
])}

<h2 id="states">Share of districts reaching $100,000, by state</h2>
${barChart(
  "six-figure-states",
  "Median top-of-scale pay in the states with the highest share of $100,000 schedules",
  "Median top of scale among the leading states ranked by share of districts reaching $100,000.",
  chartStates.map((s) => ({ label: s.name, cents: s.medianMax ?? 0 })),
)}
${stateTable(
  "States ranked by share of districts whose top of scale is $100,000 or more",
  leaders,
  [
    { label: "Reaching $100,000", value: (s) => pct(s.sixFigureShare) },
    { label: "Median top of scale", value: (s) => about(s.medianMax) },
  ],
)}

<h2 id="how-long">How long it actually takes to reach six figures</h2>
<p>Seeing $110,000 or $130,000 at the bottom-right corner of a schedule does not mean the typical
teacher in that district earns six figures. Three hurdles determine whether—and when—a teacher
reaches $100,000:</p>
<ol>
<li><strong>Education lane requirement.</strong> In most districts that cross $100,000, the BA and
even the plain MA column still top out in the $70,000s or $80,000s. Crossing $100,000 usually
requires reaching MA+30, MA+45, MA+60 or BA+75/MA+75—or holding a doctorate.</li>
<li><strong>Years of credited service.</strong> In elite coastal districts, teachers in the highest
column can cross $100,000 as early as steps 7 to 12. In many other six-figure districts, the grid
does not cross $100,000 until step 18, 22 or a 25-year longevity tier. On every district page on
${SITE_NAME}, the <strong>Key facts</strong> box reports the exact step and column where pay first
reaches $100,000 (or $75,000 / $60,000).</li>
<li><strong>Staying put vs. moving districts.</strong> Because many districts cap outside
experience credit at 5 to 10 years—and reserve longevity tiers for in-district tenure—teachers who
relocate mid-career can reset their timeline to the top cell by five to ten years.</li>
</ol>

<h2 id="purchasing-power">Purchasing power and tax reality</h2>
<p>Six figures in nominal dollars means very different lifestyles across regions. Most six-figure
teacher schedules are in metros with high housing costs, higher state income taxes and substantial
pension contributions. Conversely, a teacher reaching $92,000 in a moderate-cost Midwest or
suburban Southern district can sometimes enjoy higher real purchasing power than a peer earning
$112,000 in a high-cost coastal county. Always pair base-pay rankings with housing costs, employee
health-insurance shares and state tax rates.</p>

<h2 id="beyond-base">Reaching $100,000 through stipends and extra duties</h2>
<p>Even in districts whose base grid tops out at $85,000 to $95,000, veteran teachers regularly
cross $100,000 in total W-2 income by stacking contractual extras: varsity coaching or band
directing (<a href="/coaching-stipends">coaching stipends</a>), teaching a sixth period or
overload class (often 1/5 or 1/6 of base salary), summer school instruction, curriculum writing or
National Board Certification supplements. See the full list of top-paying base schedules in our
<a href="${rankingPath("max")}">top of scale rankings</a>.</p>
${methodologyNote("Six-figure counts measure each district’s single highest annual base-salary cell across all published teacher schedules on this site. Extra-duty stipends, longevity payments printed outside the salary grid and administrative schedules are excluded.")}`;
  },
};

const largest: Guide = {
  slug: "teacher-pay-largest-districts",
  category: "benchmarks",
  title: "Teacher pay in the largest US school districts",
  description:
    "Starting pay, master’s step 10 and top-of-scale pay in the largest public school districts by enrollment, and how big urban districts compare with their suburbs.",
  summary:
    "Live starting, mid-career and maximum pay across the largest school districts by enrollment.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "teacher-salary-by-state",
    "teacher-starting-salary",
    "comparing-teacher-job-offers",
    "california-teacher-salary-guide",
  ],
  body: (d) => {
    const first = d.largest[0];
    const lead = first
      ? html`<p>The largest district with a published annual schedule on this site is
${districtLink(first)} (${first.stateName}), serving ${count(first.enrollment ?? 0)} students. Its
latest published schedule starts teachers with a bachelor’s degree at ${dollars(first.startBaCents)}
and reaches ${dollars(first.maxSalaryCents)} at the top of the scale.</p>`
      : "";
    const spreadRows = d.largest
      .filter((e) => (e.startBaCents ?? 0) > 0 && (e.maxSalaryCents ?? 0) > 0)
      .slice(0, 12)
      .map((e) => ({
        label: `${e.name} (${e.stateCode})`,
        startCents: e.startBaCents as number,
        maxCents: e.maxSalaryCents as number,
      }));
    return html`<p class="lede">The nation’s largest public school districts hire thousands of teachers
every single year—and set the regional wage benchmark that surrounding suburbs react to. Below is
the live comparison of the ${count(d.largest.length)} largest districts by student enrollment with
published annual schedules on ${SITE_NAME}${yearNote(d)}.</p>
${lead}
${careerSpreadChart(
  "largest-career-spread",
  "Starting pay to top of scale in the largest published school districts",
  "Left dot: BA step 1. Right dot: top of the salary scale (sorted by student enrollment).",
  spreadRows,
)}
${districtTable("Largest districts by enrollment on this site", d.largest, [
  { label: "Starting pay", pick: (e) => e.startBaCents },
  { label: "Master’s, step 10", pick: (e) => e.maStep10Cents },
  { label: "Top of scale", pick: (e) => e.maxSalaryCents },
])}

<h2 id="big-vs-small">Do large urban districts pay more than their suburbs?</h2>
<p>Rarely in a simple, one-sided way. Comparing the mega-districts above with the neighboring
suburban districts listed on each district’s own page reveals a consistent trade-off across most US
metro areas:</p>
<ul>
<li><strong>Competitive starting pay, mixed top-of-scale pay.</strong> Large urban and countywide
districts often pay competitive—or even region-leading—starting salaries to fill large annual
hiring classes. However, wealthy inner-ring suburbs frequently outpace the central city at step 15
and the top of the scale, especially in the Northeast and Midwest.</li>
<li><strong>Stronger internal mobility.</strong> A 60,000-student district may operate 80 or 100
campuses. If you want to change schools, grade levels or roles—moving from elementary to middle
school, or into instructional coaching—you can transfer inside the district without losing a single
year of credited step experience or seniority.</li>
<li><strong>More lanes, programs and stipend slots.</strong> Big systems typically run extensive
dual-language, magnet, AP/IB, special-education and summer-school programs, creating more
supplemental pay opportunities and clearly documented lane rules.</li>
<li><strong>Countywide systems vs. fragmented metros.</strong> In states such as Florida, Maryland,
Virginia, Nevada and North Carolina, school districts follow county lines—so a single giant
district covers both urban cores and affluent suburbs on one shared schedule. In California, Texas,
New York, New Jersey, Ohio and Illinois, a single metro area can contain 30 to 100 separate
districts competing aggressively for the same pool of teachers.</li>
</ul>

<h2 id="evaluate-large">What to check before applying to a major district</h2>
<ol>
<li><strong>Compare the city district with its neighbors.</strong> Click any district in the table
above and scroll to “Nearby districts” to see straight-line neighbors side by side at BA step 1, MA
step 10 and top of scale.</li>
<li><strong>Check title-specific schedules.</strong> Many large districts publish separate grids
for classroom teachers, school counselors, speech-language pathologists, school psychologists and
11- or 12-month specialists. Where a district publishes multiple teacher schedules, ${SITE_NAME}
shows a schedule picker at the top of the district page.</li>
<li><strong>Inspect health benefits and union contracts.</strong> Large urban unions sometimes win
remarkably low employee health-insurance premiums—or fully paid single/family coverage—that offset a
slightly lower base grid compared with nearby suburbs.</li>
</ol>

<h2 id="enrollment">About student enrollment counts</h2>
<p>Enrollment figures come from the National Center for Education Statistics (Common Core of Data)
and reflect the most recent published federal school-district directory. Actual current-year
enrollment may differ slightly due to demographic shifts or charter-school movement.</p>
${methodologyNote("The table and chart show the largest active US public school districts by NCES enrollment that currently have a published annual teacher salary schedule on this site.")}`;
  },
};

export const BENCHMARK_GUIDES: Guide[] = [starting, byState, midCareer, sixFigures, largest];
