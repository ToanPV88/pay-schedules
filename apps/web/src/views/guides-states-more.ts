/**
 * Nhóm 5 bài hướng dẫn lương giáo viên chuyên sâu các bang tiếp theo (D-192):
 * Illinois, North Carolina, Georgia, Michigan và Colorado.
 * Mọi con số bang/học khu đều lấy trực tiếp từ D1 qua `buildStateGuide`; phần phân tích thể chế
 * chỉ trình bày cơ chế luật lương, phụ cấp địa phương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const illinois = buildStateGuide({
  code: "IL",
  slug: "illinois-teacher-salary-guide",
  stateSlug: "illinois",
  name: "Illinois",
  title:
    "Illinois teacher salary guide: suburban districts, TRS pickup and unit vs. high school scales",
  description:
    "How Illinois teacher pay works across 800+ school districts: elementary vs. high school vs. unit districts, TRS pension board-pickup footnotes, Chicago CTPF and suburban vs. downstate pay.",
  summary:
    "800+ local districts, high school vs. unit scales, TRS board-pickup footnotes and non-Social Security rules.",
  related: [
    "ohio-teacher-salary-guide",
    "michigan-teacher-salary-guide",
    "six-figure-teacher-salary",
    "how-to-read-a-teacher-salary-schedule",
  ],
  lede: "Illinois has more than 800 local public school districts—including separate elementary, high school and K–12 unit districts—making side-by-side comparison especially rewarding. One unique detail catches almost every teacher who compares Illinois schedules: whether a district prints salaries with or without employer-paid Teachers’ Retirement System (TRS) pension pickup.",
  structureHeading: "How Illinois teacher salary schedules work",
  structureBody: html`<p>Every Illinois public school district negotiates its own collective
bargaining agreement locally, subject to Illinois’s statutory minimum teacher salary floor:</p>
<ul>
<li><strong>TRS “board pickup” footnotes (critical to read carefully):</strong> Outside Chicago,
teachers contribute to the Illinois Teachers’ Retirement System (TRS). Some districts pay part or all
of the teacher’s required TRS contribution on the employee’s behalf (“TRS sheltered” or “board-paid
TRS”) and print <em>two</em> grids—one showing cash base salary and one showing “total creditable
earnings” including TRS pickup—while neighboring districts print only one. Always check the table
footnote before comparing two suburban schedules dollar for dollar.</li>
<li><strong>High school districts vs. elementary and unit districts:</strong> In suburban Cook,
DuPage and Lake counties, standalone high school districts (grades 9–12) operate separate tax bases
and contracts from feeder K–8 elementary districts, and high school district top steps are often
noticeably higher.</li>
<li><strong>Wide MA+30 / MA+45 / MA+60 credit lanes:</strong> Suburban Illinois schedules reward
graduate credits generously, often combining multi-column grids with contract limits on annual lane
advancement and end-of-career pension-spiking caps tied to Illinois’s 6% TRS creditable-earnings
threshold.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Illinois",
  regionalBody: html`<p>Illinois shows one of the widest metro-to-rural pay divides in the Midwest:</p>
<ul>
<li><strong>Chicagoland suburbs (Cook, DuPage, Lake, Kane, Will, McHenry counties):</strong>
Property-tax-rich suburban high school and unit districts routinely rank among the highest-paying
school employers in the Midwest, with many reaching six figures in base pay at senior MA+30/MA+60
steps.</li>
<li><strong>City of Chicago (Chicago Public Schools):</strong> Operates its own contract and its
own separate retirement system (the Chicago Teachers’ Pension Fund, CTPF).</li>
<li><strong>Downstate Illinois (central and southern counties):</strong> Lower property-tax wealth
produces more modest top-of-scale pay, paired with significantly lower housing costs than the Chicago
suburbs.</li>
</ul>`,
  benefitsHeading: "TRS / CTPF pensions and non-Social Security status",
  benefitsBody: html`<p>Illinois public school teachers enrolled in <strong>TRS</strong> (outside
Chicago) or <strong>CTPF</strong> (in Chicago) do <strong>not</strong> pay into Social Security on
their teaching earnings. Teachers hired on or after January 1, 2011 fall under Illinois’s
<strong>Tier 2</strong> pension rules—which set a higher normal retirement age, cap pensionable salary
and use a longer final-average-salary window than Tier 1. Because Tier 2 benefits differ meaningfully
from Tier 1, many newer Illinois teachers supplement TRS with a 403(b) or 457(b) account.</p>`,
  tips: html`<ul>
<li><strong>Verify whether TRS pickup is inside the printed numbers:</strong> Adding or removing 9%
board-paid TRS changes apparent pay by thousands of dollars on paper—confirm apples-to-apples cash
vs. creditable earnings before ranking two offers.</li>
<li><strong>Compare feeder K–8 and standalone 9–12 districts:</strong> Teachers with secondary
endorsements in suburban Chicago often see large pay differences between nearby elementary and high
school districts.</li>
<li><strong>Watch lane-move caps and pre-approval rules:</strong> Many Illinois contracts limit how
many graduate credits or lane jumps you can submit per school year.</li>
</ul>`,
});

const northCarolina = buildStateGuide({
  code: "NC",
  slug: "north-carolina-teacher-salary-guide",
  stateSlug: "north-carolina",
  name: "North Carolina",
  title: "North Carolina teacher salary guide: state base schedule, local supplements and TSERS",
  description:
    "How North Carolina teacher pay works across 115 county and city LEAs: the statewide legislated salary table, county-funded local supplements, master’s pay rules and TSERS retirement.",
  summary:
    "Statewide legislated base scale, county-funded local supplements, National Board pay and TSERS rules.",
  related: [
    "virginia-teacher-salary-guide",
    "georgia-teacher-salary-guide",
    "teacher-salary-by-state",
    "moving-states-as-a-teacher-pay-guide",
  ],
  lede: "North Carolina is one of the few large states that sets a uniform statewide teacher salary schedule through the state legislature—yet two teachers with the exact same years of experience can earn thousands of dollars apart depending on which county employs them. The difference is North Carolina’s system of county-funded local salary supplements.",
  structureHeading: "How North Carolina’s state base + local supplement model works",
  structureBody: html`<p>Every traditional public school district (Local Education Agency, or LEA) in
North Carolina builds teacher pay in layers:</p>
<ul>
<li><strong>Layer 1 — Statewide base salary schedule:</strong> Adopted by the North Carolina General
Assembly, setting monthly (10-month) base pay by years of experience (from 0 years through 25+ years).
In recent years the statewide scale has featured flat bands after mid-career milestones—for example,
holding pay steady between Year 15 and Year 24 before a final longevity jump at Year 25+.</li>
<li><strong>Layer 2 — Local county salary supplement:</strong> County commissioners fund an extra
percentage or flat dollar supplement on top of the state scale. Large urban and university counties
pay substantially higher local supplements than rural counties—and districts vary on whether they pay
the supplement monthly in regular paychecks or as one or two lump-sum checks per year.</li>
<li><strong>Master’s degree and National Board Certification (NBPTS) rules:</strong> North Carolina
significantly curtailed automatic state-funded master’s pay for new hires after 2014 (preserving it
primarily for grandfathered teachers and specific positions where a master’s degree is required for
licensure), whereas teachers who earn <strong>National Board Certification</strong> continue to
receive a major state salary boost (12% above the bachelor’s schedule).</li>
</ul>`,
  regionalHeading: "Regional pay patterns across North Carolina",
  regionalBody: html`<p>Because the state base schedule is identical statewide, local supplements
explain virtually the entire geographic gap:</p>
<ul>
<li><strong>Research Triangle and Charlotte metros (Wake, Mecklenburg, Chapel Hill–Carrboro, Durham,
Guilford):</strong> Larger local property-tax bases fund the state’s biggest local supplements, often
adding double-digit percentage boosts on top of the state grid.</li>
<li><strong>Mid-size metros and coastal/mountain hubs (Buncombe, New Hanover, Forsyth, Cabarrus):</strong>
Moderate local supplements paired with growing local economies.</li>
<li><strong>Rural eastern and western counties:</strong> Smaller local tax bases historically kept
supplements modest, though state low-wealth supplemental funding grants have helped lift rural
supplements in recent budget cycles.</li>
</ul>`,
  benefitsHeading: "TSERS retirement, Social Security and state health plan",
  benefitsBody: html`<p>North Carolina public school teachers participate in <strong>Social Security</strong>
and the <strong>Teachers’ and State Employees’ Retirement System (TSERS)</strong>, a traditional
defined-benefit pension plan. Note that local salary supplements paid as regular compensation count
toward TSERS retirement salary, making high-supplement counties doubly valuable over a career.
Teachers are covered under the statewide <strong>North Carolina State Health Plan</strong>, where
employee-only coverage has historically been low-cost while dependent and family premiums represent
a major budget item to price carefully.</p>`,
  tips: html`<ul>
<li><strong>Always check whether a published district table includes the local supplement:</strong>
Some LEAs publish a combined “State + Local” annual table while others publish only the local
supplement percentage chart to add onto the state monthly schedule.</li>
<li><strong>Consider National Board Certification (NBPTS):</strong> In North Carolina, earning
National Board Certification typically delivers a far larger guaranteed pay increase than earning an
unrequired master’s degree.</li>
<li><strong>Check how supplements are disbursed:</strong> Confirm whether the county supplement is
divided evenly across 10/12 monthly paychecks or paid in semi-annual lump sums (which affects
budgeting and prorating if you leave mid-year).</li>
</ul>`,
});

const georgia = buildStateGuide({
  code: "GA",
  slug: "georgia-teacher-salary-guide",
  stateSlug: "georgia",
  name: "Georgia",
  title: "Georgia teacher salary guide: T-4 to T-7 certificate tiers, local supplements and TRS",
  description:
    "How Georgia teacher pay works across 180 county and city school systems: state minimum certificate tiers (T-4 through T-7), metro Atlanta local supplements and Georgia TRS Social Security differences.",
  summary:
    "State T-4 to T-7 certificate tiers, metro Atlanta local supplements and district-by-district Social Security rules.",
  related: [
    "florida-teacher-salary-guide",
    "north-carolina-teacher-salary-guide",
    "teacher-pay-with-masters-degree",
    "comparing-teacher-job-offers",
  ],
  lede: "Georgia pairs a statewide minimum teacher salary schedule—organized by certificate levels T-4 (bachelor’s) through T-7 (doctorate)—with locally funded supplements across 180 county and city school systems. One unusual retirement quirk makes comparing Georgia districts especially important: some Georgia school systems participate in Social Security, while several large systems do not.",
  structureHeading: "How Georgia’s T-4 through T-7 certificate tiers work",
  structureBody: html`<p>Georgia uses a statewide certificate-level structure set by the Georgia
Department of Education and Georgia Professional Standards Commission, which local districts adopt as
the skeleton for their own higher local schedules:</p>
<ul>
<li><strong>Certificate columns instead of credit-hour lanes:</strong> Instead of BA+15 or MA+30
credit columns, Georgia schedules run cleanly across four degree-based certificate levels:
<strong>T-4</strong> (Bachelor’s), <strong>T-5</strong> (Master’s), <strong>T-6</strong>
(Education Specialist / EdS), and <strong>T-7</strong> (Doctorate / EdD or PhD). Because Georgia
recognizes the EdS (T-6) as a full, separate salary column, earning an Education Specialist degree is
one of the most popular pay-acceleration strategies in the state.</li>
<li><strong>State minimum + local supplement:</strong> Every district must pay at least the state
minimum grid, and most districts publish a unified local schedule combining state base pay plus a
locally funded supplement.</li>
<li><strong>No formal collective bargaining:</strong> Georgia prohibits binding collective bargaining
for public school teachers, so salary schedules are set annually by each local school board and state
legislative appropriations.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Georgia",
  regionalBody: html`<p>Local property-tax supplements drive the pay gap across Georgia’s 180 systems:</p>
<ul>
<li><strong>Metro Atlanta systems (Atlanta Public Schools, Fulton, Cobb, Gwinnett, DeKalb, Forsyth,
Cherokee, Decatur):</strong> Substantially higher local supplements across all four T-4 to T-7 tiers,
with strong mid- and late-career pay for T-5 and T-6 educators.</li>
<li><strong>Secondary cities and coastal/university hubs (Savannah-Chatham, Clarke/Athens, Richmond,
Bibb, Muscogee):</strong> Moderate local supplements paired with lower housing costs than core
Atlanta suburbs.</li>
<li><strong>Rural south and central Georgia counties:</strong> Pay schedules sit much closer to the
state minimum table, though T-5 and T-6 degree upgrades still provide predictable statewide jumps.</li>
</ul>`,
  benefitsHeading: "Georgia TRS pension and the Social Security district split",
  benefitsBody: html`<p>Georgia public school teachers participate in the <strong>Teachers Retirement
System of Georgia (TRS)</strong>, a traditional defined-benefit pension plan widely regarded as one
of the strongest public educator pensions in the Southeast. However, <strong>Social Security
participation varies by district inside Georgia</strong>: most districts participate in both TRS and
Social Security, whereas several major metro systems (including some large Atlanta-area systems)
opted out of Social Security decades ago—meaning teachers in those systems do not pay the 6.2% Social
Security payroll tax (increasing immediate take-home pay), nor do they earn Social Security credits on
their teaching salary. Always confirm Social Security participation when comparing two Georgia offers.</p>`,
  tips: html`<ul>
<li><strong>Price the T-6 (EdS) jump:</strong> Check the gap between T-5 (Master’s) and T-6
(Specialist) across steps 5 through 20 on your target district’s page—Georgia’s EdS column frequently
delivers a faster payback than a doctorate.</li>
<li><strong>Ask HR whether the district pays into Social Security:</strong> A 6.2% payroll-tax
difference between two neighboring metro districts dramatically changes both monthly take-home pay
and long-term retirement planning.</li>
<li><strong>Verify work days (typically 190 days):</strong> Georgia’s standard teacher contract is
190 days, so check daily rates when comparing with shorter-year states.</li>
</ul>`,
});

const michigan = buildStateGuide({
  code: "MI",
  slug: "michigan-teacher-salary-guide",
  stateSlug: "michigan",
  name: "Michigan",
  title: "Michigan teacher salary guide: local contracts, step ladders and MPSERS",
  description:
    "How Michigan teacher pay works across 500+ public school districts: locally bargained schedules, PA 152 health-insurance caps, metro Detroit vs. outstate pay and MPSERS retirement.",
  summary:
    "500+ local contracts, compact suburban step ladders, PA 152 health-cost caps and MPSERS retirement tiers.",
  related: [
    "ohio-teacher-salary-guide",
    "illinois-teacher-salary-guide",
    "teacher-step-freezes-and-longevity-traps",
    "comparing-teacher-job-offers",
  ],
  lede: "Michigan’s 500-plus public school districts bargain teacher salary schedules locally, funded primarily through the state’s per-pupil foundation allowance rather than local operating property-tax disparities. As a result, contract structure—how quickly a schedule reaches top step, how heavily it rewards MA+30, and how it applies Michigan’s health-insurance cost cap—matters hugely when comparing Michigan districts.",
  structureHeading: "How Michigan teacher salary schedules work",
  structureBody: html`<p>Following recent restorations of collective bargaining scope alongside
Michigan’s established per-pupil funding model, local district contracts exhibit clear patterns:</p>
<ul>
<li><strong>Relatively compact step ladders in suburban districts:</strong> Many suburban Michigan
contracts reach top step in 11 to 15 steps—faster than the 20- to 30-step ladders common in some
Midwestern states—so teachers reach peak base pay earlier in their careers.</li>
<li><strong>Half-steps and step-freeze legacy:</strong> During lean state-budget periods in the
2000s and 2010s, many Michigan districts froze steps or added half-steps (Step 4.5, Step 5.5). Always
confirm whether a district has restored full annual step progression in its current contract.</li>
<li><strong>Strong MA and MA+30 columns:</strong> Most grids move from BA through BA+18/20, MA,
MA+15 and MA+30 (or EdS/PhD), with meaningful jumps at the top step of the MA+30 column.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Michigan",
  regionalBody: html`<p>Even with a more equalized state per-pupil foundation allowance under Proposal
A, local enrollment trends, legacy district size and regional competition create distinct pay tiers:</p>
<ul>
<li><strong>Metro Detroit suburbs (Oakland, Wayne, Macomb, Washtenaw counties):</strong> Home to
Michigan’s highest top-of-scale salaries—especially in Ann Arbor and suburban Oakland/Wayne districts—where
strong MA+30 ceilings compete across county lines.</li>
<li><strong>West and Mid-Michigan (Grand Rapids/Kent, Kalamazoo, Lansing/Ingham):</strong> Competitive
mid-tier scales paired with moderate regional living costs.</li>
<li><strong>Northern Lower Peninsula and Upper Peninsula:</strong> Smaller rural districts with
declining enrollment pressures generally keep top steps lower, though local housing costs are far
below Southeast Michigan.</li>
</ul>`,
  benefitsHeading: "MPSERS retirement tiers and PA 152 health-insurance caps",
  benefitsBody: html`<p>Michigan public school teachers participate in <strong>Social Security</strong>
and the <strong>Michigan Public School Employees’ Retirement System (MPSERS)</strong>. New hires since
2018 choose between the <strong>Pension Plus 2</strong> hybrid plan (defined-benefit pension plus
401(k) savings) and a pure <strong>Defined Contribution</strong> plan—a permanent election made early
in your career, so review MPSERS contribution and vesting terms carefully. On health insurance,
Michigan’s <strong>PA 152</strong> limits how much public districts may spend on medical plans (using
either a state “hard cap” dollar limit or an 80%/20% employer-employee split), which means employee
monthly health premiums can vary sharply from one district to the next depending on the plan carrier
and whether the district uses hard-cap or 80/20 rules.</p>`,
  tips: html`<ul>
<li><strong>Check how many steps it takes to reach top pay:</strong> A Michigan district reaching
top pay at Step 12 can outperform a district with a slightly higher Step 1 that stretches over 22
steps.</li>
<li><strong>Compare PA 152 employee health deductions:</strong> Ask for the exact monthly employee
contribution under the district’s medical plan (hard cap vs. 80/20) before choosing between two
offers.</li>
<li><strong>Look at multi-year pay history:</strong> Check “Pay over the years” on each Michigan
district’s page on ${SITE_NAME} to verify consistent recent schedule increases.</li>
</ul>`,
});

const colorado = buildStateGuide({
  code: "CO",
  slug: "colorado-teacher-salary-guide",
  stateSlug: "colorado",
  name: "Colorado",
  title: "Colorado teacher salary guide: Front Range vs. mountain pay, mill levies and PERA",
  description:
    "How Colorado teacher pay works across 178 school districts: local mill-levy overrides under TABOR, Front Range vs. mountain resort vs. rural pay gaps and Colorado PERA (non-Social Security).",
  summary:
    "Local mill-levy overrides, Front Range vs. mountain resort pay gaps and Colorado PERA (non-Social Security).",
  related: [
    "washington-teacher-salary-guide",
    "california-teacher-salary-guide",
    "moving-states-as-a-teacher-pay-guide",
    "teacher-salary-by-state",
  ],
  lede: "Colorado’s roughly 178 public school districts show sharp pay contrasts driven by local voter-approved mill-levy overrides under the state’s TABOR constitutional framework, dramatic housing-cost gaps between Front Range suburbs, mountain resort towns and eastern plains counties, and Colorado’s non-Social Security PERA retirement system.",
  structureHeading: "How Colorado teacher salary schedules are structured",
  structureBody: html`<p>Colorado grants broad local control to individual school boards; larger
Front Range districts typically negotiate collective bargaining agreements with local teacher
associations, while smaller districts adopt board-approved pay policies:</p>
<ul>
<li><strong>Traditional step-and-lane grids vs. competency/compensation systems:</strong> Most
Colorado districts use classic step-and-lane schedules (BA through MA+30/MA+45/MA+60/Doctorate), while
a few large metro systems (notably Denver’s ProComp framework) blend base step-and-lane grids with
hard-to-staff school, Title I and professional-development incentives.</li>
<li><strong>Local mill-levy overrides (MLOs):</strong> Under Colorado’s Taxpayer’s Bill of Rights
(TABOR), districts cannot raise local property taxes without voter approval. Districts that pass
local mill-levy overrides often dedicate those funds directly to teacher pay—explaining why two
adjacent Front Range suburbs can differ by $5,000 to $12,000+ at the exact same step and lane.</li>
<li><strong>Graduate-credit lane acceleration:</strong> Many Colorado grids offer wide MA+30, MA+45
and MA+60 columns that reward continuing graduate study throughout a teacher’s career.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Colorado",
  regionalBody: html`<p>Three distinct labor markets shape Colorado teacher pay:</p>
<ul>
<li><strong>Denver–Boulder–Front Range corridor (Boulder Valley, Cherry Creek, Denver, Douglas,
Jeffco, St. Vrain, Poudre):</strong> Higher tax capacity and active metro competition yield the
state’s strongest mid- and late-career schedules, though metro housing costs remain elevated.</li>
<li><strong>Mountain resort districts (Aspen, Vail/Eagle, Summit, Steamboat, Telluride):</strong>
High local property wealth often produces strong nominal schedules and sometimes district-subsidized
educator housing—yet resort-town housing prices require pricing rent or mortgage availability alongside
the grid.</li>
<li><strong>Rural Eastern Plains and Southern Colorado:</strong> Smaller enrollment and lower local
property-tax revenue keep grids closer to the state baseline, supported by lower living costs.</li>
</ul>`,
  benefitsHeading: "Colorado PERA retirement and non-Social Security status",
  benefitsBody: html`<p>Colorado public school teachers participate in the <strong>Colorado Public
Employees’ Retirement Association (PERA)</strong> and do <strong>not</strong> pay into Social Security
on their teaching earnings. Employee contribution rates to PERA are higher than Social Security’s
6.2% rate (reducing net paycheck compared with raw gross pay), in exchange for a defined-benefit
pension (or PERA’s optional Defined Contribution choice where eligible). Teachers relocating to
Colorado from a Social Security state should check PERA’s five-year vesting rule and note that while
the January 2025 Social Security Fairness Act repealed WEP and GPO reductions on prior Social Security
benefits, PERA years do not earn new Social Security work credits.</p>`,
  tips: html`<ul>
<li><strong>Compare adjacent Front Range districts carefully:</strong> Because mill-levy overrides
are district-specific, crossing a single school-district boundary in metro Denver or Northern Colorado
can change 10-year earnings substantially.</li>
<li><strong>Factor PERA’s higher employee contribution into net pay:</strong> Always estimate net
take-home pay after PERA deductions and employee health premiums, not just gross grid salary.</li>
<li><strong>Check outside experience caps:</strong> Several Front Range districts cap incoming
experience credit at 5 to 10 years—ask HR for written step placement before relocating.</li>
</ul>`,
});

export const MORE_STATE_GUIDES: Guide[] = [illinois, northCarolina, georgia, michigan, colorado];
