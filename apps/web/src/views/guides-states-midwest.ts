/**
 * Nhóm 6 bài hướng dẫn lương giáo viên chuyên sâu vùng Trung Tây & Đồng bằng (D-201):
 * Oklahoma, Missouri, Kansas, Indiana, Iowa và Minnesota.
 * Mọi số liệu bang/học khu đều tính trực tiếp từ D1 qua `buildStateGuide`; phần thể chế chỉ nêu
 * luật lương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const oklahoma = buildStateGuide({
  code: "OK",
  slug: "oklahoma-teacher-salary-guide",
  stateSlug: "oklahoma",
  name: "Oklahoma",
  title: "Oklahoma teacher salary guide: state minimum schedule, local add-ons and TRS",
  description:
    "How Oklahoma teacher salary schedules work across 500+ school districts: the statutory state minimum grid, district above-minimum supplements, Oklahoma TRS retirement and live district medians.",
  summary:
    "Oklahoma’s statutory minimum grid, local district add-ons, TRS retirement and live district medians.",
  related: [
    "texas-teacher-salary-guide",
    "kansas-teacher-salary-guide",
    "arkansas-teacher-salary-guide",
    "teacher-salary-by-state",
  ],
  lede: "Oklahoma anchors public school teacher compensation around a statutory statewide minimum salary schedule set by the legislature, covering more than 500 independent and elementary school districts. Because the state sets the floor for every step and degree column, comparing Oklahoma districts means looking closely at how much each board pays above the state minimum, how it treats retirement contributions, and what extra-duty or regional stipends it adds.",
  structureHeading: "How Oklahoma teacher salary schedules are structured",
  structureBody: html`<p>Oklahoma statutes establish a statewide minimum salary schedule (commonly
published by the Oklahoma State Department of Education) that sets minimum annual compensation by
years of credited teaching experience and degree level:</p>
<ul>
<li><strong>Degree columns anchored to statutory tiers:</strong> Most Oklahoma district tables follow
the state schedule’s core lanes—Bachelor’s, Master’s, Master’s with National Board Certification or
post-master’s increments, and Doctorate—though larger metro districts sometimes add intermediate
credit columns such as BA+15, MA+15 or MA+30 to retain mid-career staff.</li>
<li><strong>25-year statutory step ladder:</strong> The state minimum grid runs across a long
experience progression from Step 0 through Step 25 (with some local districts extending steps further
or adding longevity increments beyond year 25).</li>
<li><strong>Total compensation vs. base cash salary:</strong> A distinctive feature of Oklahoma
schedules is how districts display employer-paid retirement contributions (the “TRS offset” or
“flexible benefit allowance”). Some districts print two separate tables—a <em>base salary</em> table
and a <em>total compensation</em> table that includes the employer-paid portion of the employee’s
Oklahoma Teachers’ Retirement System contribution. Always verify which column you are reading before
comparing two Oklahoma districts or comparing Oklahoma against Texas or Kansas.</li>
<li><strong>Local bargaining in larger districts:</strong> Certified staff in larger Oklahoma
districts negotiate locally over salaries above the state floor, extra-duty stipends, planning time
and leave policies, while smaller rural districts often adopt the state minimum schedule with modest
flat-dollar local supplements.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Oklahoma",
  regionalBody: html`<p>Local property wealth, gross production and ad valorem tax bases, and metro
recruiting competition drive the spread above Oklahoma’s statutory floor:</p>
<ul>
<li><strong>Oklahoma City metro (OKCPS, Edmond, Moore, Norman, Putnam City, Yukon, Mustang, Deer Creek):</strong>
Fast-growing suburban districts around Oklahoma City compete tightly for new graduates and experienced
transfers, generally paying above the state minimum and offering structured coaching, fine-arts and
high-needs stipends.</li>
<li><strong>Tulsa metro (Tulsa, Broken Arrow, Union, Jenks, Owasso, Bixby):</strong> Northeastern
Oklahoma suburban systems maintain some of the state’s strongest local supplements, extended step
schedules and competitive extra-duty schedules alongside Tulsa Public Schools.</li>
<li><strong>Border corridors and rural districts:</strong> Districts near the Texas, Kansas and
Arkansas borders face intense cross-border recruiting pressure—especially along the Red River where
Texas districts compete for math, science and special education teachers—pushing border districts to
use signing bonuses, four-day instructional calendars or local add-ons to retain staff.</li>
</ul>`,
  benefitsHeading: "Oklahoma TRS retirement, Social Security and health benefits",
  benefitsBody: html`<p>Oklahoma public school teachers participate in both <strong>Social
Security</strong> and the <strong>Teachers’ Retirement System of Oklahoma (TRS)</strong>, a defined
benefit pension plan funded by employee and employer contributions. Many Oklahoma districts pay part
or all of the employee’s statutory TRS contribution on the teacher’s behalf as part of the negotiated
compensation package—a major hidden dollar advantage that does not always show up in a raw base-pay
comparison. Health insurance is administered primarily through the state’s HealthChoice / Employees
Group Insurance Division (EGID), with the state providing a statutory Flexible Benefit Allowance
toward employee coverage; family coverage still carries meaningful monthly payroll deductions that
should be checked against neighboring states.</p>`,
  tips: html`<ul>
<li><strong>Verify base pay vs. total compensation:</strong> Before comparing two Oklahoma PDFs,
check whether the printed numbers include the district’s TRS contribution pickup or reflect cash
base salary only.</li>
<li><strong>Check how out-of-state years are credited:</strong> Oklahoma statutes and local board
policies govern how many years of verified out-of-state teaching experience transfer onto the state
minimum and local schedules—confirm your exact step placement in writing.</li>
<li><strong>Compare cross-border take-home pay:</strong> If you live near the Texas or Arkansas
border, weigh Oklahoma’s lower housing costs and employer TRS pickup against state income tax rates
and district health-insurance contributions across the state line.</li>
</ul>`,
});

const missouri = buildStateGuide({
  code: "MO",
  slug: "missouri-teacher-salary-guide",
  stateSlug: "missouri",
  name: "Missouri",
  title: "Missouri teacher salary guide: 500+ districts, PSRS pension and metro vs. rural pay",
  description:
    "How Missouri teacher salary schedules work across more than 500 school districts: local step-and-lane grids, state minimum baseline grants, non-Social-Security PSRS pension and live district medians.",
  summary:
    "500+ local Missouri districts, non-Social-Security PSRS pension rules, metro corridors and live medians.",
  related: [
    "kansas-teacher-salary-guide",
    "illinois-teacher-salary-guide",
    "iowa-teacher-salary-guide",
    "teacher-salary-by-state",
  ],
  lede: "Missouri is one of the most decentralized school-district states in the Midwest, with more than 500 independent public school districts setting their own step-and-lane schedules. Understanding Missouri teacher pay requires separating the large suburban St. Louis and Kansas City markets from rural counties—and understanding how Missouri’s non-Social-Security teacher pension system (PSRS) reshapes both payroll deductions and retirement income.",
  structureHeading: "How Missouri teacher salary schedules are structured",
  structureBody: html`<p>Each Missouri school board adopts its own annual certified salary schedule,
subject to statutory minimum teacher salary baselines set by the Missouri General Assembly:</p>
<ul>
<li><strong>Traditional step-and-lane grids:</strong> Nearly every Missouri district publishes a
two-dimensional grid combining experience steps with education lanes (typically BS/BA, BS+8 or BS+15,
MS/MA, MS+15, MS+30 and Specialist/Doctorate). Suburban St. Louis and Kansas City schedules often
feature deep graduate-credit columns where reaching MA+30 or EdS unlocks substantial lifetime earnings.</li>
<li><strong>State minimum salary baseline and grants:</strong> Missouri raised its statutory minimum
baseline for starting teachers and master’s-level veterans through state legislation (including the
Teacher Baseline Salary Grant program and subsequent statutory updates), lifting pay primarily in
smaller rural districts whose local property tax bases previously kept starting salaries low.</li>
<li><strong>Step caps on lower lanes:</strong> Many Missouri schedules cap vertical step advancement
in the Bachelor’s column around Step 8 to Step 15, requiring teachers to earn a master’s degree or
graduate credits to continue moving down the schedule for the rest of their career.</li>
<li><strong>Meet-and-confer vs. collective bargaining:</strong> Missouri public-sector labor law
recognizes employee representation and board-negotiated salary agreements in many urban and suburban
districts, while smaller districts typically set schedules through annual board budget adoption and
salary-committee consultation.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Missouri",
  regionalBody: html`<p>Because local property taxes fund a large share of Missouri school budgets,
pay varies sharply between the two major bi-state metro areas and outstate rural counties:</p>
<ul>
<li><strong>St. Louis metropolitan area (Parkway, Rockwood, Kirkwood, Ladue, Clayton, Francis Howell, Wentzville, St. Louis Public Schools):</strong>
Inner-ring and west St. Louis County suburban districts consistently anchor the top of Missouri’s
mid-career and top-of-scale rankings, with deep credit lanes and high maximum salaries.</li>
<li><strong>Kansas City metro (Blue Springs, Lee’s Summit, Liberty, North Kansas City, Park Hill, Kansas City Public Schools):</strong>
Fast-growing suburban districts on the Missouri side compete directly with Johnson County, Kansas
districts across the state line, keeping both starting and master’s-level pay competitive.</li>
<li><strong>Mid-Missouri, Springfield and rural districts:</strong> College-town and regional hubs
such as Columbia, Springfield, Jefferson City and Joplin form a middle tier, while small rural
districts rely heavily on state foundation formula and baseline-salary funding.</li>
</ul>`,
  benefitsHeading: "PSRS non-Social-Security pension and net pay",
  benefitsBody: html`<p>A critical distinction in Missouri is that certificated teachers in nearly
all districts outside Kansas City and St. Louis City belong to the <strong>Public School Retirement
System of Missouri (PSRS)</strong> and <strong>do not pay into Social Security</strong> (teachers
in Kansas City Public Schools and St. Louis Public Schools participate in separate local retirement
systems that do include Social Security). Under PSRS, both the teacher and the school district
contribute a high statutory percentage of salary into a defined-benefit pension designed to replace
both Social Security and a traditional pension—meaning Missouri teachers see no 6.2% OASDI Social
Security withholding on their paychecks, but contribute substantially more into PSRS. Always compare
net take-home pay, health-insurance contributions and pension vesting side by side when weighing
Missouri against neighboring Kansas or Illinois.</p>`,
  tips: html`<ul>
<li><strong>Check whether a district is PSRS or local-system:</strong> Kansas City Public Schools
and St. Louis Public Schools operate separate retirement systems with Social Security coverage,
unlike suburban districts covered by non-Social-Security PSRS.</li>
<li><strong>Watch for BA-lane step caps:</strong> Many Missouri schedules freeze Bachelor’s-lane
teachers after 8–12 steps; confirm how quickly you can cross into the Master’s column.</li>
<li><strong>Confirm outside experience credit limits:</strong> Missouri districts vary widely on
how many years of prior teaching service they credit to newly hired educators—some cap incoming
credit at 5 to 10 years while others grant full year-for-year placement.</li>
</ul>`,
});

const kansas = buildStateGuide({
  code: "KS",
  slug: "kansas-teacher-salary-guide",
  stateSlug: "kansas",
  name: "Kansas",
  title: "Kansas teacher salary guide: USD bargaining, KPERS retirement and Johnson County pay",
  description:
    "How Kansas teacher salary schedules work across Unified School Districts (USDs): local Professional Negotiations Act bargaining, KPERS tiers, Kansas City metro pay and live district medians.",
  summary:
    "Kansas USD local bargaining, KPERS retirement tiers, Johnson County vs. rural pay and live medians.",
  related: [
    "missouri-teacher-salary-guide",
    "oklahoma-teacher-salary-guide",
    "colorado-teacher-salary-guide",
    "how-to-move-across-salary-lanes",
  ],
  lede: "Kansas organizes public K-12 education into 286 Unified School Districts (USDs), each negotiating its own teacher salary schedule under the Kansas Professional Negotiations Act. Because Kansas relies heavily on a state school finance formula paired with local option budgets, comparing Kansas districts comes down to local lane breadth, health-insurance contributions and the divide between suburban Johnson County and smaller rural USDs.",
  structureHeading: "How Kansas teacher salary schedules are structured",
  structureBody: html`<p>Under the Kansas Professional Negotiations Act (PNA), local boards of
education and recognized teacher associations bargain annually or on multi-year cycles over base
salaries, supplemental duty pay and working conditions:</p>
<ul>
<li><strong>Deep credit-hour lanes:</strong> Kansas schedules are known for fine-grained horizontal
columns—often stepping in 8-, 9-, 12- or 15-credit increments such as BS, BS+15, BS+30, MS, MS+15,
MS+30, MS+45 and MS+60/Doctorate—giving teachers steady opportunities to raise base pay through
approved graduate coursework or district professional development points (in-service points, where
permitted by the local negotiated agreement).</li>
<li><strong>Base-salary vs. hard-to-fill and supplemental pay:</strong> Many USDs pair their main
teacher grid with separate supplemental schedules for coaching, activities, department chairs,
special education and National Board Certification.</li>
<li><strong>Step-movement rules during tight budgets:</strong> Negotiated agreements specify
whether vertical steps and horizontal lane changes advance automatically each year or require active
renegotiation—always inspect the current negotiated agreement rather than assuming automatic steps.</li>
<li><strong>Contract days and professional development days:</strong> Standard Kansas teacher
contracts typically fall in the 180- to 190-day range, with newly hired teachers often working
several additional orientation days in year one.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Kansas",
  regionalBody: html`<p>Geographic pay differences in Kansas reflect local option budgets, regional
cost of living and competition across the Missouri state line:</p>
<ul>
<li><strong>Johnson County and Kansas City suburbs (Blue Valley, Shawnee Mission, Olathe, De Soto, Gardner Edgerton):</strong>
These high-enrollment suburban USDs offer some of the highest top-of-scale salaries and deepest
graduate-credit ladders in Kansas, competing directly with suburban Missouri districts across State
Line Road.</li>
<li><strong>Wichita, Lawrence, Topeka and Manhattan corridors:</strong> Mid-sized urban and
university-town USDs (including Wichita USD 259, Lawrence USD 497, Maize, Andover and Derby) provide
structured step-and-lane progression with lower housing costs than the Kansas City suburbs.</li>
<li><strong>Western and rural Kansas USDs:</strong> Smaller agricultural and plains districts often
compete for scarce math, science, and special-education teachers through signing bonuses, housing
assistance or generous employer health-insurance contributions even when headline top-of-scale pay is
lower.</li>
</ul>`,
  benefitsHeading: "KPERS retirement tiers, Social Security and health benefits",
  benefitsBody: html`<p>Kansas public school teachers participate in both <strong>Social
Security</strong> and the <strong>Kansas Public Employees Retirement System (KPERS)</strong>. Because
Kansas enacted pension reforms over time, retirement structure depends on hire date: veteran teachers
enrolled in KPERS 1 or KPERS 2 have traditional defined-benefit pensions, while teachers newly hired
into Kansas public schools enter <strong>KPERS 3</strong>, a cash-balance retirement plan that pairs
employee contributions and employer pay credits with guaranteed minimum interest credits plus
dividend credits. Employer contributions toward health insurance (often through the State Employee
Health Plan or local district consortium plans) vary considerably across USDs and can add thousands
of dollars per year in real value.</p>`,
  tips: html`<ul>
<li><strong>Check whether in-service points count for lane movement:</strong> Several Kansas USDs
allow approved district professional development points alongside university graduate credits to move
across columns—an inexpensive way to reach MA+30 or MA+45.</li>
<li><strong>Compare KPERS 3 vs. Missouri PSRS if crossing State Line Road:</strong> Teachers moving
between Kansas City, KS and Kansas City, MO face completely different retirement and Social Security
rules—factor in Social Security coverage, employee contribution rates and vesting timelines.</li>
<li><strong>Inspect the district health-insurance benefit contribution:</strong> Some Kansas USDs
bundle a “fringe benefit” dollar allowance that covers most or all of an employee-only health plan,
while others require higher payroll deductions.</li>
</ul>`,
});

const indiana = buildStateGuide({
  code: "IN",
  slug: "indiana-teacher-salary-guide",
  stateSlug: "indiana",
  name: "Indiana",
  title: "Indiana teacher salary guide: compensation plans, bargaining rules and TRF",
  description:
    "How Indiana teacher pay works across nearly 300 school corporations: statutory compensation models under IC 20-28-9-1.5, salary ranges vs. step grids, Indiana TRF retirement and live medians.",
  summary:
    "Indiana school corporation compensation models, statutory raise factors, TRF retirement and live medians.",
  related: [
    "ohio-teacher-salary-guide",
    "illinois-teacher-salary-guide",
    "michigan-teacher-salary-guide",
    "teacher-raises-explained",
  ],
  lede: "Indiana’s nearly 300 public school corporations operate under one of the most distinctive teacher compensation laws in the Midwest. Rather than pure automatic step-and-lane schedules, Indiana law requires locally bargained compensation models that tie annual base-salary increases to statutory factors such as evaluation ratings, experience, and meeting academic needs—making it essential to read both the hiring table and the raise rules in each contract.",
  structureHeading: "How Indiana teacher salary schedules and compensation models work",
  structureBody: html`<p>Following Indiana’s 2011 collective bargaining reforms (Indiana Code §
20-28-9-1.5 and related statutes), teacher contracts follow strict legal parameters monitored by the
Indiana Education Employment Relations Board (IEERB):</p>
<ul>
<li><strong>Statutory raise factors instead of automatic steps:</strong> By statute, a teacher rated
Ineffective or Improvement Necessary generally cannot receive a raise, and traditional experience and
education alone cannot account for more than a capped share of the compensation model’s point or
dollar allocation. Districts therefore combine evaluation ratings (“Effective” or “Highly Effective”),
years of experience, additional degrees/content-area credentials and “meeting academic needs” into
locally bargained salary-increase formulas.</li>
<li><strong>Hiring placement grids vs. salary ranges:</strong> Many Indiana school corporations
still publish a structured step-and-lane grid (typically Bachelor’s and Master’s columns, sometimes
with an MA+15/30 or Doctorate tier) to place new hires and move eligible teachers down rows, while
others publish a salary range with annual point-based or flat-dollar base increases.</li>
<li><strong>Narrower bargaining scope:</strong> Indiana law limits formal collective bargaining to
salary, wages and salary- and wage-related fringe benefits (such as health insurance and retirement
contributions), while discussion items like class size and calendars sit outside binding bargaining.</li>
<li><strong>State minimum salary floor and tuition-support targets:</strong> Indiana has adopted
statutory minimum starting-salary targets and state tuition-support funding requirements encouraging
school corporations to allocate a higher share of state funding directly to teacher compensation.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Indiana",
  regionalBody: html`<p>Enrollment trends, local operating referendums and metropolitan competition
create clear regional tiers across Indiana’s school corporations:</p>
<ul>
<li><strong>Indianapolis suburbs (Carmel Clay, Hamilton Southeastern, Zionsville, Westfield Washington, Noblesville, Brownsburg, Avon):</strong>
Growing suburban corporations around Marion County frequently pair competitive base schedules with
voter-approved operating referendums and substantial employer contributions to health insurance and
403(b) accounts.</li>
<li><strong>Northwest Indiana (Lake and Porter counties):</strong> Corporations near the Chicago metro
border (such as Munster, Crown Point, Lake Central and Valparaiso) compete with Illinois districts
just across the state line and generally maintain stronger mid-career and top-of-scale pay than rural
Indiana.</li>
<li><strong>Fort Wayne, South Bend, Evansville, Bloomington and rural corporations:</strong> Regional
hubs offer steady compensation ladders and lower living costs, while smaller rural corporations
often emphasize entry-level competitiveness to recruit new graduates.</li>
</ul>`,
  benefitsHeading: "Indiana TRF retirement, Social Security and 403(b) plans",
  benefitsBody: html`<p>Indiana public school teachers participate in <strong>Social
Security</strong> and the <strong>Indiana State Teachers’ Retirement Fund (TRF)</strong>, administered
by INPRS. Newly hired teachers choose between the <strong>TRF Hybrid Plan</strong> (which pairs a
defined-benefit pension funded by the employer with a defined-contribution annuity savings account)
and the <strong>TRF My Choice: Retirement Savings Plan</strong> (a portable defined-contribution
account). Many Indiana school corporations also contribute a negotiated percentage of salary into a
401(a) or 403(b) retirement account and pay the mandatory 3% employee TRF contribution on the
teacher’s behalf—be sure to verify those employer retirement pickups in the collective bargaining
agreement.</p>`,
  tips: html`<ul>
<li><strong>Read the compensation model rules, not just the starting row:</strong> In Indiana, two
corporations with similar starting pay can produce very different 10-year earnings depending on how
many dollars their IEERB-approved model allocates to base raises versus one-time stipends.</li>
<li><strong>Check whether master’s degrees must be in-content:</strong> Under Indiana compensation
rules, some contracts restrict Master’s-column placement or bonuses to degrees in the teacher’s
content area rather than general education leadership.</li>
<li><strong>Look for employer TRF and 403(b) pickups:</strong> Employer-paid TRF contributions and
matching 401(a)/403(b) deposits are widespread in Indiana collective bargaining agreements and add
meaningful total compensation.</li>
</ul>`,
});

const iowa = buildStateGuide({
  code: "IA",
  slug: "iowa-teacher-salary-guide",
  stateSlug: "iowa",
  name: "Iowa",
  title: "Iowa teacher salary guide: state salary supplements, IPERS and bargaining",
  description:
    "How Iowa teacher salary schedules work across 325+ school districts: Teacher Salary Supplement (TSS) funding, statutory minimums, Chapter 20 bargaining rules, IPERS pension and live district medians.",
  summary:
    "Iowa district schedules, Teacher Salary Supplement (TSS) funding, IPERS pension and live medians.",
  related: [
    "minnesota-teacher-salary-guide",
    "missouri-teacher-salary-guide",
    "illinois-teacher-salary-guide",
    "teacher-starting-salary",
  ],
  lede: "Iowa operates more than 325 public school districts ranging from large Des Moines and Cedar Rapids suburban systems to small rural consolidated districts. Reading an Iowa salary schedule requires knowing how Iowa’s state Teacher Salary Supplement (TSS) dollars layer onto local base pay, how Chapter 20 public-sector bargaining rules shape district contracts, and how IPERS retirement works.",
  structureHeading: "How Iowa teacher salary schedules are structured",
  structureBody: html`<p>Iowa teacher compensation combines local district salary tables with
earmarked state funding streams created by the Iowa Legislature:</p>
<ul>
<li><strong>Base schedule plus Teacher Salary Supplement (TSS):</strong> Historically, many Iowa
districts published a base salary grid (BA, BA+15, MA, MA+15, MA+30) and added a separate per-teacher
Teacher Salary Supplement (TSS) allocation—either folded directly into every cell of the printed
schedule or listed as a separate line added to base pay. Always verify whether TSS is already inside
the printed cells when comparing two Iowa schedules.</li>
<li><strong>Statutory starting and veteran pay floors:</strong> Iowa enacted major statutory
minimum-salary increases targeting both first-year teachers and experienced teachers with 12 or more
years of service, significantly lifting compensation floors across rural and mid-sized districts.</li>
<li><strong>Teacher Leadership and Compensation (TLC) stipends:</strong> Iowa’s statewide TLC system
funds instructional coaches, mentor teachers and model-classroom leaders—giving classroom educators
structured stipends and release time on top of base schedule pay without leaving the classroom.</li>
<li><strong>Chapter 20 collective bargaining framework:</strong> Under Iowa’s 2017 amendments to
Chapter 20, mandatory bargaining for non-public-safety units centers on <em>base wages</em>, while
insurance, supplemental pay and evaluation procedures are permissive subjects often maintained in
district employee handbooks rather than mandatory contract articles.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Iowa",
  regionalBody: html`<p>District size, metro growth and interstate border competition drive Iowa’s
pay landscape:</p>
<ul>
<li><strong>Des Moines metro (Waukee, Ankeny, West Des Moines, Johnston, Urbandale, Southeast Polk, Des Moines Public Schools):</strong>
Central Iowa’s rapidly growing suburban districts combine competitive starting salaries with deep
graduate-credit columns and strong top-of-scale progression.</li>
<li><strong>Iowa City–Cedar Rapids corridor (Iowa City, Linn-Mar, College Community, Cedar Rapids) and Quad Cities:</strong>
Eastern Iowa districts compete both locally and across the Mississippi River with Illinois districts,
supporting strong mid-career and master’s-level pay.</li>
<li><strong>Ames, Council Bluffs and rural districts:</strong> Western border districts compete with
the Omaha, Nebraska metro market, while smaller rural districts have seen substantial entry-level
gains from Iowa’s updated state minimum salary allocations.</li>
</ul>`,
  benefitsHeading: "IPERS pension, Social Security and health benefits",
  benefitsBody: html`<p>Iowa public school teachers participate in both <strong>Social
Security</strong> and the <strong>Iowa Public Employees’ Retirement System (IPERS)</strong>, a
statewide defined-benefit pension plan consistently recognized for strong funding discipline. Both
employees and school districts contribute statutory percentages of covered wages to IPERS, and
benefits vest after seven years of service (or at age 65). Health insurance plans and employee
premium shares are set locally by each district—many suburban districts cover a large percentage of
single health coverage while family premiums vary widely, so request the district’s benefits sheet
alongside the salary table.</p>`,
  tips: html`<ul>
<li><strong>Confirm whether TSS is folded into the table:</strong> Some Iowa schedules show base pay
only and add Teacher Salary Supplement dollars on a separate line; others publish combined totals.</li>
<li><strong>Ask about Teacher Leadership (TLC) roles:</strong> Because nearly every Iowa district
participates in TLC, mentor and instructional-coach stipends are a realistic mid-career pay boost.</li>
<li><strong>Review the employee handbook alongside the master contract:</strong> Under Iowa Chapter
20, lane-movement rules, extra-duty stipends and health-insurance tiers frequently live in the board
handbook rather than the short base-wage bargaining agreement.</li>
</ul>`,
});

const minnesota = buildStateGuide({
  code: "MN",
  slug: "minnesota-teacher-salary-guide",
  stateSlug: "minnesota",
  name: "Minnesota",
  title: "Minnesota teacher salary guide: PELRA bargaining, deep credit lanes and TRA",
  description:
    "How Minnesota teacher salary schedules work across 325+ districts: biennial PELRA collective bargaining, BA to MA+60 credit lanes, Twin Cities metro pay, TRA/SPTRFA pensions and live medians.",
  summary:
    "Minnesota PELRA bargaining, deep MA+45/MA+60 lanes, Twin Cities vs. Greater Minnesota pay and TRA.",
  related: [
    "iowa-teacher-salary-guide",
    "michigan-teacher-salary-guide",
    "illinois-teacher-salary-guide",
    "six-figure-teacher-salary",
  ],
  lede: "Minnesota maintains one of the strongest local collective bargaining systems in the Upper Midwest, with more than 325 public school districts negotiating biennial teacher contracts under the Public Employment Labor Relations Act (PELRA). For teachers, Minnesota schedules stand out for their deep horizontal graduate-credit lanes, compressed career steps in Twin Cities suburbs, and strong top-of-scale pay.",
  structureHeading: "How Minnesota teacher salary schedules are structured",
  structureBody: html`<p>Every Minnesota school district negotiates a two-year Master Agreement
(aligned to the state’s biennial budget cycle) with its local teachers’ union (typically affiliated
with Education Minnesota):</p>
<ul>
<li><strong>Extensive horizontal lane progression:</strong> Minnesota schedules routinely feature 8
to 12 education columns—moving in 10- or 15-credit increments such as BA, BA+10/15, BA+20/30, MA,
MA+10/15, MA+20/30, MA+45 and MA+60 or Specialist/Doctorate. Advancing across lanes is the primary
driver of reaching top-tier earnings in Minnesota.</li>
<li><strong>Compressed step ladders with career-increment bonuses:</strong> Many Twin Cities metro
districts condense their core vertical grid into 12 to 16 steps (reaching top-of-scale faster than
25- to 30-step southern schedules) and then layer negotiated <em>career increments</em> or longevity
stipends at years 15, 20 and 25.</li>
<li><strong>Q Comp (Alternative Teacher Professional Pay System):</strong> Districts participating in
Minnesota’s optional Q Comp program allocate additional state and local levy funds to peer-coaching
stipends, professional learning communities and site-based performance pay on top of the negotiated
base grid.</li>
<li><strong>Clear credit-approval rules:</strong> Minnesota master agreements detail whether credits
must be earned after degree conferral, whether quarter or semester credits apply, and exact annual
deadlines (often September or October, plus a mid-year lane change window) for submitting transcripts.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Minnesota",
  regionalBody: html`<p>Local operating referendums and regional labor markets create distinct pay
tiers across the state:</p>
<ul>
<li><strong>Twin Cities seven-county metro (Minnetonka, Edina, Wayzata, Eden Prairie, Rosemount-Apple Valley-Eagan, Anoka-Hennepin, Osseo, Minneapolis, St. Paul):</strong>
Suburban and urban Twin Cities districts lead Minnesota in mid-career and top-of-scale pay, with
several suburban schedules reaching six figures at the top of the MA+45/MA+60 lanes and offering
generous employer 403(b) matching contributions.</li>
<li><strong>Regional centers (Rochester, Duluth, St. Cloud, Mankato, Moorhead):</strong> Regional hub
districts offer solid step-and-lane ladders and strong Q Comp participation with noticeably lower
housing costs than inner-ring Twin Cities suburbs.</li>
<li><strong>Greater Minnesota rural districts:</strong> Smaller rural districts generally have lower
top-of-scale ceilings than the Twin Cities suburbs, though many provide competitive health-insurance
contributions, full prior-experience placement and lower local living costs.</li>
</ul>`,
  benefitsHeading: "TRA and St. Paul pensions, Social Security and 403(b) matching",
  benefitsBody: html`<p>Minnesota public school teachers participate in <strong>Social
Security</strong> alongside a statewide defined-benefit pension: the <strong>Teachers Retirement
Association (TRA)</strong> covers nearly all Minnesota districts (including Minneapolis), while St.
Paul Public Schools maintains its own <strong>St. Paul Teachers’ Retirement Fund Association
(SPTRFA)</strong>. In addition to the pension, a hallmark of Minnesota master agreements is the
negotiated <strong>employer 403(b) tax-sheltered annuity match</strong>—many districts match
thousands of dollars per year into a teacher’s 403(b) account, scaling up with years of service.
Always check the district’s 403(b) match schedule and VEBA/HSA health-plan contributions alongside
base salary.</p>`,
  tips: html`<ul>
<li><strong>Price the 403(b) employer match and career increments:</strong> Two Twin Cities contracts
with similar base grids can differ by thousands of dollars a year once employer 403(b) matching and
15- to 20-year longevity stipends are added.</li>
<li><strong>Plan lane-change deadlines early:</strong> Many Minnesota contracts allow both a fall and
a mid-year lane change, making rapid progression to MA+30 or MA+45 especially lucrative over a
multi-year career.</li>
<li><strong>Ask whether Q Comp pay is included in the printed grid:</strong> Participating Q Comp
districts often list peer-review and site-goal bonuses separately from the base step-and-lane table.</li>
</ul>`,
});

export const MIDWEST_STATE_GUIDES: Guide[] = [oklahoma, missouri, kansas, indiana, iowa, minnesota];
