/**
 * Nhóm 5 bài hướng dẫn lương giáo viên chuyên sâu các bang miền Đông (D-192):
 * Florida, Pennsylvania, New Jersey, Massachusetts và Virginia.
 * Mọi con số bang/học khu đều lấy trực tiếp từ D1 qua `buildStateGuide`; phần phân tích thể chế
 * chỉ trình bày cơ chế luật lương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const florida = buildStateGuide({
  code: "FL",
  slug: "florida-teacher-salary-guide",
  stateSlug: "florida",
  name: "Florida",
  title: "Florida teacher salary guide: county districts, performance pay and FRS benefits",
  description:
    "How Florida teacher pay works across 67 county-wide school districts: performance vs. grandfathered schedules, state starting-pay funding, no state income tax and FRS retirement.",
  summary:
    "County-wide school districts, Florida’s performance salary rules, FRS retirement and live county medians.",
  related: [
    "texas-teacher-salary-guide",
    "georgia-teacher-salary-guide",
    "teacher-starting-salary",
    "moving-states-as-a-teacher-pay-guide",
  ],
  lede: "Florida organizes public education into 67 county-wide school districts—one district per county—producing some of the largest single-employer school systems in the country. Reading a Florida schedule requires knowing the difference between grandfathered and performance pay plans, how state starting-pay allocations compress early steps, and how zero state income tax interacts with local living costs.",
  structureHeading: "How Florida teacher salary schedules are structured",
  structureBody: html`<p>Under Florida law (including Florida Statutes § 1012.22), districts operate
two distinct pay tracks that often appear side by side in the same bargaining agreement:</p>
<ul>
<li><strong>Performance Salary Schedule (required for most hires since 2014):</strong> Rather than
automatic step-and-lane raises based purely on years of service, annual salary adjustments are tied
to evaluation ratings (“Highly Effective” or “Effective”) and bargaining between the county school
board and local teachers’ union.</li>
<li><strong>Grandfathered Salary Schedule:</strong> Available to veteran Florida teachers hired
before the performance-pay transition who chose to remain on a traditional experience schedule.</li>
<li><strong>Compressed early experience bands:</strong> Because Florida’s Teacher Salary Increase
Allocation targeted starting teacher pay in recent budget cycles, many county schedules show flat
or nearly flat pay across the first several years of experience—meaning a 1st-year and 7th-year
teacher can sit very close together on the grid before pay widens for senior veterans.</li>
<li><strong>Degree supplements instead of wide credit lanes:</strong> Most Florida county districts
pay fixed annual supplements for an earned master’s, specialist (EdS) or doctoral degree (in the
subject area taught, under state rules for newer hires) rather than intermediate BA+15 or MA+30
credit columns.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Florida counties",
  regionalBody: html`<p>Because every Florida county is its own school district, regional pay
differences track county tax bases, housing costs and voter-approved local millage referendums:</p>
<ul>
<li><strong>South Florida and coastal metros (Miami-Dade, Broward, Palm Beach, Monroe):</strong>
Higher local cost of living and county voter referendums often add recurring referendum supplements
on top of the base salary schedule—always check whether a referendum supplement is printed inside the
base table or listed separately as a contingent add-on.</li>
<li><strong>Central and West Coast metros (Orange, Hillsborough, Pinellas, Duval, Lee):</strong>
Large fast-growing county systems that compete actively for new graduates and out-of-state transfers
using signing bonuses, critical-shortage supplements and Title I school incentives.</li>
<li><strong>Rural Panhandle and interior counties:</strong> Smaller county tax bases generally keep
top-of-scale pay lower, though housing costs are substantially below coastal South Florida.</li>
</ul>`,
  benefitsHeading: "Taxes, FRS retirement and health benefits",
  benefitsBody: html`<p>Florida levies <strong>no state personal income tax</strong>, which boosts
take-home pay compared with high-tax states at the same gross salary. Florida public school teachers
participate in both <strong>Social Security</strong> and the <strong>Florida Retirement System
(FRS)</strong>, where new hires choose between the FRS Pension Plan (traditional defined benefit)
and the FRS Investment Plan (portable defined-contribution account). Health insurance premiums vary
dramatically by county—some county districts cover 100% of employee-only coverage while family tiers
carry steep monthly employee deductions, and homeowner/auto insurance costs in coastal counties
should be priced into any relocation budget.</p>`,
  tips: html`<ul>
<li><strong>Check whether referendum supplements are included:</strong> Several Florida counties fund
significant annual teacher pay supplements through four-year voter-approved property-tax referendums
that appear outside the base schedule.</li>
<li><strong>Verify degree-in-field rules:</strong> For newer hires on performance schedules, Florida
law generally restricts advanced-degree supplements to degrees held in the teacher’s certified area
of instruction.</li>
<li><strong>Compare 10-year progression, not just Step 1:</strong> Because state funding lifted
starting pay faster than mid-career steps, check how much pay actually grows between Year 1 and Year
12 in each county you are considering.</li>
</ul>`,
});

const pennsylvania = buildStateGuide({
  code: "PA",
  slug: "pennsylvania-teacher-salary-guide",
  stateSlug: "pennsylvania",
  name: "Pennsylvania",
  title: "Pennsylvania teacher salary guide: 500 districts, credit lanes and PSERS",
  description:
    "How Pennsylvania teacher pay works across 500 locally bargained school districts: wide MA+30/MA+60 credit columns, balloon top steps, suburban vs. rural pay gaps and PSERS retirement.",
  summary:
    "500 locally bargained districts, deep MA+60 credit lanes, top-step jumps and PSERS rules.",
  related: [
    "new-jersey-teacher-salary-guide",
    "ohio-teacher-salary-guide",
    "new-york-teacher-salary-guide",
    "how-to-move-across-salary-lanes",
  ],
  lede: "Pennsylvania divides public education into 500 independent school districts, each negotiating its own collective bargaining agreement under Act 195 and Act 88. For teachers, Pennsylvania is defined by deep graduate-credit lanes—frequently stretching through MA+30, MA+45 and MA+60—and sharp differences between suburban metropolitan corridors and rural counties.",
  structureHeading: "How Pennsylvania salary schedules work",
  structureBody: html`<p>Pennsylvania does not run a single statewide salary table beyond an outdated
statutory floor; virtually all pay rules live inside each district’s local union contract:</p>
<ul>
<li><strong>Deep post-master’s credit columns:</strong> Many suburban Pennsylvania schedules reward
ongoing graduate coursework all the way to MA+30, MA+45, MA+60 or MA+75, allowing classroom teachers
to unlock major permanent raises without earning a doctorate or leaving the classroom.</li>
<li><strong>“Balloon” or uneven top steps:</strong> A signature feature of many Pennsylvania grids
is uneven step spacing: early steps may grow modestly while the final two or three steps jump steeply
to reward long-term district retention. Always check the full column from Step 1 to the top step.</li>
<li><strong>Step-vs.-year numbering quirks:</strong> Following past recession-era step freezes, some
Pennsylvania districts decoupled step numbers from exact years of teaching service, so Step 8 in one
contract may represent ten years of service. Check the contract’s step-placement chart carefully.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Pennsylvania",
  regionalBody: html`<p>Pennsylvania’s 500 districts are heavily funded by local property and earned
income taxes, creating pronounced regional tiers:</p>
<ul>
<li><strong>Suburban Philadelphia (Montgomery, Chester, Bucks, Delaware counties):</strong>
Historically home to the state’s highest top-of-scale teacher salaries and richest MA+60 lanes,
competing directly with neighboring New Jersey and Delaware districts.</li>
<li><strong>Suburban Pittsburgh (Allegheny and surrounding counties) and Lehigh Valley:</strong>
Competitive unionized schedules with strong mid-to-late career pay relative to regional housing costs.</li>
<li><strong>Urban districts and rural central/northern counties:</strong> Starting salaries can look
competitive in urban centers, while smaller rural districts with thinner property-tax bases generally
have lower ceilings and fewer post-master’s columns.</li>
</ul>`,
  benefitsHeading: "PSERS retirement, Social Security and Act 48 credits",
  benefitsBody: html`<p>Pennsylvania public school teachers participate in <strong>Social
Security</strong> as well as the <strong>Public School Employees’ Retirement System (PSERS)</strong>.
Teachers hired since July 2019 are enrolled in one of PSERS’s newer hybrid or defined-contribution
classes (Class T-G, T-H or DC), which combine lower traditional pension multipliers with an
investment account—so understanding your PSERS class and employee contribution rate matters when
comparing total compensation. Also note Pennsylvania’s <strong>Act 48</strong> continuing-education
requirement and confirm whether graduate credits count for both Act 48 and local lane movement before
enrolling.</p>`,
  tips: html`<ul>
<li><strong>Look at the full curve, not just Step 1:</strong> Pennsylvania districts with modest
starting pay sometimes jump dramatically after Step 10—compare 10-year cumulative earnings side by
side on <a href="/compare">Compare</a>.</li>
<li><strong>Check tuition reimbursement caps:</strong> Many Pennsylvania contracts include generous
annual graduate-tuition reimbursement that can cover much of the cost of reaching MA+30 or MA+60.</li>
<li><strong>Confirm outside-experience credit limits:</strong> Districts differ widely on whether
transferred teachers receive full step credit or are capped on entry.</li>
</ul>`,
});

const newJersey = buildStateGuide({
  code: "NJ",
  slug: "new-jersey-teacher-salary-guide",
  stateSlug: "new-jersey",
  name: "New Jersey",
  title: "New Jersey teacher salary guide: PERC contracts, salary guides and Chapter 44",
  description:
    "How New Jersey teacher pay works across nearly 600 municipal and regional districts: NJ PERC public contracts, step-guide jumps, TPAF retirement and employee health contribution rules.",
  summary:
    "Nearly 600 municipal/regional districts, public PERC salary guides, TPAF pension and health-tier rules.",
  related: [
    "new-york-teacher-salary-guide",
    "pennsylvania-teacher-salary-guide",
    "six-figure-teacher-salary",
    "comparing-teacher-job-offers",
  ],
  lede: "New Jersey operates nearly 600 independent public school districts—including municipal K–8 districts, regional high school districts and county vocational systems—and archives public collective bargaining agreements through the New Jersey Public Employment Relations Commission (PERC). While New Jersey ranks near the top nationally in late-career teacher pay, net take-home pay depends heavily on step structure and statutory health-benefit contributions.",
  structureHeading: "How New Jersey teacher “salary guides” work",
  structureBody: html`<p>In New Jersey, salary schedules are universally called <strong>salary
guides</strong> and are negotiated locally between each board of education and its local education
association:</p>
<ul>
<li><strong>Compact early steps with steep senior jumps:</strong> Many New Jersey guides keep steps
1 through 10 relatively close together before accelerating rapidly in the final five steps—meaning
career earnings depend heavily on staying to reach the upper third of the guide.</li>
<li><strong>Renumbered guides across contracts:</strong> When unions and boards settle a new
three- or four-year contract, they frequently drop the bottom step or compress steps and include a
<em>scattergram</em> or <em>step-conversion chart</em> showing how Step 5 in Year 1 maps to Year 2.
Never assume Step 6 means six years of experience without checking the guide’s conversion table.</li>
<li><strong>Rich graduate columns:</strong> Most guides include BA, BA+15/30, MA, MA+15, MA+30 and
often MA+45/60 or Doctorate, with clear annual dollar increments for moving across columns.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across New Jersey",
  regionalBody: html`<p>New Jersey’s dense network of small districts means two towns ten minutes
apart can have noticeably different salary guides:</p>
<ul>
<li><strong>Northern and Central suburban districts (Bergen, Morris, Somerset, Essex, Middlesex,
Mercer):</strong> Many high-wealth suburban K–8 and regional high school districts reach six figures
in base pay at senior steps, competing with New York metro living costs.</li>
<li><strong>Urban Abbott/SDA districts:</strong> Large urban districts often offer competitive early
starting salaries to attract teachers, though top-of-scale pay and working conditions vary by city.</li>
<li><strong>Southern New Jersey and Shore counties:</strong> Generally lower housing costs and
slightly more modest top steps than northern suburbs, though still well above national medians.</li>
</ul>`,
  benefitsHeading: "TPAF pension, Social Security and Chapter 78 / Chapter 44 health costs",
  benefitsBody: html`<p>New Jersey public school teachers participate in <strong>Social Security</strong>
and the <strong>Teachers’ Pension and Annuity Fund (TPAF)</strong> (with multi-tier retirement ages
and formulas depending on enrollment date—Tier 5 applies to recent hires). Just as important for your
monthly paycheck is New Jersey’s health-benefit contribution law: under <strong>Chapter 44</strong>
(which replaced Chapter 78 tiers for many educators enrolled in the New Jersey Educators Health Plan),
employee health contributions are calculated as a percentage of salary rather than a percentage of
the insurance premium. Because family coverage contributions can still amount to thousands of dollars
per year, always request the district’s exact health-plan contribution worksheet before comparing
offers.</p>`,
  tips: html`<ul>
<li><strong>Ask for the step-placement conversion chart:</strong> A district’s Step 4 on paper may
place a teacher with six years of experience—always get exact guide step and column placement in
writing.</li>
<li><strong>Compare regional high school vs. municipal K–8 guides:</strong> Within the same county,
regional high school districts and K–8 elementary districts often have distinct contracts and
different top-of-guide ceilings.</li>
<li><strong>Model Chapter 44 health deductions alongside salary:</strong> Check employee-only vs.
family plan payroll deductions before switching districts.</li>
</ul>`,
});

const massachusetts = buildStateGuide({
  code: "MA",
  slug: "massachusetts-teacher-salary-guide",
  stateSlug: "massachusetts",
  name: "Massachusetts",
  title: "Massachusetts teacher salary guide: municipal bargaining, CAGS lanes and MTRS",
  description:
    "How Massachusetts teacher pay works across municipal and regional districts: compact step ladders, MA+30/MA+60/CAGS columns, Proposition 2½ budgets and MTRS pension rules.",
  summary:
    "Municipal/regional bargaining, shorter step ladders to top pay, MA+60/CAGS lanes and MTRS (non-Social Security).",
  related: [
    "new-york-teacher-salary-guide",
    "new-jersey-teacher-salary-guide",
    "six-figure-teacher-salary",
    "teacher-pay-with-masters-degree",
  ],
  lede: "Massachusetts consistently stands near the top of national teacher pay rankings—not only because of high maximum salaries in Greater Boston, but because many Massachusetts districts reach top step in 10 to 13 steps rather than 20 to 25. Understanding Massachusetts pay means understanding graduate-lane acceleration, municipal Proposition 2½ budgets and the Massachusetts Teachers’ Retirement System (MTRS).",
  structureHeading: "How Massachusetts salary schedules are structured",
  structureBody: html`<p>Every municipal school department and regional school district in Massachusetts
bargains its own contract locally, typically yielding grids with three distinctive traits:</p>
<ul>
<li><strong>Faster climb to top step:</strong> Unlike states where teachers wait 25 or 30 years to
reach maximum base pay, many Massachusetts schedules top out at Step 10 to Step 14—allowing teachers
to earn peak-tier salaries far earlier in their careers, followed by longevity stipends at 15, 20 or
25 years of service.</li>
<li><strong>Heavy emphasis on master’s degrees and CAGS:</strong> Massachusetts professional licensure
effectively requires a master’s degree (or approved equivalent) for career teachers, so BA columns
are mainly entry ramps while long-term pay lives in MA, MA+15, MA+30, MA+45, MA+60 and CAGS
(Certificate of Advanced Graduate Study) or Doctorate columns.</li>
<li><strong>Longevity outside the main grid:</strong> Once you reach the top step of your column,
many Massachusetts contracts add separate annual longevity payments that do not appear inside the
step-by-lane grid cells.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Massachusetts",
  regionalBody: html`<p>School funding in Massachusetts combines state Chapter 70 aid with local
municipal property taxes capped by <strong>Proposition 2½</strong> (which limits annual municipal levy
growth unless voters approve an override):</p>
<ul>
<li><strong>Greater Boston and MetroWest suburbs:</strong> High property-tax capacity and intense
inter-town competition drive some of the highest MA+30 and MA+60 base salaries in the United States,
alongside very high housing costs.</li>
<li><strong>Gateway cities and mid-size metros (Worcester, Springfield, Lowell, Fall River):</strong>
Strong unionized scales with competitive ratios of teacher pay to local housing costs compared with
inner-ring Boston suburbs.</li>
<li><strong>Western Massachusetts and Cape/Islands regional districts:</strong> Regional districts
pool multiple small towns; pay scales vary closely with local overrides and seasonal housing
markets.</li>
</ul>`,
  benefitsHeading: "MTRS retirement and Social Security rules",
  benefitsBody: html`<p>Massachusetts public school teachers enrolled in the <strong>Massachusetts
Teachers’ Retirement System (MTRS)</strong> do <strong>not</strong> pay into Social Security on their
teaching wages. Instead, teachers contribute a substantial fixed percentage of salary into MTRS
(including the mandatory RetirementPlus enhancement for modern hires), which provides a defined-benefit
pension based on age, years of creditable service and final average salary. If you move into or out
of Massachusetts from a Social Security state, verify how prior quarters and pension vesting rules
affect your retirement plan—see our <a href="/guides/moving-states-as-a-teacher-pay-guide">moving
states guide</a>.</p>`,
  tips: html`<ul>
<li><strong>Map your path to MA+30 and MA+60 early:</strong> Because Massachusetts grids often reach
top step quickly, crossing into MA+30 or MA+60 early compounds across every remaining decade of your
career and lifts your MTRS final average salary.</li>
<li><strong>Verify municipal health-insurance split:</strong> Towns set employee health-plan cost
shares locally (commonly ranging from 20% to 30%+ of total premium), which can create a multi-thousand-dollar
difference between adjacent towns.</li>
<li><strong>Check separate longevity schedules:</strong> Always read the contract’s longevity
article alongside the published grid to price 15- and 20-year career earnings accurately.</li>
</ul>`,
});

const virginia = buildStateGuide({
  code: "VA",
  slug: "virginia-teacher-salary-guide",
  stateSlug: "virginia",
  name: "Virginia",
  title: "Virginia teacher salary guide: county divisions, NoVA pay gap and VRS",
  description:
    "How Virginia teacher pay works across county and independent-city school divisions: Northern Virginia vs. statewide pay spread, emerging local collective bargaining and VRS retirement.",
  summary:
    "County/city school divisions, Northern Virginia’s cost-of-living gap, local bargaining and VRS Hybrid retirement.",
  related: [
    "north-carolina-teacher-salary-guide",
    "teacher-salary-by-state",
    "teacher-vs-nurse-and-federal-pay",
    "comparing-teacher-job-offers",
  ],
  lede: "Virginia’s roughly 131 public school divisions follow county and independent-city lines, creating one of the sharpest within-state pay spreads in the country between Northern Virginia’s Washington, D.C. metro corridor and rural southwest or southside divisions. Recent state legislation allowing optional local collective bargaining has also begun reshaping pay scales in larger divisions.",
  structureHeading: "How Virginia teacher salary schedules work",
  structureBody: html`<p>Virginia does not impose a uniform statewide teacher salary grid; each local
school board adopts its own scale funded by a blend of state Standards of Quality (SOQ) formulas and
local county or city appropriations:</p>
<ul>
<li><strong>Long 25- to 30-step ladders:</strong> Many Virginia divisions publish long annual step
scales running 25 to 30+ steps, though some divisions group early or senior years into banded rows or
hold step movement during tight local budget years.</li>
<li><strong>Degree lanes vs. flat advanced-degree supplements:</strong> Large suburban divisions in
Northern Virginia and Central Virginia typically maintain multi-column grids (BA, BA+15, MA, MA+30,
Doctorate), whereas smaller rural divisions often print a single bachelor’s step column plus fixed
dollar stipends for a master’s or doctoral degree.</li>
<li><strong>Optional local collective bargaining:</strong> Since 2021, Virginia law allows local
school boards to adopt collective bargaining resolutions. Several large Northern and Central Virginia
divisions now negotiate formal multi-year agreements, while most divisions still adopt scales by
annual school board budget vote.</li>
</ul>`,
  regionalHeading: "Regional pay tiers across Virginia",
  regionalBody: html`<p>Geography dominates teacher earnings in Virginia:</p>
<ul>
<li><strong>Northern Virginia (Fairfax, Loudoun, Arlington, Alexandria, Prince William):</strong>
Substantially higher starting and top-of-scale pay designed to compete with Washington, D.C. metro
living costs, federal GS salaries and neighboring Maryland districts.</li>
<li><strong>Central Virginia and Hampton Roads (Richmond metro, Virginia Beach, Chesapeake,
Charlottesville):</strong> Mid-tier scales paired with noticeably lower housing costs than Northern
Virginia.</li>
<li><strong>Shenandoah Valley, Southside and Southwest Virginia:</strong> Lower local tax capacity
keeps grids lower, though state-funded percentage raise packages apply statewide when matched by
localities.</li>
</ul>`,
  benefitsHeading: "VRS retirement, Social Security and local benefits",
  benefitsBody: html`<p>Virginia public school teachers participate in <strong>Social Security</strong>
and the <strong>Virginia Retirement System (VRS)</strong>. Teachers hired since 2014 belong to the
<strong>VRS Hybrid Retirement Plan</strong>, which pairs a smaller defined-benefit pension component
with a mandatory and optional defined-contribution component (including employer matching when you
make voluntary contributions—leaving voluntary contributions on the table means forfeiting free
employer match). Health insurance plans and employee premiums are set individually by each school
division.</p>`,
  tips: html`<ul>
<li><strong>Maximize the VRS Hybrid voluntary match:</strong> If you are in the VRS Hybrid plan,
check your division’s payroll guide to ensure you capture the full employer matching contribution on
voluntary retirement deferrals.</li>
<li><strong>Compare contract days (often 190–200 days):</strong> Many Virginia teacher contracts
run 192 to 200 contract days—longer than the 180–185 days common in some other states—so check the
daily rate when comparing across state lines.</li>
<li><strong>Ask about step-freeze history:</strong> Because non-bargaining divisions adopt budgets
annually, review “Pay over the years” on each division’s page to confirm whether steps and scales
rose consistently.</li>
</ul>`,
});

export const EAST_STATE_GUIDES: Guide[] = [
  florida,
  pennsylvania,
  newJersey,
  massachusetts,
  virginia,
];
