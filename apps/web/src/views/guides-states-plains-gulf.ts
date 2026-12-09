/**
 * Nhóm 6 bài hướng dẫn lương giáo viên chuyên sâu vùng Đồng bằng & Vịnh Mexico (D-204):
 * Wisconsin, Louisiana, Nebraska, Mississippi, North Dakota và South Dakota.
 * Mọi số liệu bang/học khu đều tính trực tiếp từ D1 qua `buildStateGuide`; phần thể chế chỉ nêu
 * luật lương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const wisconsin = buildStateGuide({
  code: "WI",
  slug: "wisconsin-teacher-salary-guide",
  stateSlug: "wisconsin",
  name: "Wisconsin",
  title: "Wisconsin teacher salary guide: Act 10 compensation models, WRS pension and metro pay",
  description:
    "How Wisconsin teacher pay works across 420+ school districts: post-Act 10 employee handbooks vs. step grids, operating referendums, Wisconsin Retirement System (WRS) and live district medians.",
  summary:
    "Wisconsin’s 420+ districts, post-Act 10 compensation handbooks, operating referendums and WRS.",
  related: [
    "minnesota-teacher-salary-guide",
    "illinois-teacher-salary-guide",
    "michigan-teacher-salary-guide",
    "iowa-teacher-salary-guide",
  ],
  lede: "Wisconsin operates more than 420 public school districts under a post-Act 10 compensation landscape where traditional collective bargaining is limited to CPI-capped base wages and detailed pay progression lives in local board employee handbooks. As a result, comparing Wisconsin districts requires reading each district’s handbook compensation model—from classic step-and-lane grids to career-level “micro-credential” or flat-increment models—alongside Wisconsin’s well-funded WRS pension.",
  structureHeading: "How Wisconsin teacher salary schedules are structured",
  structureBody: html`<p>Following Wisconsin’s 2011 Act 10 law, individual school boards gained broad
discretion to design their own teacher compensation structures inside annual employee handbooks:</p>
<ul>
<li><strong>Diverse local models (step grids vs. career levels):</strong> While many Wisconsin
districts (such as Milwaukee Public Schools and Madison Metropolitan) maintain recognizable step-and-lane
grids, dozens of suburban and rural districts switched to simplified <em>career-level</em> or
<em>flat-step</em> models where teachers earn annual base increments plus fixed dollar raises for
completing a master’s degree, graduate credits or district professional-development modules.</li>
<li><strong>CPI-capped base-wage bargaining:</strong> Where a local teachers’ union remains certified,
formal bargaining is limited by statute to total base wages up to the Consumer Price Index (CPI)
inflation cap; districts may still grant supplemental raises, lane awards or market adjustments
unilaterally through board handbook updates.</li>
<li><strong>Voter-approved operating referendums:</strong> Because Wisconsin imposes strict state
revenue limits on school districts, local operating referendums have become the primary engine behind
above-inflation teacher pay raises and retention packages.</li>
<li><strong>190-day typical contract:</strong> Most Wisconsin classroom teacher contracts run around
188 to 192 work days per school year.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Wisconsin",
  regionalBody: html`<p>Metropolitan competition, local referendum passage and interstate borders drive
Wisconsin’s salary spread:</p>
<ul>
<li><strong>Madison &amp; Milwaukee Suburbs (Madison Metro / MMSD, Verona, Sun Prairie, Middleton-Cross Plains, Elmbrook, Mequon-Thiensville, Whitefish Bay, Wauwatosa, Milwaukee Public Schools / MPS):</strong>
Dane County and suburban Milwaukee districts lead Wisconsin in mid-career and top-of-scale pay, often
pairing strong base schedules with high employer health-insurance contributions.</li>
<li><strong>Fox Valley, Green Bay &amp; Western Border (Appleton, Green Bay, Eau Claire, La Crosse, Hudson):</strong>
Western border districts like Hudson and River Falls compete directly with Twin Cities Minnesota
districts across the St. Croix River, keeping starting and master’s-level pay competitive.</li>
<li><strong>Northern &amp; Rural Wisconsin:</strong> Smaller rural districts generally post lower
top-of-scale ceilings, though affordable housing and strong WRS pension benefits remain key retention
draws.</li>
</ul>`,
  benefitsHeading: "Wisconsin Retirement System (WRS), Social Security and health benefits",
  benefitsBody: html`<p>Wisconsin public school teachers participate in <strong>Social
Security</strong> and the <strong>Wisconsin Retirement System (WRS)</strong>, widely regarded as one of
the strongest, best-funded public pension systems in the United States. WRS uses a hybrid risk-sharing
structure where employee and employer contribution rates adjust equally each year based on investment
performance (five-year vesting for post-2011 hires) and post-retirement dividends reflect actual fund
returns. Health insurance plans and employee premium shares are set locally in each district’s
handbook (many districts pair high-deductible plans with substantial employer HSA deposits).</p>`,
  tips: html`<ul>
<li><strong>Read the employee handbook’s advancement rules, not just the hiring table:</strong> In
post-Act 10 Wisconsin, a district’s starting-pay table may not show how reliably teachers advance
each year—ask whether step/level movement is budgeted annually.</li>
<li><strong>Check local operating referendum history:</strong> Districts whose voters recently passed
recurring operating referendums have far stronger budget stability for multi-year raises.</li>
<li><strong>Compare Dane/Milwaukee suburbs on health HSA deposits:</strong> Employer HSA contributions
and premium shares vary widely across Wisconsin handbooks and materially change net pay.</li>
</ul>`,
});

const louisiana = buildStateGuide({
  code: "LA",
  slug: "louisiana-teacher-salary-guide",
  stateSlug: "louisiana",
  name: "Louisiana",
  title: "Louisiana teacher salary guide: 69 parish districts, MFP funding and TRSL",
  description:
    "How Louisiana teacher salary schedules work across 69 parish and city school systems: local sales-tax supplements, Act 1 effectiveness pay rules, non-Social-Security TRSL pension and live medians.",
  summary:
    "Louisiana’s 69 parish & city school systems, local sales-tax supplements and non-Social-Security TRSL.",
  related: [
    "texas-teacher-salary-guide",
    "arkansas-teacher-salary-guide",
    "mississippi-teacher-salary-guide",
    "teacher-pension-and-social-security-by-state",
  ],
  lede: "Louisiana organizes public K-12 education into 69 parish-wide and independent city school systems (plus New Orleans’s predominantly public-charter network). Because local parish sales and property taxes supplement Louisiana’s Minimum Foundation Program (MFP) state funding—and because Louisiana teachers participate in a non-Social-Security pension system (TRSL)—comparing parish schedules requires looking closely at both recurring local tax stipends and net paycheck deductions.",
  structureHeading: "How Louisiana teacher salary schedules are structured",
  structureBody: html`<p>Under Louisiana Revised Statutes (including Act 1 of 2012, La. R.S. 17:418),
each parish or city school board adopts its own salary schedule based on three statutory pillars—
effectiveness, demand and experience:</p>
<ul>
<li><strong>Degree lanes through Specialist and Doctorate:</strong> Most Louisiana parish grids
include five classic degree columns—<strong>Bachelor’s</strong>, <strong>Master’s</strong>,
<strong>Master’s + 30</strong>, <strong>Education Specialist (EdS)</strong> and
<strong>Doctorate</strong>—paired with 20 to 25+ experience steps.</li>
<li><strong>Base grid plus recurring local sales-tax stipends:</strong> A signature quirk of Louisiana
school finance is the voter-approved dedicated teacher sales-tax supplement (often called “sales tax
checks” or “13th/14th checks”). Some parishes fold their estimated sales-tax revenue directly into the
printed salary schedule, while others pay quarterly or semi-annual sales-tax checks separately outside
the base table. Always ask whether sales-tax distributions are inside or outside the published grid!</li>
<li><strong>State legislative stipends vs. permanent base raises:</strong> Louisiana lawmakers
periodically fund statewide annual teacher stipends (such as recent recurring legislative stipends
and differentiated-compensation grants for critical-shortage subjects) alongside permanent MFP base
raises—check whether a recent increase is permanent base pay or an annual stipend.</li>
<li><strong>180- to 185-day standard contracts:</strong> Most Louisiana classroom teacher contracts run
roughly 180–185 work days per school year.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Louisiana’s 69 parishes",
  regionalBody: html`<p>Industrial, petrochemical and metro sales-tax bases create large pay spreads
across neighboring parishes:</p>
<ul>
<li><strong>Baton Rouge &amp; River Parishes (East Baton Rouge, Ascension, Livingston, Zachary, Central, St. Charles, St. James, Iberville):</strong>
Industrial corridors along the Mississippi River and independent city districts like Zachary and
Central frequently lead Louisiana in combined base pay plus recurring local sales-tax supplements.</li>
<li><strong>Greater New Orleans &amp; Northshore (Jefferson Parish, St. Tammany Parish, St. Bernard, Orleans charter networks):</strong>
Suburban parishes around New Orleans maintain structured step-and-lane tables (while Orleans Parish
operates an all-charter model where each charter management organization sets its own pay grid).</li>
<li><strong>Acadiana, North &amp; Southwest Louisiana (Lafayette, Calcasieu, Caddo, Bossier, Ouachita, Monroe):</strong>
Regional metro parishes compete with neighboring Texas districts along the I-10 and I-20 corridors,
offering lower housing costs than South Louisiana metros.</li>
</ul>`,
  benefitsHeading: "TRSL (non-Social-Security) retirement and health benefits",
  benefitsBody: html`<p>Louisiana public school teachers belong to the <strong>Teachers’ Retirement
System of Louisiana (TRSL)</strong> and <strong>do not participate in Social Security</strong>
(teachers pay Medicare tax, not the 6.2% OASDI Social Security tax). TRSL is a defined-benefit pension
plan with five-year vesting and hire-date tiers (teachers hired since July 2015 have distinct
retirement-age and final-average-compensation rules). Health insurance is provided either through the
statewide Office of Group Benefits (OGB) or self-funded parish health plans, with employer premium
contributions varying meaningfully by parish.</p>`,
  tips: html`<ul>
<li><strong>Always ask about separate parish sales-tax checks:</strong> In several Louisiana parishes,
recurring sales-tax distributions paid separately from the printed grid add thousands of dollars per
year to real income.</li>
<li><strong>Distinguish permanent base pay from annual legislative stipends:</strong> Permanent base
raises flow into your TRSL pension final average compensation, whereas certain one-time or non-base
stipends may not—confirm pensionability with HR.</li>
<li><strong>Factor in non-Social-Security TRSL when comparing against Texas or Arkansas:</strong> Note
that Arkansas participates in Social Security while both Louisiana and most Texas districts do not.</li>
</ul>`,
});

const nebraska = buildStateGuide({
  code: "NE",
  slug: "nebraska-teacher-salary-guide",
  stateSlug: "nebraska",
  name: "Nebraska",
  title: "Nebraska teacher salary guide: CIR comparability bargaining, Omaha/Lincoln and NPERS",
  description:
    "How Nebraska teacher salary schedules work across 244 school districts: index salary grids, CIR comparability array bargaining, Omaha/Lincoln metro pay, NPERS/OSERS pensions and live medians.",
  summary:
    "Nebraska’s index-based step grids, CIR peer-array bargaining, Omaha/Lincoln pay and NPERS/OSERS.",
  related: [
    "iowa-teacher-salary-guide",
    "kansas-teacher-salary-guide",
    "south-dakota-teacher-salary-guide",
    "colorado-teacher-salary-guide",
  ],
  lede: "Nebraska operates 244 public school districts governed by one of the most structured public-sector bargaining systems in the Great Plains: the Commission of Industrial Relations (CIR), which benchmarks district wages and benefits against statistically comparable peer districts. That peer-array system produces remarkably consistent, transparent index salary schedules across urban and rural Nebraska.",
  structureHeading: "How Nebraska teacher salary schedules are structured",
  structureBody: html`<p>Under Nebraska’s Industrial Relations Act, local boards of education and
recognized teacher associations (affiliated primarily with NSEA) negotiate base salaries and total
compensation packages anchored to peer-district comparability:</p>
<ul>
<li><strong>Classic index-multiplier grids:</strong> Nearly every Nebraska school district uses a
<em>base-index</em> matrix (typically 4% × 4% or 4.5% × 4.5% increments from a BA Step 1 base of
1.000), spanning <strong>BA</strong>, <strong>BA+9</strong>, <strong>BA+18</strong>,
<strong>BA+27</strong>, <strong>BA+36/MA</strong>, <strong>MA+9</strong>, <strong>MA+18</strong>,
<strong>MA+27</strong> and <strong>MA+36/Doctorate</strong>. Because every cell is a fixed multiple of
the base, raising BA Step 1 raises veteran cells proportionately.</li>
<li><strong>CIR comparability arrays:</strong> If local negotiations deadlock, the CIR resolves
disputes by placing the district’s total compensation (salary plus employer-paid health insurance)
near the midpoint of an array of similarly sized peer districts—preventing extreme outliers and
keeping benefits strong even in smaller rural districts.</li>
<li><strong>High employer health-insurance contributions:</strong> A hallmark of Nebraska teacher
contracts is strong employer-paid health insurance (widely administered through the Educators Health
Alliance / EHA), with many rural and suburban districts covering 80%–100% of single—and often a large
share of family—coverage.</li>
<li><strong>185- to 190-day standard contracts:</strong> Most Nebraska teacher agreements cover
roughly 185–190 contract days per school year.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Nebraska",
  regionalBody: html`<p>Metro enrollment and interstate border competition define Nebraska’s pay
landscape:</p>
<ul>
<li><strong>Omaha Metro (Omaha Public Schools / OPS, Millard, Elkhorn, Papillion La Vista, Westside, Gretna, Bellevue, Bennington):</strong>
Eastern Nebraska’s fast-growing Omaha suburbs and OPS maintain strong starting salaries, deep graduate
credit lanes and competitive extra-duty schedules, competing directly with Council Bluffs, Iowa across
the Missouri River.</li>
<li><strong>Lincoln &amp; Tri-Cities (Lincoln Public Schools / LPS, Grand Island, Kearney, Hastings):</strong>
Lincoln and central Nebraska hub districts pair solid index grids with strong EHA health benefits and
moderate living costs.</li>
<li><strong>Western &amp; Rural Nebraska (Scottsbluff, North Platte, Columbus, Norfolk, rural K-12 districts):</strong>
Smaller rural districts maintain surprisingly competitive total compensation thanks to CIR peer
benchmarking and generous employer-paid family health insurance.</li>
</ul>`,
  benefitsHeading: "NPERS & Omaha OSERS pensions, Social Security and EHA health plans",
  benefitsBody: html`<p>Nebraska public school teachers participate in both <strong>Social
Security</strong> and a defined-benefit pension: nearly all districts belong to the <strong>Nebraska
Public Employees Retirement Systems (NPERS) School Plan</strong> (five-year vesting), while Omaha
Public Schools operates the separate <strong>Omaha School Employees’ Retirement System
(OSERS)</strong> (administered by NPERS with its own statutory rules). Because Nebraska districts
frequently cover a very large share of Educators Health Alliance (EHA) family medical premiums—worth
well over ten thousand dollars a year in many contracts—always compare total compensation (salary +
health subsidy) when weighing Nebraska against neighboring Iowa, Kansas or Colorado.</p>`,
  tips: html`<ul>
<li><strong>Calculate the value of EHA family health coverage:</strong> In Nebraska, employer-paid
family health insurance often makes a district with a slightly lower printed base salary pay more in
real take-home income.</li>
<li><strong>Plan 9-credit lane jumps systematically:</strong> Nebraska’s 9-credit horizontal columns
(BA+9, BA+18, MA+9, MA+18, MA+27, MA+36) let teachers capture permanent raises much faster than states
requiring 15- or 30-credit jumps.</li>
<li><strong>Verify OSERS vs. NPERS if moving in or out of Omaha Public Schools:</strong> Check
reciprocity and vesting rules when transferring between OPS and suburban Omaha districts.</li>
</ul>`,
});

const mississippi = buildStateGuide({
  code: "MS",
  slug: "mississippi-teacher-salary-guide",
  stateSlug: "mississippi",
  name: "Mississippi",
  title: "Mississippi teacher salary guide: statutory state scale, local supplements and PERS",
  description:
    "How Mississippi teacher salary schedules work across 135+ school districts: the updated statutory Mississippi Teacher Salary Scale (Class A–AAAA), local supplements, PERS pension and live medians.",
  summary:
    "Mississippi’s statutory Class A–AAAA scale, local district supplements, PERS pension and medians.",
  related: [
    "alabama-teacher-salary-guide",
    "louisiana-teacher-salary-guide",
    "tennessee-teacher-salary-guide",
    "arkansas-teacher-salary-guide",
  ],
  lede: "Mississippi establishes a uniform statewide minimum teacher salary scale in statute (Mississippi Code § 37-19-7) across all ~135 public school districts—and enacted its largest teacher pay raise in decades in 2022, lifting starting and career floors statewide. Comparing Mississippi districts means looking at the local property-tax supplements wealthier suburban and coastal districts add on top of the state scale.",
  structureHeading: "How Mississippi teacher salary schedules are structured",
  structureBody: html`<p>Every Mississippi school district starts from the statutory four-lane
Mississippi Teacher Salary Scale and optionally adds a local board supplement:</p>
<ul>
<li><strong>Four statutory license classes (A, AA, AAA, AAAA):</strong> Mississippi organizes columns by
educator license class rather than credit-hour increments: <strong>Class A</strong> (Bachelor’s
degree), <strong>Class AA</strong> (Master’s degree), <strong>Class AAA</strong> (Education Specialist
/ EdS) and <strong>Class AAAA</strong> (Doctorate).</li>
<li><strong>35-year statutory step ladder:</strong> Mississippi’s state scale runs continuously from
Year 0 through Year 35, with milestone step increases built into the statutory table (including a
notable jump at senior years under the updated 2022 scale).</li>
<li><strong>187-day standard contract:</strong> Statutory Mississippi classroom teacher pay is based
on a 187-day employment contract (with pro-rata adjustments for extended contracts).</li>
<li><strong>State National Board Certification supplement:</strong> Mississippi awards one of the
strongest statutory National Board Certification supplements in the South—adding a substantial
recurring state-funded annual bonus on top of the teacher’s base salary, plus an additional bonus for
teaching in designated critical-shortage counties.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Mississippi",
  regionalBody: html`<p>Local property-tax millage bases divide Mississippi into clear above-minimum
tiers:</p>
<ul>
<li><strong>DeSoto County &amp; Memphis Border / Gulf Coast (DeSoto County, Ocean Springs, Biloxi, Gulfport, Long Beach, Pass Christian):</strong>
Fast-growing Memphis-metro suburbs and Gulf Coast municipal districts typically pay some of
Mississippi’s strongest local supplements above the state minimum scale.</li>
<li><strong>Jackson Metro Suburbs &amp; University Towns (Madison County, Rankin County, Clinton, Petal, Oxford, Tupelo, Starkville-Oktibbeha):</strong>
Suburban Central Mississippi and university-town districts combine steady local supplements with
active extra-duty and coaching stipends.</li>
<li><strong>Rural &amp; Delta Districts:</strong> Smaller rural districts often pay at or near the
state minimum scale, though qualifying teachers may access Mississippi’s Critical Teacher Shortage Act
housing, loan-repayment and extra National Board incentives.</li>
</ul>`,
  benefitsHeading: "Mississippi PERS pension, Social Security and State & School Health Plan",
  benefitsBody: html`<p>Mississippi public school teachers participate in both <strong>Social
Security</strong> and the <strong>Public Employees’ Retirement System of Mississippi (PERS)</strong>,
a defined-benefit pension plan (with eight-year vesting for Tier 4 hires since July 2007 and Tier 5
hybrid/updated provisions enacted for newly hired employees beginning in 2026). Public school
educators receive medical insurance through the statewide <strong>Mississippi State and School
Employees’ Health Insurance Plan</strong>, where the State covers 100% of the base employee-only
medical plan premium—providing a substantial guaranteed benefit across every district in the state.</p>`,
  tips: html`<ul>
<li><strong>Look closely at Mississippi’s National Board supplement:</strong> State-funded annual
National Board Certification supplements (and extra shortage-district awards) are one of the fastest
ways to raise total pay in Mississippi.</li>
<li><strong>Compare local supplements in municipal vs. county districts:</strong> Municipal districts
like Oxford, Tupelo, Clinton, Petal, Ocean Springs and Biloxi often add meaningful local supplements
above the statutory § 37-19-7 floor.</li>
<li><strong>Factor in 100% state-paid base employee-only health insurance:</strong> Include the value
of zero-premium base single coverage when comparing Mississippi net pay against neighboring states.</li>
</ul>`,
});

const northDakota = buildStateGuide({
  code: "ND",
  slug: "north-dakota-teacher-salary-guide",
  stateSlug: "north-dakota",
  name: "North Dakota",
  title: "North Dakota teacher salary guide: local bargaining, TFFR retirement and energy-hub pay",
  description:
    "How North Dakota teacher salary schedules work across 165+ school districts: negotiated step-and-lane contracts, Fargo/Bismarck/Williston pay, TFFR pension and live district medians.",
  summary:
    "North Dakota’s locally bargained grids, employer TFFR pickup rules, urban vs. western pay and medians.",
  related: [
    "minnesota-teacher-salary-guide",
    "south-dakota-teacher-salary-guide",
    "montana-teacher-salary-guide",
    "teacher-starting-salary",
  ],
  lede: "North Dakota operates more than 165 public school districts ranging from rapidly growing eastern hubs like Fargo and West Fargo to western energy-region districts around Williston and Dickinson. With local collective bargaining, low flat/progressive state income tax rates and widespread employer pickups of teacher retirement contributions, North Dakota schedules often deliver stronger net pay than headline figures suggest.",
  structureHeading: "How North Dakota teacher salary schedules are structured",
  structureBody: html`<p>Under North Dakota Century Code Chapter 15.1-16, local school boards and
recognized teacher representative organizations (primarily North Dakota United) negotiate master
contracts every one to two years:</p>
<ul>
<li><strong>Fine-grained credit columns:</strong> Most North Dakota districts publish multi-lane grids
stepping in 8-, 12- or 16-semester-hour increments—such as <strong>BS</strong>, <strong>BS+8/16</strong>,
<strong>BS+24/32</strong>, <strong>MS</strong>, <strong>MS+16</strong>, <strong>MS+32/45</strong> and
<strong>Doctorate</strong>—rewarding continuous graduate coursework.</li>
<li><strong>Employer TFFR retirement pickup (Model 1 vs. Model 2):</strong> Many North Dakota
districts pay part or all of the employee’s statutory Teachers’ Fund for Retirement (TFFR)
contribution on top of the printed salary schedule (or list both “without TFFR” and “with TFFR”
columns). Always check the retirement-pickup model in the negotiated agreement before comparing two
North Dakota tables!</li>
<li><strong>182- to 187-day standard contracts:</strong> Standard North Dakota classroom teacher
agreements typically span 182 to 187 contract days per school year.</li>
<li><strong>Full credit-transfer competition:</strong> To recruit educators in tight regional labor
markets, many North Dakota districts allow generous incoming step placement for prior verified
teaching experience.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across North Dakota",
  regionalBody: html`<p>Urban growth along the Red River and energy-sector tax wealth in the west shape
North Dakota’s regional tiers:</p>
<ul>
<li><strong>Eastern Metro Hubs (Fargo, West Fargo, Grand Forks):</strong> Fargo and West Fargo compete
directly with Moorhead, Minnesota across the Red River, maintaining deep multi-lane ladders, high
top-of-scale pay and strong benefit packages.</li>
<li><strong>Central &amp; Western Hubs (Bismarck, Mandan, Minot, Williston, Dickinson):</strong>
Energy-basin districts (especially Williston and Dickinson) and state-capital hubs offer strong
starting salaries and recruiting stipends to attract teachers to western North Dakota.</li>
<li><strong>Rural Districts:</strong> Small rural districts often pair lower local housing costs with
high employer health-insurance contributions and full employee TFFR contribution pickups.</li>
</ul>`,
  benefitsHeading: "TFFR pension, Social Security and low state income taxes",
  benefitsBody: html`<p>North Dakota public school teachers participate in both <strong>Social
Security</strong> and the <strong>North Dakota Teachers’ Fund for Retirement (TFFR)</strong>, a
defined-benefit pension plan with five-year vesting for Tier 2 members. North Dakota levies some of
the lowest state personal income tax rates among income-tax states, and many districts cover 80%–100%
of employee-only medical premiums (and substantial family shares) through local negotiated benefit
packages.</p>`,
  tips: html`<ul>
<li><strong>Check whether the printed schedule includes or excludes employer TFFR pickup:</strong> A
district paying the full employee TFFR share on top of the grid effectively adds over 10% in real
pre-tax value compared with a table where the teacher pays it out of pocket.</li>
<li><strong>Compare Fargo/West Fargo vs. Moorhead, MN after income tax:</strong> Living and working on
the North Dakota side of the Red River carries a much lower state income tax burden than Minnesota,
though Minnesota’s deep MA+45/60 lanes and 403(b) matches should also be priced in.</li>
<li><strong>Ask about rural signing bonuses and housing:</strong> Western and rural North Dakota
districts frequently offer recruitment stipends or affordable district housing for new hires.</li>
</ul>`,
});

const southDakota = buildStateGuide({
  code: "SD",
  slug: "south-dakota-teacher-salary-guide",
  stateSlug: "south-dakota",
  name: "South Dakota",
  title: "South Dakota teacher salary guide: state target salary, zero income tax and SDRS",
  description:
    "How South Dakota teacher salary schedules work across 148 school districts: statutory target teacher salary accountability, zero state income tax, Sioux Falls/Rapid City pay, SDRS and live medians.",
  summary:
    "South Dakota’s state target teacher salary formula, zero state income tax, SDRS pension and medians.",
  related: [
    "north-dakota-teacher-salary-guide",
    "nebraska-teacher-salary-guide",
    "minnesota-teacher-salary-guide",
    "wyoming-teacher-salary-guide",
  ],
  lede: "South Dakota operates 148 public school districts with zero state personal income tax and a statutory state accountability benchmark—the statewide target average teacher salary—tied directly to a dedicated half-cent state sales tax enacted in 2016 and updated minimum-salary requirements. Comparing South Dakota districts means checking how Sioux Falls and Rapid City suburbs stack up against rural districts and how SDRS retirement works.",
  structureHeading: "How South Dakota teacher salary schedules are structured",
  structureBody: html`<p>Each South Dakota school board negotiates or adopts its own local teacher
salary schedule under South Dakota Codified Laws, guided by state teacher-compensation accountability
benchmarks:</p>
<ul>
<li><strong>State target teacher salary and statutory minimum floor:</strong> Following the 2016 Blue
Ribbon Task Force reforms (and subsequent 2024 statutory minimum-salary updates), South Dakota tied
dedicated sales-tax revenue to raising average teacher compensation and established minimum starting
salary expectations monitored annually by the School Finance Accountability Board.</li>
<li><strong>Hiring grids vs. multi-step schedules:</strong> Large districts such as Sioux Falls,
Brandon Valley, Harrisburg, Rapid City and Brookings publish structured multi-lane grids (BA, BA+15,
MA, MA+15, MA+30, EdS/PhD), while several smaller rural districts publish a base hiring schedule for
incoming placement paired with annual negotiated percentage or flat-dollar raises for returning staff.</li>
<li><strong>175- to 185-day typical contracts:</strong> Standard South Dakota teacher contracts
frequently fall around 175–185 work days (with many rural districts operating four-day instructional
weeks).</li>
<li><strong>Local negotiations without binding strike authority:</strong> Local school boards and
teacher associations negotiate annually over salaries and working conditions; if negotiations reach
impasse, the board may implement its last best offer after mediation/fact-finding.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across South Dakota",
  regionalBody: html`<p>Metro expansion around Sioux Falls and Rapid City leads South Dakota’s pay
landscape:</p>
<ul>
<li><strong>Sioux Falls Metro (Sioux Falls, Brandon Valley, Harrisburg, Tea Area, Lennox):</strong>
Southeastern South Dakota’s booming metro area anchors the state’s highest mid-career and top-of-scale
schedules, competing directly with neighboring Minnesota and Iowa border districts.</li>
<li><strong>Black Hills &amp; Regional Hubs (Rapid City, Meade, Spearfish, Brookings, Watertown, Aberdeen, Pierre, Yankton):</strong>
University towns and Black Hills hubs offer steady multi-lane progression and strong community support,
with moderate housing costs outside peak resort areas.</li>
<li><strong>Rural &amp; Plains Districts:</strong> Smaller districts benefit from South Dakota’s
statutory minimum-salary floor and low local living costs, often adding signing bonuses for special
education and STEM roles.</li>
</ul>`,
  benefitsHeading: "Zero state income tax, SDRS pension and Social Security",
  benefitsBody: html`<p>South Dakota levies <strong>no state personal income tax</strong>, allowing
teachers to keep more of every dollar earned compared with bordering Minnesota, Iowa and Nebraska.
South Dakota public school teachers participate in both <strong>Social Security</strong> and the
<strong>South Dakota Retirement System (SDRS)</strong>—a well-funded, defined-benefit pension plan
with remarkably fast <strong>three-year vesting</strong> and an equal 6% employee / 6% employer
contribution rate (with Generational member rules and variable retirement accounts for hires since
July 2017). Health-insurance employer shares are negotiated locally and vary across the 148 districts.</p>`,
  tips: html`<ul>
<li><strong>Factor in zero state income tax + 3-year SDRS vesting:</strong> South Dakota’s rapid
three-year pension vesting and zero state income tax make it unusually friendly for early-career or
mobile educators.</li>
<li><strong>Distinguish hiring placement grids from returning-teacher raise tables:</strong> Some
South Dakota districts publish an initial hiring schedule only—ask HR how much returning teachers
received in base raises over the past three years.</li>
<li><strong>Compare Sioux Falls vs. Minnesota border districts on net pay:</strong> Weigh South
Dakota’s zero income tax against Minnesota’s higher top-of-scale grids and employer 403(b) matches.</li>
</ul>`,
});

export const PLAINS_GULF_STATE_GUIDES: Guide[] = [
  wisconsin,
  louisiana,
  nebraska,
  mississippi,
  northDakota,
  southDakota,
];
