/**
 * Nhóm bài "Job offers, extra pay & public-sector comparisons" (5 bài, D-173, D-190): so sánh lời
 * mời làm việc, chuyển bang, phụ cấp/thâm niên, lương dạy thay và so sánh giáo viên – y tá – công
 * chức liên bang GS.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { statesBy } from "../guides";
import {
  about,
  count,
  dollars,
  type Guide,
  methodologyNote,
  rateDollars,
  scroll,
  stateLink,
  times,
  yearNote,
} from "./guide-helpers";

const offers: Guide = {
  slug: "comparing-teacher-job-offers",
  category: "career",
  title: "How to compare teacher job offers between school districts",
  description:
    "An eight-part framework for comparing competing teaching job offers: verified step placement, 5- and 10-year cumulative earnings, lane rules, contract days, stipends, benefits and pension rules.",
  summary:
    "An 8-point playbook for pricing two teaching offers over five and ten years, not just year one.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "how-to-read-a-teacher-salary-schedule",
    "teacher-step-freezes-and-longevity-traps",
    "teacher-contract-days-and-hours",
    "moving-states-as-a-teacher-pay-guide",
  ],
  body: (d) => html`<p class="lede">Two teaching offers that look identical in year one can diverge
by $30,000 to $80,000 over the next decade. Because public school districts publish their salary
schedules and collective bargaining agreements, you do not have to guess which offer pays more—you
can price both offers line by line before you sign.</p>

<h2 id="checklist">An eight-point checklist for weighing competing offers</h2>
<ol>
<li><strong>Get your exact step and lane in writing—never rely on BA step 1.</strong> Ask each HR
office which step and lane your transcripts and prior experience place you on. One district may
credit eight years of prior service while a neighbor caps outside hires at five. That three-step
difference can easily outweigh a higher advertised base grid.</li>
<li><strong>Sum five-year and ten-year earnings, not just year one.</strong> Follow your lane down
both schedules. Some districts give steep raises in years 1–7 and flatten out; others keep early
steps modest and pay heavily after step 10. Across the ${count(d.districts)} schedules on
${SITE_NAME}${yearNote(d)}, master’s step 10 is ${times(d.ma10Multiple)} starting pay and top of
scale is ${times(d.careerMultiple?.p50 ?? null)} starting pay in the median district—use our
district calculator’s 10-year projection to compare cumulative pay directly.</li>
<li><strong>Check lane rules and ceilings.</strong> If you hold a BA today and plan to finish a
master’s or MA+30, compare how wide the column jumps are, whether the district caps BA teachers at
a lower step, how much tuition reimbursement the contract offers, and whether online graduate
credits qualify.</li>
<li><strong>Divide salary by contract days.</strong> A 180-day contract and a 195-day contract at
the same annual salary differ by three full weeks of work every year. Where we have read the
district’s agreement, <a href="/teacher-contracts">teacher contracts</a> shows exact work days,
sick leave caps and personal days.</li>
<li><strong>Price health insurance and payroll deductions.</strong> Ask for the benefits summary
sheet for the exact tier you need (employee-only, employee + spouse, or family). In some metros,
one district covers 95% of a family PPO plan while the district next door passes $600 to $900 a
month to the employee—a $7,000 to $10,000 difference in take-home pay that never shows up on the
salary grid.</li>
<li><strong>Compare retirement and Social Security rules.</strong> Check the employee pension
contribution percentage, vesting period, and—when comparing across state lines—whether the job
participates in Social Security.</li>
<li><strong>Add only stipends you will genuinely work.</strong> Coaching, band, department chair,
National Board Certification or special-education stipends can add thousands per year, but only
count roles that are actually open and funded (see <a href="/coaching-stipends">coaching
stipends</a>).</li>
<li><strong>Check contract stability and recent raise history.</strong> A district operating under
a settled three-year agreement with scheduled annual raises carries less risk than one working on
an expired contract with a history of step freezes. Check “Pay over the years” on each district’s
page on ${SITE_NAME} to see whether the schedule actually rose in recent years.</li>
</ol>

<h2 id="worked-method">How to build a 5-year side-by-side worksheet</h2>
<p>Open a simple spreadsheet with two columns (District A and District B) and fill in five rows:</p>
<ul>
<li><strong>Row 1 — 5-year gross base pay:</strong> Sum your verified starting cell plus the next
four steps in your expected lane (assuming no schedule increases, so both districts are compared on
an apples-to-apples basis).</li>
<li><strong>Row 2 — Expected stipends (× 5 years):</strong> Include guaranteed degree or shortage
supplements and any extra-duty role you have been offered in writing.</li>
<li><strong>Row 3 — Minus employee health premiums (× 5 years):</strong> Multiply the monthly
employee premium by 12 and by 5.</li>
<li><strong>Row 4 — Minus commute cost (× 5 years):</strong> A 35-mile round-trip commute costs far
more in fuel, maintenance and time than a 6-mile commute.</li>
<li><strong>Row 5 — Contract days worked:</strong> Note the difference in total work days over five
years (for instance, 10 extra days per year equals 50 extra days—more than a full quarter of a
school year—over five years).</li>
</ul>

<h2 id="questions-for-hr">Five questions to ask HR before accepting</h2>
<ul>
<li>“Based on my transcripts and verification letters, what exact step and column will appear on my
first contract?”</li>
<li>“What is the employee monthly payroll deduction for the health and dental plan I need?”</li>
<li>“How many contract days are in the upcoming school year, and how many extra orientation days are
required for new hires?”</li>
<li>“Is the current salary schedule settled for the upcoming school year, or are negotiations still
open?”</li>
<li>“If I complete graduate credits before fall, what is the intent-to-move deadline and transcript
cutoff date?”</li>
</ul>

<h2 id="benchmarks">Sitewide reference benchmarks</h2>
<p>To orient any offer quickly against published schedules nationwide (${count(d.districts)}
districts on ${SITE_NAME}${yearNote(d)}):</p>
<dl class="stats">
<div><dt>Median BA, step 1</dt><dd>${about(d.start?.p50 ?? null)}</dd></div>
<div><dt>Median MA, step 10</dt><dd>${about(d.ma10?.p50 ?? null)}</dd></div>
<div><dt>Median top of scale</dt><dd>${about(d.max?.p50 ?? null)}</dd></div>
</dl>
<p>Use <a href="/compare">Compare</a> to put up to four finalist districts side by side at the
exact same lane and step, or open the <a href="/calculator">Salary calculator</a> for a 10-year
cell-by-cell projection.</p>
${methodologyNote("The sitewide reference medians come from each district’s latest published annual teacher schedule on this site.")}`,
};

const movingStates: Guide = {
  slug: "moving-states-as-a-teacher-pay-guide",
  category: "career",
  title: "Moving states as a teacher: pay, step placement, licensing and pensions",
  description:
    "What experienced teachers need to check before relocating to another state: out-of-state step credit caps, license reciprocity limits, pension vesting, Social Security rules and comparing districts.",
  summary:
    "Relocating across state lines: step credit caps, licensing reality, pension vesting and pay comparisons.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-salary-by-state",
    "comparing-teacher-job-offers",
    "california-teacher-salary-guide",
    "texas-teacher-salary-guide",
  ],
  body: (d) => {
    const byStart = statesBy(d.states, (s) => s.medianStart);
    const byMax = statesBy(d.states, (s) => s.medianMax);
    const topStart = byStart[0];
    const bottomStart = byStart[byStart.length - 1];
    const topMax = byMax[0];
    const bottomMax = byMax[byMax.length - 1];
    const spreadSentence =
      topStart && bottomStart && topMax && bottomMax && topStart !== bottomStart
        ? html`<p>Across the ${count(byStart.length)} states with at least five published districts
on ${SITE_NAME}, median starting pay runs from ${about(bottomStart.medianStart)} in
${stateLink(bottomStart)} to ${about(topStart.medianStart)} in ${stateLink(topStart)}, while median
top-of-scale pay runs from ${about(bottomMax.medianMax)} in ${stateLink(bottomMax)} to
${about(topMax.medianMax)} in ${stateLink(topMax)}. Relocating can mean a dramatic pay raise—or an
unexpected pay cut—depending on how your experience and credentials translate.</p>`
        : "";
    return html`<p class="lede">Moving from one state to another is one of the highest-stakes
financial decisions a career teacher can make. Two teachers with ten years in the classroom and a
master’s degree can see their gross salary, pension trajectory and take-home pay shift by tens of
thousands of dollars overnight—and not always in the direction a headline state ranking suggests.</p>
${spreadSentence}

<h2 id="step-caps">1. Out-of-state step placement caps</h2>
<p>The biggest financial surprise when crossing state lines is losing credit for years already
taught. Unlike state-level licensing, <strong>salary step credit is decided district by
district</strong> (except in a handful of states with statewide schedules):</p>
<ul>
<li><strong>Full-credit districts</strong> place a 12-year teacher directly on Step 13 regardless of
which state those years were taught in, provided the teaching was full-time in an accredited public
school under a valid license.</li>
<li><strong>Capped districts</strong> limit outside hires to 5, 7, 8 or 10 years of prior service. A
14-year teacher entering a district with a 7-year cap drops six steps on day one—potentially losing
$8,000 to $15,000 every year until they hit the top of the grid.</li>
<li><strong>Hard-to-staff exceptions:</strong> Some capped districts have board authority to waive
step caps for special education, bilingual, math, science or speech-language hires. Always ask
whether a placement exception is available before assuming the cap is immovable.</li>
</ul>

<h2 id="lanes-transfer">2. How your education lane transfers</h2>
<p>Verify how the target district translates your credits and degree:</p>
<ul>
<li>If you move from a state that uses <strong>BA / MA / MA+30</strong> lanes to a state like
California or Washington that uses <strong>BA+45 / BA+60 / BA+75 / MA+90</strong> unit columns, ask
whether graduate credits earned <em>before</em> your master’s degree count toward total post-BA
units.</li>
<li>If you move into a state where districts use <strong>single-column schedules plus a flat
master’s stipend</strong> (such as many Texas ISDs), your MA+30 credits may not generate extra pay
beyond the standard master’s stipend.</li>
<li>Order official sealed or electronic transcripts from every university you attended—plus written
HR verification-of-experience forms from every previous district—months before applying.</li>
</ul>

<h2 id="licensing">3. The myth of “automatic” license reciprocity</h2>
<p>Most states participate in the NASDTEC Interstate Agreement, which teachers often hear described
as “reciprocity.” In practice, it is <strong>not</strong> automatic license transfer. It means the
receiving state has a documented pathway to evaluate your existing credential—but it may still
require:</p>
<ul>
<li>A state-specific exam (for example, California’s CSET/RICA alternatives, Texas TExES exams,
Massachusetts MTEL or New York NYSTCE).</li>
<li>A state-specific reading-instruction, English-learner (CLAD/ELL) or state-history course
within 1 to 3 years on a provisional or temporary license.</li>
<li>Check whether provisional-license hires are paid on the standard teacher schedule or on a
lower “intern / provisional” row until the state exam is cleared.</li>
</ul>

<h2 id="pensions">4. Pension vesting and Social Security gaps</h2>
<p>Before relocating mid-career, check the retirement rules in <em>both</em> your departing state
and your destination state:</p>
<ul>
<li><strong>Vesting cliff:</strong> Public teacher pensions typically require 5, 7, 8 or 10 years
of service to vest. Leaving a state at year 4 when vesting is at year 5 means forfeiting the
employer’s pension match and receiving only a refund of your own contributions plus modest interest.</li>
<li><strong>Frozen final-average-salary effect:</strong> Even if you are already vested in State A,
your pension from State A is calculated from your salary when you left—which is not indexed to
inflation between your departure and retirement age. Moving at year 12 to start over in State B
usually yields a noticeably smaller combined pension than spending 25–30 years in a single system.</li>
<li><strong>Social Security coverage:</strong> Roughly one-third of US public school teachers work
in non-Social-Security states (including California, Texas, Ohio, Illinois, Massachusetts, Colorado,
Louisiana, Maine, Missouri, Nevada and parts of Georgia, Kentucky and Rhode Island). Moving between
a Social Security state and a non-Social-Security state changes both your payroll withholding (6.2%
FICA) and your retirement benefits. Note that federal Social Security Fairness Act reforms (enacted
in January 2025) repealed the Windfall Elimination Provision (WEP) and Government Pension Offset
(GPO), removing the old federal penalty on Social Security benefits earned in covered jobs—check
current SSA guidance for your specific work history.</li>
</ul>

<h2 id="compare-real">5. Compare real target districts, not state averages</h2>
<p>State medians are only a starting map. Within a single state, metro-area districts routinely pay
30% to 60% more than rural districts. Browse our <a href="/#states-heading">state pages</a> to pick
three to five specific districts in the metro area you are considering, then load them side by side
in <a href="/compare">our compare tool</a> alongside your current district at your exact step and
lane. Pair the base pay gap with local housing costs, state income taxes and employee health
premiums to calculate true net gain or loss.</p>
${methodologyNote("State median ranges cited above come from all states with at least five published annual district schedules on this site.")}`;
  },
};

const stipends: Guide = {
  slug: "teacher-stipends-longevity-extra-duty-pay",
  category: "career",
  title: "Teacher stipends, longevity pay and extra duty pay explained",
  description:
    "How school districts pay teachers beyond the base salary schedule: athletic coaching stipends, band and club advising, overload classes, summer school, longevity pay and pension rules.",
  summary:
    "Pay beyond the grid: coaching and activity stipends, sixth-period overload, longevity and supplements.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "six-figure-teacher-salary",
    "comparing-teacher-job-offers",
    "teacher-contract-days-and-hours",
    "how-to-read-a-teacher-salary-schedule",
  ],
  body: (d) => {
    const coachLine =
      d.extra && d.extra.coachingDistricts > 0
        ? html`<p>Across the ${count(d.extra.coachingDistricts)} school districts with published
coaching stipend schedules on ${SITE_NAME}, the median top stipend is
<strong>${dollars(d.extra.coachingMedianFootballCents)}</strong> for a head varsity football coach
and <strong>${dollars(d.extra.coachingMedianBasketballCents)}</strong> for a head varsity
basketball coach. Browse state-by-state tables on our
<a href="/coaching-stipends">coaching stipends page</a>.</p>`
        : html`<p>Browse published varsity coaching and band director stipends by state and district
on our <a href="/coaching-stipends">coaching stipends page</a>.</p>`;
    return html`<p class="lede">The base salary schedule covers classroom teaching during the regular
contract year, but many public school educators earn an additional $2,000 to $15,000+ a year
through <strong>supplemental schedules</strong>: athletic coaching, performing arts, clubs,
department leadership, overload classes, summer school and longevity awards.</p>

<h2 id="stipends">Coaching and student-activity stipends</h2>
<p>A stipend pays a set amount for a seasonal or year-round responsibility outside the normal
instructional day—such as head or assistant coach, marching band or choir director, drama sponsor,
yearbook adviser, debate coach or student council adviser. Districts calculate stipends using one
of two systems:</p>
<ul>
<li><strong>Percentage-of-base schedules (indexed stipends).</strong> Each position carries a fixed
percentage—for example, 12% for head varsity football or 6% for yearbook adviser—multiplied by a
reference cell (commonly BA step 1, or a separate stipend base). Some contracts also step the
percentage upward with years in that coaching role. Because indexed stipends are tied to the
teacher salary grid, they rise automatically whenever the base schedule increases.</li>
<li><strong>Flat-dollar schedules.</strong> Each role lists a fixed dollar figure (for instance,
$5,500 for head coach and $3,200 for assistant). Flat stipends are easy to read, but they often
lag inflation for years unless the union specifically renegotiates the extra-duty appendix.</li>
</ul>
${coachLine}
<p><strong>Check the implied hourly rate.</strong> A $5,000 varsity coaching stipend sounds
generous until you divide it by 300+ hours of after-school practices, bus rides, film study and
Saturday tournaments (roughly $16/hour). By contrast, a $2,000 department-chair or NHS-adviser
stipend requiring 40 hours of work yields $50/hour. Pricing time commitment alongside dollar
amount helps you pick extra roles sustainably.</p>

<h2 id="extra-duty">Overload periods, summer school and hourly extra duty</h2>
<p>Unlike season-long stipends, <strong>extra-duty pay</strong> compensates instructional or
professional work added to your schedule:</p>
<ul>
<li><strong>Sixth-period / overload teaching.</strong> When a secondary teacher gives up their
daily planning period to teach an extra section all semester or year, strong union contracts pay a
pro-rata fraction of the teacher’s own salary—commonly 1/5 (20%) or 1/6 (16.7%) of base pay. On a
$70,000 base salary, a full-year 1/6 overload adds roughly $11,667—often the single highest-paying
supplemental assignment in public education. Other districts pay a flat per-semester overload
stipend instead.</li>
<li><strong>Internal class coverage.</strong> Covering a colleague’s class during your prep period
when substitutes are unavailable typically pays a flat contractual rate (often $25 to $60 per
period) or banks hours toward personal leave.</li>
<li><strong>Summer school, tutoring and curriculum writing.</strong> Usually paid at a fixed
contractual hourly rate—either a flat district rate (for example, $35 to $65/hour) or a fraction
of the teacher’s per-diem rate.</li>
</ul>

<h2 id="longevity">Longevity pay: on-schedule vs. off-schedule</h2>
<p>After teachers reach the last regular step of their lane, many districts pay <strong>longevity
increments</strong> to reward 15, 20, 25 or 30 years of service:</p>
<ul>
<li><strong>On-schedule longevity rows</strong> appear directly at the bottom of the salary table
and are already included in each district’s top-of-scale figure on ${SITE_NAME}.</li>
<li><strong>Off-schedule longevity stipends</strong> are written as separate contract paragraphs
(for instance, “$1,500 after 15 years in the district, increasing to $3,000 after 20 years”).
Because those payments sit outside the grid, the printed top of the schedule understates actual
veteran base compensation.</li>
</ul>

<h2 id="other">Credential and shortage-area supplements</h2>
<ul>
<li><strong>National Board Certification (NBCT):</strong> Several states (such as Washington, North
Carolina and Maryland) and hundreds of local districts pay annual stipends—often $2,000 to
$10,000+—for National Board Certified Teachers, sometimes with an additional bonus for teaching in
a Title I or high-poverty school.</li>
<li><strong>Hard-to-staff subject stipends:</strong> Annual bonuses for special education,
bilingual/dual-language, math, physics, chemistry or speech-language pathology positions.</li>
<li><strong>Flat advanced-degree stipends:</strong> In districts without separate MA or PhD columns,
advanced degrees are paid as an annual flat supplement added on top of the main step table.</li>
</ul>

<h2 id="pension-and-overtime">Retirement and tax treatment</h2>
<p>Two legal rules matter if you count heavily on supplemental pay:</p>
<ul>
<li><strong>Pension credit varies by state.</strong> Some state teacher retirement systems count
ongoing coaching, department-chair and longevity stipends toward final average salary; others
exclude summer school, tutoring or one-time stipends—or cap how much final-year pay can jump to
prevent “pension spiking.” Check your state pension handbook before counting on extra-duty pay in
your final three years.</li>
<li><strong>FLSA overtime exemption.</strong> Salaried classroom teachers are generally exempt from
federal Fair Labor Standards Act overtime rules, so extra-duty stipends and coaching pay are paid
at contract rates rather than time-and-a-half (and do not qualify for the federal
<a href="/no-tax-on-overtime-calculator">no tax on overtime deduction</a>).</li>
</ul>
<p>For base-pay context, the median top of the teacher schedule across the ${count(d.districts)}
districts on ${SITE_NAME} is ${about(d.max?.p50 ?? null)}.</p>
${methodologyNote("Base top-of-scale medians cover all published annual teacher schedules on this site; coaching stipend medians cover every district with a published extra-duty stipend schedule matching head varsity roles.")}`;
  },
};

const substitute: Guide = {
  slug: "substitute-teacher-pay-explained",
  category: "career",
  title: "Substitute teacher pay explained: daily rates, long-term rates and tiers",
  description:
    "How school districts pay substitute teachers: daily and half-day rates, pay tiers by degree or teaching license, long-term sub rates, building substitutes and direct-hire vs. staffing agencies.",
  summary:
    "Daily, half-day, long-term and building-sub pay tiers, plus how sub rates compare with step 1.",
  published: "2026-12-04",
  updated: "2026-12-08",
  related: [
    "teacher-starting-salary",
    "teacher-contract-days-and-hours",
    "comparing-teacher-job-offers",
    "teacher-stipends-longevity-extra-duty-pay",
  ],
  body: (d) => {
    const subStats =
      d.extra && d.extra.substituteDistricts > 0
        ? html`<dl class="stats">
<div><dt>Districts with published sub rates</dt><dd>${count(d.extra.substituteDistricts)}</dd></div>
<div><dt>Median lowest daily rate</dt><dd>${rateDollars(d.extra.substituteMedianLowCents)}/day</dd></div>
<div><dt>Median highest daily rate</dt><dd>${rateDollars(d.extra.substituteMedianHighCents)}/day</dd></div>
</dl>
<p>Across the ${count(d.extra.substituteDistricts)} school districts with published substitute pay
schedules on ${SITE_NAME}, the median lowest daily rate (typically non-certified or entry-tier
day-to-day coverage) is <strong>${rateDollars(d.extra.substituteMedianLowCents)} per day</strong>,
while the median highest published rate (typically certified, retired-teacher or long-term
assignments) is <strong>${rateDollars(d.extra.substituteMedianHighCents)} per day</strong>. Explore
state-by-state tables on our <a href="/substitute-teacher-pay">substitute teacher pay page</a>.</p>`
        : html`<p>Explore published daily substitute rates by state and district on our
<a href="/substitute-teacher-pay">substitute teacher pay page</a>.</p>`;
    const baDaily = d.start !== null ? rateDollars(Math.round(d.start.p50 / 185)) : null;
    return html`<p class="lede">Substitute teachers keep schools running every day, yet substitute
pay is rarely printed on the main teacher salary grid. Instead, school boards adopt separate daily
rate tables—with distinct tiers for education level, teaching certification, consecutive days in
the same classroom and whether the district hires directly or contracts with a staffing agency.</p>

<h2 id="benchmarks">What published substitute schedules pay</h2>
${subStats}
<p>For context against regular full-time classroom pay, the median bachelor’s step 1 teacher salary
across the ${count(d.start?.count ?? 0)} districts on ${SITE_NAME} is
${about(d.start?.p50 ?? null)} per year${baDaily ? `—roughly ${baDaily} per day on a 185-day contract` : ""}.
Day-to-day substitute rates usually sit noticeably below a contracted first-year teacher’s per-diem
rate (and rarely include paid sick leave or health insurance), while long-term certified assignments
often narrow or close that gap.</p>

<h2 id="daily">Full-day, half-day and hourly structures</h2>
<ul>
<li><strong>Full-day and half-day rates:</strong> Most districts pay a flat full-day rate (typically
covering 6.5 to 7.5 hours) and a half-day rate (usually 50% of the full day for assignments up to
3.5 or 4 hours). A few states and districts publish hourly substitute rates instead.</li>
<li><strong>High-demand day bonuses:</strong> To fight Friday and Monday shortages, some districts
add $15 to $40 per day for Mondays, Fridays, the day before a holiday break, or hard-to-fill
special-education and Title I campuses.</li>
<li><strong>Loyalty / volume tiers:</strong> Many boards step up the daily rate once you work a
threshold number of days in the district (for example, day 1–20 at the base rate, day 21+ at $15 to
$30 more per day). Check whether that day count resets every August or carries over from prior
school years.</li>
</ul>

<h2 id="tiers">Pay tiers by qualification</h2>
<p>Most district tables separate substitutes into three or four tiers:</p>
<ol>
<li><strong>Emergency / associate / 60-credit permit</strong> (where state law allows non-degreed
substitutes).</li>
<li><strong>Bachelor’s degree</strong> (no teaching license, holding a state substitute permit).</li>
<li><strong>Licensed / certified teacher</strong> (active or expired teaching credential—often pays
$15 to $50 per day above the non-certified tier).</li>
<li><strong>Retired district teacher</strong> (frequently the highest day-to-day rate, rewarding
familiarity with district curriculum and buildings).</li>
</ol>

<h2 id="long-term">Long-term substitutes and building substitutes</h2>
<p>Two roles pay significantly more reliably than day-to-day subbing:</p>
<ul>
<li><strong>Long-term substitutes:</strong> Covering the same classroom during parental leave,
medical leave or an unfilled vacancy—where you write lesson plans, grade and attend parent
conferences. Most districts trigger a higher long-term daily rate after 10, 15 or 20 consecutive
days in the same assignment. Strong union districts place certified long-term substitutes directly
onto <strong>BA, step 1</strong> of the teacher salary schedule on a per-diem basis (sometimes
retroactively back to day 1 of the assignment).</li>
<li><strong>Building / permanent substitutes:</strong> Hired to report to the same school every
instructional day for the full school year. Building subs trade schedule flexibility for steady
daily income—and in many districts receive single health insurance and paid sick days.</li>
</ul>

<h2 id="agencies">Direct-hire districts vs. staffing agencies</h2>
<p>Many districts—particularly in the Midwest, Mid-Atlantic and South—outsource substitute hiring to
third-party agencies (such as ESS, Kelly Education, Swing or Edustaff). Before signing up, check
three differences:</p>
<ul>
<li><strong>Retirement credit:</strong> Direct-hire district substitutes in several states earn
credit toward (or contribute to) the state teacher pension system, whereas staffing-agency employees
typically pay into Social Security instead.</li>
<li><strong>Pay parity:</strong> Agency pay rates sometimes differ from older board resolutions
posted on a district’s website, and bonuses or long-term step-ups may follow agency rules.</li>
<li><strong>Multi-district access:</strong> Working through one regional agency—or signing up
directly with three or four neighboring districts—lets you stay booked five days a week and choose
the highest-paying district on any given morning.</li>
</ul>

<h2 id="compare">Checklist before applying to sub</h2>
<ul>
<li>Check the rate for <em>your</em> exact credential tier (degree vs. certified vs. retired).</li>
<li>Ask how many consecutive days trigger the long-term rate—and whether a snow day or sick day
resets the streak.</li>
<li>Compare nearby districts on <a href="/substitute-teacher-pay">substitute teacher pay</a>: it is
common for neighboring districts ten minutes apart to pay $40 to $80 per day differently for the
exact same work.</li>
</ul>
${methodologyNote("Substitute pay medians reflect districts with published substitute daily-rate schedules on this site; the teacher per-diem benchmark divides the live site median BA step 1 annual salary by an illustrative 185-day contract.")}`;
  },
};

const crossOccupation: Guide = {
  slug: "teacher-vs-nurse-and-federal-pay",
  category: "career",
  title: "Teacher pay vs. nurse pay and federal GS pay: how public pay scales compare",
  description:
    "How public school teacher salary schedules compare with hospital and VA registered nurse pay scales and federal OPM General Schedule (GS) pay tables—including hours, overtime, locality pay and career growth.",
  summary:
    "Comparing teachers, union hospital & VA nurses, and federal GS workers using live schedules on this site.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-contract-days-and-hours",
    "teacher-starting-salary",
    "six-figure-teacher-salary",
    "comparing-teacher-job-offers",
  ],
  body: (d) => {
    const ex = d.extra;
    const rows: ReturnType<typeof html>[] = [];
    if (d.start && d.max) {
      rows.push(html`<tr>
<th scope="row"><a href="/rankings">Public school teachers</a></th>
<td>${count(d.districts)} districts</td>
<td>Annual (typically 180–195 days)</td>
<td>${about(d.start.p50)} (median BA, step 1)</td>
<td>${about(d.max.p50)} (median top of scale)</td>
</tr>`);
    }
    if (ex && ex.gsYear !== null && ex.gsBaseLowCents !== null && ex.gsBaseHighCents !== null) {
      rows.push(html`<tr>
<th scope="row"><a href="/federal-pay">Federal General Schedule (GS, ${ex.gsYear} base)</a></th>
<td>${count(ex.gsLocalityCount)} locality areas</td>
<td>Annual (2,087-hour federal year)</td>
<td>${dollars(ex.gsBaseLowCents)} (GS-1, step 1 base)</td>
<td>${dollars(ex.gsBaseHighCents)} (GS-15, step 10 base)</td>
</tr>`);
    }
    if (ex && ex.vaYear !== null && ex.vaStations > 0) {
      rows.push(html`<tr>
<th scope="row"><a href="/va-nurse-pay">VA registered nurses (${ex.vaYear})</a></th>
<td>${count(ex.vaStations)} VA facilities</td>
<td>Annual (Title 38 locality schedule)</td>
<td>${dollars(ex.vaMinCents)} (lowest listed)</td>
<td>${dollars(ex.vaMaxCents)} (highest listed)</td>
</tr>`);
    }
    if (ex && ex.hospitalNurseCount > 0) {
      rows.push(html`<tr>
<th scope="row"><a href="/nurse-pay">Union hospital nurses (RN)</a></th>
<td>${count(ex.hospitalNurseCount)} employers</td>
<td>Hourly base wage (before differentials)</td>
<td>${rateDollars(ex.hospitalNurseMedianMinCents)}/hr (median low)</td>
<td>${rateDollars(ex.hospitalNurseMedianMaxCents)}/hr (median high)</td>
</tr>`);
    }
    const compareTable =
      rows.length > 0
        ? scroll(
            "Public-sector pay scales published on Pay Schedules",
            html`<table class="schedule">
<caption>Live snapshot of the public-sector pay systems published on ${SITE_NAME}. Units differ by occupation—read the schedule basis before comparing raw dollars.</caption>
<thead><tr><th scope="col">Pay system</th><th scope="col">Coverage on site</th><th scope="col">Schedule basis</th><th scope="col">Entry / low benchmark</th><th scope="col">Top / high benchmark</th></tr></thead>
<tbody>
${rows}</tbody>
</table>`,
          )
        : "";
    return html`<p class="lede">Teachers, nurses and federal civil servants all work on transparent
step-based public pay scales—which makes it tempting to compare their headline numbers directly. Yet
the three systems differ sharply in work hours per year, overtime eligibility, shift differentials,
how location affects pay and how fast steps climb. Here is how they actually line up using the
published schedules on ${SITE_NAME}.</p>

<h2 id="snapshot">Live snapshot across public pay systems on this site</h2>
${compareTable}
<p>Never divide or multiply across pay systems without adjusting for schedule structure. A union
hospital nurse earning $48/hour for 36 hours a week (three 12-hour shifts = 1,872 hours/year) is
not working the same calendar as a federal GS employee working 2,087 hours/year or a public school
teacher contracted for 185 school days.</p>

<h2 id="how-grids-differ">1. How the grids themselves work</h2>
<ul>
<li><strong>Public school teachers (Steps × Education lanes):</strong> Pay rises vertically with
years of experience and horizontally with graduate credits (BA → MA → MA+30/60). Most teachers stay
in the same job title for an entire career; raising your pay depends heavily on finishing graduate
work and remaining in a district with a strong top of scale.</li>
<li><strong>Federal General Schedule (Grades × Steps):</strong> The OPM General Schedule runs from
GS-1 to GS-15, with 10 steps in every grade. Unlike teachers—who move one step every year—federal
step intervals stretch out over time: 1 year for steps 1–4, 2 years for steps 4–7, and 3 years for
steps 7–10 (taking 18 years to cross all 10 steps within one grade). Big federal pay jumps come
from <strong>grade promotions</strong> (for example, GS-7 → GS-9 → GS-11 → GS-12) rather than
graduate credits alone.</li>
<li><strong>Hospital &amp; VA registered nurses (Experience steps + clinical levels):</strong> Union
hospital contracts typically publish an <em>hourly</em> step scale spanning 20 to 30+ years of RN
experience, with small separate hourly premiums for a BSN, MSN or specialty certification. VA nurses
are paid under Title 38 annual locality tables organized by Nurse I through Nurse V grades and steps.</li>
</ul>

<h2 id="location">2. How geography drives pay</h2>
<p><strong>Federal GS pay</strong> adjusts explicitly for local labor markets through OPM’s
<strong>locality pay areas</strong>: every employee starts on the national base table and receives a
published locality percentage (from “Rest of U.S.” at the low end up to San Jose–San Francisco, New
York, Seattle and Washington, D.C. at the high end). Explore all areas on our
<a href="/federal-pay">federal pay tables</a>.</p>
<p><strong>VA nurse pay</strong> goes even further—each VA medical center sets its own local market
schedule (<a href="/va-nurse-pay">VA nurse pay by facility</a>).</p>
<p><strong>Public school teachers</strong> have no national locality adjustment. Instead, local
property taxes, state funding formulas and union bargaining create far wider swings—two districts
20 miles apart in the same metro area can differ by $15,000+ at step 10, while federal GS employees
in those same two towns earn the exact same locality percentage.</p>

<h2 id="overtime-and-differentials">3. Overtime, shift differentials and tax rules</h2>
<p>This is where raw base tables understate nursing pay relative to teaching and higher-grade GS
roles:</p>
<ul>
<li><strong>Overtime eligibility (FLSA):</strong> Salaried classroom teachers are generally exempt
from federal Fair Labor Standards Act overtime—working 50 hours a week during grading season pays
zero overtime. Hourly hospital RNs (and non-exempt federal GS employees) earn time-and-a-half for
overtime hours—and for tax years 2025 through 2028, FLSA-required overtime premiums may qualify for
the federal overtime tax deduction (estimate yours with our
<a href="/no-tax-on-overtime-calculator">no tax on overtime calculator</a>).</li>
<li><strong>Shift, weekend and charge differentials:</strong> Hospital union contracts layer hourly
differentials on top of the base wage—often $4 to $10+/hour extra for night shifts, weekend
shifts, charge-nurse duties or on-call standby. Those differentials routinely add $8,000 to
$20,000 a year to an RN’s W-2.</li>
<li><strong>Teacher supplemental pay:</strong> Teachers earn extra pay through coaching, club
stipends, overload classes and summer school (<a href="/coaching-stipends">coaching stipends</a>),
typically paid at flat or percentage contract rates rather than hourly overtime.</li>
</ul>

<h2 id="hours-and-flexibility">4. Work calendar, burnout and career switching</h2>
<p>Educators considering a career pivot—or nurses and federal employees comparing public-service
benefits—should weigh total work days and retirement together:</p>
<ul>
<li><strong>Calendar:</strong> Teachers work ~180–195 contract days with concentrated school breaks
(though evenings and prep work often extend beyond contract hours). Federal GS roles run 260 paid
workdays/year minus 11 federal holidays and 13 to 26 annual leave days. Hospital RNs often work
three 12-hour shifts per week with nights, weekends and holidays in rotation.</li>
<li><strong>Retirement:</strong> Federal FERS employees receive Social Security, a defined-benefit
pension and a 5% Thrift Savings Plan (TSP) match that is 100% portable nationwide. Teacher
pensions are often more generous if you stay 25–30 years in one state, but far less portable if you
move states. Union hospital nurses often pair a 403(b)/401(k) match with either a multi-employer
union pension or portable savings.</li>
</ul>
${methodologyNote("Every number in the comparison table is read directly from the teacher schedules, OPM General Schedule tables, VA nurse schedules and union hospital nurse contracts published on this site. Base rates exclude shift differentials, overtime, stipends and benefits.")}`;
  },
};

export const CAREER_GUIDES: Guide[] = [offers, movingStates, stipends, substitute, crossOccupation];
