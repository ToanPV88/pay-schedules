/**
 * Nhóm bài "Salary schedule basics" (5 bài, D-173, D-190): đọc bảng lương, chuyển cột bằng cấp,
 * cơ chế tăng lương, đóng băng bậc / bẫy thâm niên, và ngày công / lương ngày.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { distributionChart } from "./guide-chart";
import {
  about,
  count,
  type Guide,
  guidePath,
  methodologyNote,
  pct,
  rateDollars,
  scroll,
  signed,
  times,
  yearNote,
} from "./guide-helpers";
import { rankingPath } from "./rankings";

const howToRead: Guide = {
  slug: "how-to-read-a-teacher-salary-schedule",
  category: "basics",
  title: "How to read a teacher salary schedule (steps, lanes and columns explained)",
  description:
    "A step-by-step guide to reading a public school teacher salary schedule: steps, lanes, index ratios, step placement, longevity gaps and what the grid leaves out.",
  summary:
    "Steps, lanes, placement rules and the hidden details that change what a grid really pays.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "how-to-move-across-salary-lanes",
    "teacher-raises-explained",
    "teacher-step-freezes-and-longevity-traps",
    "comparing-teacher-job-offers",
  ],
  body: (d) => {
    const startP50 = d.start?.p50 ?? null;
    const ma10P50 = d.ma10?.p50 ?? null;
    const maxP50 = d.max?.p50 ?? null;
    return html`<p class="lede">Unlike most private-sector employers, public school districts rarely
set teacher salaries through individual negotiation. Instead, they publish a <strong>salary
schedule</strong>—a structured grid that fixes annual base pay for every combination of experience
and education. Learning to read that grid lets you check what a job actually pays now, estimate
what it will pay five or ten years from now, and spot traps that headline starting numbers hide.</p>

<h2 id="grid">The grid: steps down, lanes across</h2>
<p>Almost every district schedule has two axes:</p>
<ul>
<li><strong>Steps (rows)</strong> run vertically and represent years of credited teaching service.
In many districts, Step 1 is a first-year teacher with zero prior years of experience, Step 2 is a
teacher entering year two, and so on. Watch the numbering closely, though: some districts label
their entry row “Step 0,” others use letters (“Step A, Step B”), and a growing number drop early
steps when they raise entry pay—so a table may start at Step 4 or Step 5 even for a brand-new
hire.</li>
<li><strong>Lanes (columns)</strong>—also called classes, tracks or ranges—run horizontally and
track formal education. A typical progression moves from a bachelor’s degree (BA or BS) through
intermediate credit columns such as BA+15 or BA+30, to a master’s degree (MA), graduate credits
beyond a master’s (MA+15, MA+30, MA+45 or MA+60), and sometimes a specialist degree (EdS) or
doctorate (PhD/EdD).</li>
</ul>
<p>Your base salary is the single cell where your assigned step and lane intersect. Because lane
names are not standardized nationwide—one district writes “Class III” while the next writes
“Column C (BA+45 or MA)”—${SITE_NAME} preserves the district’s original column headers verbatim
and maps unambiguous lanes to standard levels so schedules can be compared side by side.</p>

<h2 id="three-numbers">The three benchmarks that summarize any schedule</h2>
<p>When you open an unfamiliar schedule with 20 rows and 8 columns, three cells tell you most of
what you need to know about how the district invests its payroll. Across the ${count(d.districts)}
annual teacher schedules published on ${SITE_NAME}${yearNote(d)}, those three benchmarks sit at:</p>
<dl class="stats">
<div><dt>Median starting pay (BA, step 1)</dt><dd>${about(startP50)}</dd></div>
<div><dt>Median master’s, step 10</dt><dd>${about(ma10P50)}</dd></div>
<div><dt>Median top of the scale</dt><dd>${about(maxP50)}</dd></div>
</dl>
${distributionChart(
  "how-to-read-dist",
  "Distribution of starting, mid-career and top-of-scale pay",
  "10th to 90th percentile spread across published annual teacher salary schedules on this site.",
  [
    { label: "BA, step 1", d: d.start },
    { label: "MA, step 10", d: d.ma10 },
    { label: "Top of scale", d: d.max },
  ],
)}
<ul>
<li><strong>Starting pay (BA, step 1)</strong> is the figure districts advertise on recruitment
flyers. It tells you what a brand-new graduate earns in year one, but it says almost nothing about
what an experienced teacher earns.</li>
<li><strong>Master’s at step 10</strong> measures mid-career pay for a teacher who has stayed in
the profession for roughly a decade and completed graduate study. In the median district here it
is ${times(d.ma10Multiple)} starting pay.</li>
<li><strong>Top of the scale</strong> is the highest published cell—usually the final step in the
rightmost education lane. In the median district it reaches ${times(d.careerMultiple?.p50 ?? null)}
starting pay, though the ratio varies widely from district to district.</li>
</ul>
<p>Explore how individual districts compare on each benchmark in our
<a href="${rankingPath("start")}">starting pay</a>, <a href="${rankingPath("ma10")}">master’s step
10</a> and <a href="${rankingPath("max")}">top of scale</a> rankings.</p>

<h2 id="index-schedules">Index schedules vs. dollar grids</h2>
<p>Some schedules—especially in Midwest states such as Ohio and parts of the Plains—are built from
an <strong>index</strong>. In an indexed schedule, BA Step 1 is assigned an index of <code>1.000</code>,
and every other cell is a fixed multiplier (for example, <code>1.045</code> for step 2 or
<code>1.120</code> for MA Step 1). Whenever the school board and union negotiate a higher base cell,
every cell on the grid automatically scales up by the same proportion. Dollar-only grids do not
have that built-in link: a district can raise early steps to attract recruits while adding smaller
increases—or none—to veteran steps.</p>

<h2 id="moving">How teachers move through the grid</h2>
<p><strong>1. Moving down a step.</strong> In a normal contract year, returning teachers advance
one step on the first day of the new contract year. That annual “step increase” is built into the
grid and happens even if the schedule numbers themselves do not change. During tight budgets,
however, districts sometimes negotiate a <em>step freeze</em> that holds everyone on the same row
for a year—see our guide on
<a href="${guidePath("teacher-step-freezes-and-longevity-traps")}">step freezes and longevity
traps</a> for how much a single frozen year costs over a decade.</p>
<p><strong>2. Moving across a lane.</strong> Earning graduate credits or an advanced degree shifts
you rightward to a higher column. Unlike step movement, lane changes require paperwork: pre-approval
in many districts, official transcripts, and strict submission deadlines. Read
<a href="${guidePath("how-to-move-across-salary-lanes")}">how to move across salary lanes</a>
before paying tuition.</p>
<p><strong>3. Initial placement when changing districts.</strong> Experienced hires do not
necessarily land on the step that matches their actual years in the classroom. Some districts
grant year-for-year credit for all public school teaching; others cap outside credit at 5, 8 or 10
years, or refuse to count private-school or part-time service. Always ask human resources for your
exact step and lane placement in writing before signing a contract.</p>

<h2 id="hidden-details">Five subtle details people miss on salary PDFs</h2>
<ol>
<li><strong>Blocked or blank cells.</strong> Many schedules leave the top steps of the BA column
empty—meaning a teacher who never earns graduate credits hits a salary ceiling after 8 to 12 years
even though the MA+30 column keeps climbing to step 25.</li>
<li><strong>Longevity gaps.</strong> A table that runs to “Step 25” may freeze pay between steps
16 and 20, then jump at step 20 and step 25. Look at the spacing between steps, not just the bottom
number.</li>
<li><strong>Single-column schedules with degree stipends.</strong> In several states—Texas is the
most prominent example—districts publish a single experience column for all teachers and add a flat
annual stipend (for instance, $1,000 to $3,000) for a master’s degree instead of separate
columns.</li>
<li><strong>Footnotes about retirement pickup.</strong> Some districts report salaries “including
employer-paid retirement contribution” while neighboring districts show pure cash base pay before
pension pickup. Always read the fine print below the table.</li>
<li><strong>Contract days.</strong> An annual salary of ${about(startP50)} for 180 work days is a
noticeably higher daily rate than the same figure for 195 work days.</li>
</ol>

<h2 id="what-it-leaves-out">What a salary schedule does not tell you</h2>
<p>Base pay is the largest part of teacher compensation, but not the whole package. A published
grid normally excludes:</p>
<ul>
<li><strong>Extra-duty and coaching stipends</strong> for varsity athletics, band, clubs, department
chair roles, tutoring or teaching an extra period (see <a href="/coaching-stipends">coaching
stipends</a>).</li>
<li><strong>Health insurance employee premiums</strong>, which can differ by several thousand
dollars a year between adjacent districts for family coverage.</li>
<li><strong>Retirement structure</strong>, including whether teachers pay into Social Security in
that state, how much of gross pay goes into the state pension, and how many years it takes to vest.</li>
<li><strong>Leave policies and work hours</strong>, such as duty-free planning periods, sick leave
caps and personal days—check <a href="/teacher-contracts">teacher contracts</a> where we have read
the underlying collective bargaining agreement.</li>
</ul>
${methodologyNote("The benchmark medians and percentile chart above come from each district’s latest published annual teacher schedule.")}`;
  },
};

const lanes: Guide = {
  slug: "how-to-move-across-salary-lanes",
  category: "basics",
  title: "How to move across salary lanes: BA to MA and MA+30 explained",
  description:
    "How teachers qualify for a higher salary column: graduate credits, semester vs. quarter hours, pre-approval rules, deadlines, tuition payback math and late-career pension effects.",
  summary: "What counts toward a higher column, transcript deadlines and how to calculate payback.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "teacher-pay-with-masters-degree",
    "how-to-read-a-teacher-salary-schedule",
    "six-figure-teacher-salary",
    "comparing-teacher-job-offers",
  ],
  body: (d) => html`<p class="lede">Steps reward time; lanes reward credentials. Moving one or two
columns to the right is the single largest permanent raise most teachers can unlock on their own
timetable, and once earned it compounds with every future step and cost-of-living adjustment. It is
also where missed fine print costs teachers thousands of dollars in wasted tuition or delayed
reclassification.</p>

<h2 id="what-lanes-are">How salary lanes are defined</h2>
<p>A typical district grid progresses from a bachelor’s degree (BA) through intermediate credit
milestones (BA+15, BA+30, BA+45), to a master’s degree (MA), then post-master’s credit bands
(MA+15, MA+30, MA+45, MA+60), and sometimes a specialist degree (EdS) or doctorate. Yet the exact
definitions live in the collective bargaining agreement or board policy—not inside the table
headers.</p>
<p>Three regional conventions matter most:</p>
<ul>
<li><strong>Semester hours vs. quarter hours.</strong> Most East Coast and Midwest contracts count
graduate <em>semester</em> credits. Many West Coast districts—especially in California, Oregon and
Washington—accept quarter hours (usually converting at 1.5 quarter units per semester unit) or
state clock hours (often 10 clock hours = 1 quarter credit).</li>
<li><strong>Credits earned before vs. after a degree.</strong> A common surprise in MA+15 and MA+30
columns: many districts require credits to be earned <em>after</em> the master’s degree conferral
date. Extra graduate credits taken while finishing a 45-credit master’s program may or may not
carry over into MA+15 depending on contract wording.</li>
<li><strong>“Equivalency” columns.</strong> Some schedules label a column “BA+45 or MA,” letting
teachers reach master’s-level pay through approved coursework without completing a formal degree.
Others reserve the rightmost columns strictly for earned master’s degrees plus subsequent credits.</li>
</ul>

<h2 id="what-counts">What usually counts—and what gets rejected</h2>
<p>Before spending money on a graduate course or continuing-education bundle, check your contract
against these standard HR screens:</p>
<ul>
<li><strong>Usually accepted:</strong> graduate-level courses (500-level or above) from a regionally
accredited college or university, related to your endorsement area, classroom pedagogy, curriculum
or educational leadership, with a grade of B or better (or “Pass” in pass/fail graduate courses).</li>
<li><strong>Frequently requires advance written approval:</strong> self-paced online professional
development courses partnered with universities, courses outside your current teaching license,
in-district “salary credit” workshops, and National Board Certification clock hours.</li>
<li><strong>Commonly rejected:</strong> undergraduate courses taken after your BA (even in a new
endorsement area, unless pre-approved), courses used to satisfy initial licensure conditions,
duplicate courses, or credits earned from unaccredited providers.</li>
</ul>
<p>Never rely on a colleague’s memory or a course vendor’s marketing page stating that credits
“count for lane advancement.” Email HR with the course syllabus, accrediting university and credit
type, and keep the written reply.</p>

<h2 id="timing">Deadlines, submission windows and lost semesters</h2>
<p>Unlike private-sector promotions, lane changes almost never take effect the week you finish a
class. Most contracts allow movement only once a year (effective at the start of the school year)
or twice a year (start of fall semester and start of spring semester). Two separate deadlines often
apply:</p>
<ol>
<li><strong>Intent-to-move notice:</strong> Many districts require written notice by February,
March or April if you plan to move lanes the following autumn, so the district can budget for the
higher salary. Skipping the spring notice can lock you out for a full school year even if you finish
the credits in July.</li>
<li><strong>Official transcript deadline:</strong> Official sealed or electronic transcripts from
the registrar typically must arrive by August 15, September 1 or October 1. An unofficial grade
report or an August course whose final grade posts on September 5 can push your raise back six
months to a full year.</li>
</ol>

<h2 id="worth">Pricing a lane move: break-even math</h2>
<p>Across the ${count(d.districts)} districts on ${SITE_NAME}${yearNote(d)}, the median starting
salary (BA, step 1) is ${about(d.start?.p50 ?? null)}, the median master’s step 10 salary is
${about(d.ma10?.p50 ?? null)} (${times(d.ma10Multiple)} starting pay), and the median top of the
scale—almost always in the highest graduate lane—is ${about(d.max?.p50 ?? null)}. Part of that
climb is years of experience, and part is column movement.</p>
<p>To calculate whether a specific lane change pays off in your district:</p>
<ol>
<li><strong>Measure the lane gap across multiple steps, not just your current row.</strong> Open
your district’s page on ${SITE_NAME} and subtract your current column from the target column at
your step today, five steps down and at the top of the schedule. On many grids the BA column caps
out early while the MA or MA+30 column keeps growing, so a $3,000 gap at step 4 can widen into a
$12,000+ annual gap by step 15.</li>
<li><strong>Subtract tuition reimbursement and tax effects.</strong> Check your contract for annual
tuition reimbursement caps (often $1,000 to $3,000 per year) or district-sponsored cohort
discounts, and factor in the federal Lifetime Learning Credit if you qualify.</li>
<li><strong>Divide net out-of-pocket cost by the annual after-tax raise.</strong> For example, on a
hypothetical schedule where moving from BA+15 to MA adds $4,500 a year in gross pay (roughly $3,400
after taxes) and the degree costs $12,000 net of district reimbursement, break-even arrives in
about 3.5 years—and every year after that is pure gain.</li>
<li><strong>Check final-average-salary pension formulas.</strong> Most state teacher pensions
calculate lifetime retirement benefits from your final 3 or 5 highest-earning years. Moving into
MA+30 or MA+45 at least five years before retirement does not just boost those final paychecks—it
permanently raises every pension check for the rest of your life.</li>
</ol>

<h2 id="caps">Lane caps, annual credit limits and freezes</h2>
<p>Before mapping out a multi-year course plan, verify three structural limits in your contract:</p>
<ul>
<li><strong>Maximum lane on the grid:</strong> If your district stops at MA+30, earning 15 more
credits toward MA+45 produces zero base-pay increase unless you move to another district.</li>
<li><strong>One-lane-per-year caps:</strong> Some districts limit you to advancing one column per
school year even if you earn 30 credits over a summer.</li>
<li><strong>BA step ceilings:</strong> If the BA column stops advancing at step 10 or 12, moving to
BA+15 or MA before hitting that wall prevents you from losing step increases while you wait.</li>
</ul>
${methodologyNote("The starting, master’s step 10 and top-of-scale medians referenced above are computed from all published annual teacher schedules on this site; the break-even math uses a clearly labeled hypothetical cost example.")}`,
};

const raises: Guide = {
  slug: "teacher-raises-explained",
  category: "basics",
  title: "How teacher raises work: step increases vs. schedule increases",
  description:
    "How step increases and across-the-board schedule increases combine, what published multi-year schedules show about typical annual raises, and how to read union contract raise headlines.",
  summary:
    "Step increases, across-the-board raises, off-schedule bonuses and real year-over-year data.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "teacher-step-freezes-and-longevity-traps",
    "how-to-read-a-teacher-salary-schedule",
    "teacher-starting-salary",
    "comparing-teacher-job-offers",
  ],
  body: (d) => {
    const r = d.raises;
    const data =
      r.compared === 0
        ? html`<p>Not enough districts on this site have schedules for two consecutive school years yet.
This section fills in automatically as additional multi-year schedules are published.</p>`
        : html`<dl class="stats">
<div><dt>Districts compared year over year</dt><dd>${count(r.compared)}</dd></div>
<div><dt>Raised starting pay</dt><dd>${pct(r.raisedShare)}</dd></div>
<div><dt>Median starting-pay change</dt><dd>${signed(r.medianStartPct)}</dd></div>
<div><dt>Median top-of-scale change</dt><dd>${signed(r.medianMaxPct)}</dd></div>
</dl>
<p>Among the ${count(r.compared)} districts on ${SITE_NAME} with published schedules for two
consecutive school years, ${pct(r.raisedShare)} raised starting pay and ${pct(r.flatShare)} kept
starting pay unchanged. The median across-the-board shift was ${signed(r.medianStartPct)} at BA
step 1 and ${signed(r.medianMaxPct)} at the top of the scale, and ${count(r.bigRaises)}
${r.bigRaises === 1 ? "district" : "districts"} increased starting pay by 5% or more in a single
year. See the largest individual shifts on the <a href="/insights#raises">teacher pay insights
page</a>.</p>`;
    return html`<p class="lede">When a school board announces a “4% teacher raise,” two teachers in
the same building can see very different numbers on their September paychecks—one might see 7%,
another 4%, and a veteran at the top step might see 2% or a one-time stipend. Understanding the
difference between a <strong>step increase</strong> and a <strong>schedule increase</strong> makes
contract headlines and budget announcements easy to decode.</p>

<h2 id="two-kinds">Two separate engines of pay growth</h2>
<p><strong>1. A step increase (vertical movement).</strong> Every year you complete in a district,
you normally move down one row on the salary schedule. The schedule itself does not have to change
at all for you to earn more money. Depending on the district, a single step typically adds between
1.5% and 4%—though some schedules flatten early and jump steeply later. Once you reach the bottom
row of your column, step increases stop altogether.</p>
<p><strong>2. A schedule increase (base-table adjustment).</strong> Also called a COLA
(cost-of-living adjustment), general wage increase or “on-schedule raise,” this changes the dollar
amounts printed inside the grid. It is set through collective bargaining or school board vote,
often covering two or three school years at once.</p>
<p><strong>How they stack together.</strong> Suppose a teacher is moving from Step 5 to Step 6 on a
column where Step 6 pays 3% more than Step 5, and the union negotiates a 3% on-schedule raise for
the new school year. That teacher moves down one row <em>and</em> lands on a row whose number is
3% higher—producing roughly a 6.1% increase in annual pay. Meanwhile, a teacher who already topped
out at Step 20 has no next step to move into and receives only the 3% schedule increase.</p>

<h2 id="data">What published schedules show year over year</h2>
${data}
<p>Notice that comparing two consecutive schedules measures only the <em>schedule increase</em>—not
the step movement an individual teacher earns by moving down a row. Even in districts where the
schedule itself stayed flat (0%), teachers below the top step still received a raise if steps were
not frozen.</p>

<h2 id="headline-traps">How to read contract raise headlines carefully</h2>
<p>Board press releases and local news stories frequently quote a single headline percentage that
blends several different items. Check the actual ratified agreement for five details:</p>
<ul>
<li><strong>“Total package” vs. “on-schedule” raises.</strong> Districts sometimes report a “5%
compensation increase” by adding together a 2.5% schedule increase, the cost of normal step
advancement (roughly 1.5% to 2%), and higher employer health-insurance contributions. Only the
on-schedule portion actually lifts the table.</li>
<li><strong>Off-schedule bonuses (one-time payments).</strong> Districts facing uncertain state aid
often offer a 2% or $2,000 one-time lump-sum bonus instead of lifting the salary grid. An
off-schedule payment disappears next year, does not compound on future raises, and in many states
does not count as pensionable salary.</li>
<li><strong>Front-loaded vs. back-loaded raises.</strong> When recruitment is tight, districts
sometimes raise steps 1–5 by 6% while raising steps 15–25 by 2%—or drop step 1 entirely and renumber
the rows. Check your exact cell, not just BA step 1.</li>
<li><strong>Mid-year effective dates and retro pay.</strong> A “3% raise effective January 1” adds
only 1.5% to your earnings during that school year, even though it lifts the base for the next
year. Conversely, when bargaining stretches past September, teachers often receive a lump-sum
retroactive check once the contract settles.</li>
<li><strong>Health-premium offsets.</strong> If your base pay rises by $1,800 while your employee
share of family health insurance rises by $1,200, your take-home gain is only $600 before taxes.</li>
</ul>

<h2 id="multi-year">Reading multi-year contracts</h2>
<p>Collective bargaining agreements commonly run two to four years and attach a separate salary
table for each year (for example, 2024–25, 2025–26 and 2026–27). Some agreements include a
<strong>reopener clause</strong> allowing either side to renegotiate wages—and sometimes health
benefits—in year two or three if state funding shifts. On ${SITE_NAME}, each district page displays
the latest published schedule in force and lists earlier school years under “Pay over the years” so
you can verify how consistently the district actually lifted its scale in the past.</p>
${methodologyNote("Year-over-year raise statistics count only districts on this site with published annual teacher schedules in two consecutive school years.")}`;
  },
};

const freezesAndLongevity: Guide = {
  slug: "teacher-step-freezes-and-longevity-traps",
  category: "basics",
  title: "Teacher step freezes, flat schedules and longevity traps explained",
  description:
    "How a single step freeze compounds over a 10-year teaching career, why steep vs. flat schedules pay differently over time, and how to read longevity steps before accepting a job.",
  summary:
    "How step freezes compound over a decade, flat vs. steep career curves and hidden longevity gaps.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-raises-explained",
    "how-to-read-a-teacher-salary-schedule",
    "comparing-teacher-job-offers",
    "six-figure-teacher-salary",
  ],
  body: (d) => {
    const startP50 = d.start?.p50 ?? null;
    const cm = d.careerMultiple;
    // Minh họa tác động cộng dồn từ trung vị lương khởi điểm thật của site (nếu có dữ liệu).
    const freezeExample =
      startP50 !== null
        ? html`<p>To see why a freeze hurts long after the budget recovers, take the site’s median
starting salary of ${about(startP50)} and imagine a simplified schedule that adds 3% per step for
10 steps (with no other schedule changes). A teacher who advances every year earns roughly
${about(startP50 * 1.03 ** 9)} by year 10. A teacher whose step is frozen in year 2—and never
restored—stays one row behind for the next nine years, earning roughly ${about(startP50 * 1.03 ** 8)}
in year 10 and forfeiting roughly ${about(startP50 * 0.34)} in cumulative gross pay over that
10-year stretch, even though only a single year was frozen.</p>`
        : html`<p>Even a single frozen year that is never restored leaves a teacher one row behind for
the rest of their climb up the schedule—compounding across every subsequent year until they finally
reach the top step.</p>`;
    return html`<p class="lede">Most teachers compare districts by looking at two numbers: where pay
starts and where it tops out. Yet two districts with identical starting pay and identical maximum
salaries can differ by tens of thousands of dollars over a ten-year career—because of <strong>how
pay climbs between step 1 and the top</strong>, and whether the district has a history of freezing
steps.</p>

<h2 id="how-freezes-work">What a step freeze actually is</h2>
<p>During a step freeze, teachers complete a full year of classroom service but remain on the same
step row the following school year. A teacher on Step 4 stays on Step 4 instead of advancing to Step
5. Sometimes the district still grants a small across-the-board percentage bump while freezing
steps; in severe budget crises, both steps and schedule numbers stay frozen.</p>
<p>The crucial distinction is <strong>temporary delay vs. permanent loss</strong>:</p>
<ul>
<li><strong>Restored (catch-up) freeze:</strong> The contract explicitly states that once revenue
rebounds, teachers advance two steps in a future year—returning them to the step that matches their
actual years of service. You lose pay only during the frozen years.</li>
<li><strong>Unrestored freeze:</strong> Steps simply resume at one per year after the freeze ends.
You stay permanently behind your actual years of experience until you hit the top step—or leave for
a district that credits your real years of teaching.</li>
</ul>
${freezeExample}

<h2 id="curve-shape">Flat vs. steep schedules: the career multiple</h2>
<p>Even without freezes, schedules vary dramatically in how steeply they reward experience and
graduate study. Across the ${count(d.districts)} schedules on ${SITE_NAME}${yearNote(d)}, the ratio
of top-of-scale pay to starting pay (the <strong>career multiple</strong>) varies widely:</p>
<dl class="stats">
<div><dt>Flattest tenth (10th percentile)</dt><dd>${times(cm?.p10 ?? null)}</dd></div>
<div><dt>Median district</dt><dd>${times(cm?.p50 ?? null)}</dd></div>
<div><dt>Steepest tenth (90th percentile)</dt><dd>${times(cm?.p90 ?? null)}</dd></div>
</dl>
<p>A schedule at ${times(cm?.p10 ?? null)} puts almost all of its payroll into entry pay: great for
a teacher who plans to stay three years, much less rewarding for a career educator. A schedule at
${times(cm?.p90 ?? null)} pays dramatically more to experienced teachers with graduate credits,
making long-term retention far more lucrative.</p>

<h2 id="three-shapes">Three step-curve shapes to recognize</h2>
<ol>
<li><strong>Steady linear climb.</strong> Each step adds roughly the same dollar amount (or a
consistent 2.5%–3.5%) from Step 1 to Step 15 or 20. Pay is predictable and easy to plan around.</li>
<li><strong>Front-loaded / fast-top schedules.</strong> Some suburban districts reach their maximum
base salary by Step 12 to Step 15. Because you hit peak earnings early and hold that peak for 15+
years, a fast-top schedule often produces far higher <em>lifetime</em> earnings than a schedule with
a slightly higher final number at Step 30.</li>
<li><strong>Back-loaded “balloon” schedules.</strong> Several contracts keep steps 1–12 relatively
compressed—sometimes adding only $600 to $900 per year—then deliver huge $4,000 to $8,000
jumps at steps 15, 18 or 20. If you leave in year 8, you never see the pay the headline top number
implied.</li>
</ol>

<h2 id="longevity-traps">Spotting longevity traps on a grid</h2>
<p>Longevity steps reward long tenure, but they can distort comparisons when read quickly:</p>
<ul>
<li><strong>Multi-year plateaus.</strong> Look carefully at the step column on any district page on
${SITE_NAME}. A table may show steps 1 through 15 consecutively, then jump directly to “Step 20,”
“Step 25” and “Step 30.” Those gaps mean <em>four or five consecutive years with zero step raise</em>
between longevity tiers.</li>
<li><strong>In-district-only longevity.</strong> Many contracts count outside teaching experience
for regular steps (1–15) but restrict longevity steps (20, 25, 30) strictly to years served
<em>inside that district</em>. An experienced hire transferring in at year 12 may never qualify for
the bottom rows of the schedule.</li>
<li><strong>Separate longevity stipends.</strong> Conversely, some districts omit longevity from the
main salary table entirely and list it as a paragraph in the contract (e.g., “$2,500 after 15
years”). Those districts look slightly lower at the top of the grid than they actually pay veteran
staff.</li>
</ul>

<h2 id="how-to-check">How to protect yourself before signing</h2>
<ul>
<li><strong>Use the 10-year projection in our calculator.</strong> Every district page on
${SITE_NAME} includes a salary calculator that sums 10 consecutive years from your starting step
and lane, holding the top step once you reach it. Compare 10-year totals—not just year one—between
competing districts.</li>
<li><strong>Check the “Pay over the years” table.</strong> Where we have multiple school years for a
district, check whether the schedule actually moved upward each year or stayed flat.</li>
<li><strong>Ask union reps directly.</strong> A local union officer will tell you immediately
whether the district froze steps in the past decade and whether frozen steps were ever restored.</li>
</ul>
${methodologyNote("The career-multiple percentiles (10th, 50th and 90th) are computed from all published annual teacher schedules with both a BA step 1 figure and a top-of-scale figure; the 10-year freeze example applies a 3% illustrative step rate to the live site median starting salary.")}`;
  },
};

const contractDays: Guide = {
  slug: "teacher-contract-days-and-hours",
  category: "basics",
  title: "Teacher contract days, daily rates and hourly pay explained",
  description:
    "How many days and hours a teacher contract covers, how to convert annual teacher salary into a daily or hourly rate, 10-month vs. 12-month paychecks, and how sick and personal leave add value.",
  summary:
    "Student days vs. work days, daily and hourly pay math, 10- vs. 12-month checks and leave banks.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "comparing-teacher-job-offers",
    "teacher-starting-salary",
    "teacher-stipends-longevity-extra-duty-pay",
    "teacher-vs-nurse-and-federal-pay",
  ],
  body: (d) => {
    const startP50 = d.start?.p50 ?? null;
    const ma10P50 = d.ma10?.p50 ?? null;
    const maxP50 = d.max?.p50 ?? null;
    const rateRow = (label: string, cents: number | null) => {
      if (cents === null) {
        return html``;
      }
      const perDay = (days: number) => rateDollars(Math.round(cents / days));
      const perHour = (days: number) => rateDollars(Math.round(cents / (days * 7.5)));
      return html`<tr>
<th scope="row">${label} (${about(cents)})</th>
<td>${perDay(180)}</td>
<td>${perDay(185)}</td>
<td>${perDay(190)}</td>
<td>${perDay(200)}</td>
<td>${perHour(185)}</td>
</tr>`;
    };
    const rateTable =
      startP50 !== null || ma10P50 !== null || maxP50 !== null
        ? scroll(
            "Daily and hourly rates at site medians across contract lengths",
            html`<table class="schedule">
<caption>Annual site medians converted to daily pay across four common contract lengths, plus contractual hourly rate at 185 days × 7.5 hours.</caption>
<thead><tr><th scope="col">Benchmark</th><th scope="col">180 days</th><th scope="col">185 days</th><th scope="col">190 days</th><th scope="col">200 days</th><th scope="col">Per hour (185×7.5h)</th></tr></thead>
<tbody>
${rateRow("Median starting pay", startP50)}
${rateRow("Median MA, step 10", ma10P50)}
${rateRow("Median top of scale", maxP50)}
</tbody>
</table>`,
          )
        : "";
    const contractNote =
      d.extra && d.extra.contractDistricts > 0
        ? html`<p>Where we have read collective bargaining agreements directly, our
<a href="/teacher-contracts">teacher contracts section</a> currently covers
${count(d.extra.contractDistricts)} districts across ${count(d.extra.contractStates)} states—quoting
exact work days, sick leave accumulation caps and personal days with page numbers from each
agreement.</p>`
        : html`<p>Where we have read collective bargaining agreements directly, our
<a href="/teacher-contracts">teacher contracts section</a> quotes exact work days, sick leave caps
and personal days with page numbers from each agreement.</p>`;
    return html`<p class="lede">A teacher’s annual salary does not pay for a 260-workday corporate
calendar—it pays for a fixed number of <strong>contract days</strong>, usually between 180 and 200.
Two districts advertising the exact same salary can differ by 10 to 15 full working days a year,
which quietly shifts the real daily wage by 5% to 8%.</p>

<h2 id="days">Student instructional days vs. teacher contract days</h2>
<p>Most states require roughly 175 to 180 instructional days (or an equivalent count of
instructional hours) for students. Teacher contracts stack additional paid duty days on top of the
student calendar:</p>
<ul>
<li><strong>Pre-service and classroom setup days</strong> before students arrive in August or
September (often 2 to 5 days, with extra orientation days for new hires).</li>
<li><strong>Professional development and institute days</strong> scheduled across the school year.</li>
<li><strong>Parent-teacher conference days</strong>, sometimes credited as evening blocks paired
with a non-student day.</li>
<li><strong>Grading, records and close-out days</strong> at the end of quarters or semesters.</li>
</ul>
<p>The sum of instructional days plus non-instructional duty days is your <strong>contract
year</strong>. Many districts print that number at the top of the salary schedule (for example,
“184-day certificated schedule”); others place it inside the collective bargaining agreement.</p>

<h2 id="daily-rate">Converting annual teacher pay into daily and hourly rates</h2>
<p>Your <strong>per-diem (daily) rate</strong> is simply annual base salary divided by contract
days. Districts use that exact figure to dock unpaid leave, pay teachers who work extended summer
days, or prorate mid-year hires. Dividing again by the length of the contractual work day (often
7.0 to 7.75 hours, excluding an unpaid lunch where applicable) gives the <strong>contractual hourly
rate</strong>—though many teachers work additional hours grading and planning outside the defined
duty day.</p>
${rateTable}
<p>Notice how much calendar length shifts the comparison: at the site’s median starting salary of
${about(startP50)}, moving from a 180-day contract to a 200-day contract lowers the daily rate by
10%—equivalent to working two extra full weeks for the same annual check. Whenever a schedule on
${SITE_NAME} prints its contract days, the calculator on that district page computes the per-diem
rate automatically.</p>

<h2 id="hours">What the contract day actually protects</h2>
<p>Beyond total days, collective bargaining agreements define daily working conditions that carry
real economic value:</p>
<ul>
<li><strong>Contractual work-day length:</strong> typically 7 hours to 7 hours 45 minutes, setting
when staff meetings and before/after-school duties can be required.</li>
<li><strong>Duty-free lunch:</strong> commonly 30 to 45 uninterrupted minutes guaranteed by contract
or state statute.</li>
<li><strong>Planning / preparation time:</strong> daily or weekly minutes protected for lesson
prep and grading. When a district asks a teacher to give up prep time to cover an absent
colleague’s class, stronger contracts require an explicit “class coverage” or overload payment.</li>
<li><strong>Mandatory evening events:</strong> contracts often cap required unpaid evenings (such as
open house and curriculum night) to two or three per year.</li>
</ul>

<h2 id="paychecks">Summer pay: 10-month vs. 12-month checks</h2>
<p>A common misconception among people outside education is that teachers receive “paid summer
vacation.” In reality, teachers are paid strictly for their contract days, and most districts let
employees choose (or default to) spreading those contract earnings across 24 semi-monthly or 26
biweekly paychecks over 12 months instead of 10 months. Choosing 12-month pay does not add extra
money; it withholds a portion of each school-year paycheck and releases it over July and August so
household bills and health insurance deductions stay steady year-round. Our district calculator
shows the simple annual ÷ 12 monthly check figure for quick budgeting.</p>

<h2 id="leave">Sick days, personal days and retirement leave payouts</h2>
<p>Paid leave does not appear on the salary schedule, yet it differs dramatically between
districts:</p>
<ul>
<li><strong>Annual sick leave accrual:</strong> commonly 10 to 15 days per school year.</li>
<li><strong>Accumulation caps:</strong> some districts allow unlimited sick-leave banking across an
entire career, while others cap banked days at 120, 180 or 250 days.</li>
<li><strong>Retirement severance payout:</strong> many districts pay retiring teachers for a fraction
(for example, 25% to 50%) of unused sick days at their final daily rate—or allow unused sick days
to purchase additional pension service credit. Over a 30-year career, an unused leave bank can be
worth $15,000 to $40,000 at retirement.</li>
<li><strong>Personal days:</strong> typically 2 to 4 days per year, with rules on whether unused
personal days roll over into sick leave or convert to cash.</li>
</ul>
${contractNote}
${methodologyNote("The daily and hourly conversion table divides the live site median starting, master’s step 10 and top-of-scale salaries by illustrative 180-, 185-, 190- and 200-day calendars (and a 7.5-hour contract day). Actual contract days vary by district.")}`;
  },
};

export const BASICS_GUIDES: Guide[] = [howToRead, lanes, raises, freezesAndLongevity, contractDays];
