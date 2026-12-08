/**
 * Nhóm 6 bài hướng dẫn lương giáo viên chuyên sâu miền Nam & Trung-Nam (D-201):
 * Kentucky, Arkansas, Alabama, West Virginia, South Carolina và Tennessee.
 * Mọi số liệu bang/học khu đều tính trực tiếp từ D1 qua `buildStateGuide`; phần thể chế chỉ nêu
 * luật lương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const kentucky = buildStateGuide({
  code: "KY",
  slug: "kentucky-teacher-salary-guide",
  stateSlug: "kentucky",
  name: "Kentucky",
  title: "Kentucky teacher salary guide: Rank I/II/III certification, county districts and KTRS",
  description:
    "How Kentucky teacher salary schedules work across all 171 public school districts: Rank III/II/I certification tiers, SEEK funding, non-Social-Security TRS Kentucky pension and live district medians.",
  summary:
    "Kentucky’s Rank I/II/III lanes, 171 county & independent districts, non-Social-Security TRS and live medians.",
  related: [
    "ohio-teacher-salary-guide",
    "tennessee-teacher-salary-guide",
    "west-virginia-teacher-salary-guide",
    "how-to-move-across-salary-lanes",
  ],
  lede: "Kentucky operates 171 public school districts—a mix of 120 county-wide school systems and 51 independent municipal districts—and every single district structures its teacher pay around Kentucky’s statutory Rank system. Understanding Kentucky teacher compensation starts with knowing how Rank III, Rank II and Rank I map to graduate credentials, and how Kentucky’s non-Social-Security pension system affects take-home pay.",
  structureHeading: "How Kentucky teacher salary schedules are structured",
  structureBody: html`<p>Under Kentucky Revised Statutes and Kentucky Department of Education rules,
district certified salary schedules follow a standardized Rank framework while allowing each local
board to set actual dollar amounts above statutory minimums:</p>
<ul>
<li><strong>The Kentucky Rank system (Rank III, Rank II, Rank I):</strong> Instead of generic BA/MA
labels alone, Kentucky tables organize columns by official teaching rank. <strong>Rank III</strong>
corresponds to a bachelor’s degree and initial teaching certificate; <strong>Rank II</strong>
corresponds to a master’s degree (or approved fifth-year program / equivalent); and <strong>Rank
I</strong> corresponds to a master’s degree plus 30 approved graduate semester hours, an Education
Specialist (EdS) degree, a doctorate, or National Board Certification (under Kentucky’s Rank I
pathway).</li>
<li><strong>Standardized 185-day minimum school term:</strong> Kentucky teacher salary tables are
typically built around a 185-day contract (170+ instructional days plus planning, professional
development and holidays), making day-for-day comparisons across all 171 districts unusually clean.</li>
<li><strong>Long experience ladders:</strong> Most Kentucky districts publish annual steps from Year
0 through Year 20 to Year 27+, though several rural districts show small step increments early on
followed by larger jumps at milestone years (such as year 4, year 10, year 15 and year 20).</li>
<li><strong>Extended-employment and extra-service schedules:</strong> Counselors, agriculture
teachers, band directors and athletic coaches earn additional compensation either through extended
contract days (paid at the teacher’s daily rate) or a separate local extra-service stipend table.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Kentucky",
  regionalBody: html`<p>Local property and occupational tax bases under Kentucky’s SEEK (Support
Education Excellence in Kentucky) formula create clear pay bands across the commonwealth:</p>
<ul>
<li><strong>Louisville and Lexington metros (Jefferson County / JCPS, Fayette County, Oldham, Bullitt, Scott):</strong>
Jefferson County Public Schools (the state’s largest district, operating under a formal collective
bargaining agreement) and Fayette County consistently sit at or near the top of Kentucky’s starting
and top-of-scale pay rankings, alongside suburban counties surrounding both metros.</li>
<li><strong>Northern Kentucky (Boone, Kenton, Campbell, Fort Thomas, Beechwood, Erlanger-Elsmere):</strong>
Districts just south of the Ohio River compete directly with Greater Cincinnati districts in Ohio,
supporting competitive schedules and strong Rank I progression.</li>
<li><strong>Central, Western and Eastern Kentucky:</strong> Independent city districts (such as
Bowling Green, Owensboro, Paducah and Elizabethtown) often outperform surrounding county averages,
while rural Appalachian and western counties rely more heavily on state SEEK allocations.</li>
</ul>`,
  benefitsHeading: "TRS Kentucky (non-Social-Security) retirement and health benefits",
  benefitsBody: html`<p>Kentucky public school teachers belong to the <strong>Teachers’ Retirement
System of the State of Kentucky (TRS)</strong> and <strong>do not participate in Social
Security</strong> (teachers pay Medicare tax, not the 6.2% OASDI Social Security payroll tax).
Because TRS replaces Social Security, employee contribution rates are substantially higher than in
Social-Security states, and benefit formulas depend on hire date (including the foundational benefit
and supplemental benefit structure enacted for hires starting in 2022 under HB 258). Teachers receive
statewide health insurance through the Kentucky Employees’ Health Plan (KEHP), giving educators
consistent plan options across all 171 districts.</p>`,
  tips: html`<ul>
<li><strong>Map your path to Rank I early:</strong> Reaching Rank I—either through 30 post-master’s
graduate credits, an EdS or National Board Certification—creates the largest permanent jump on nearly
every Kentucky salary table.</li>
<li><strong>Check contract days if comparing across state lines:</strong> Kentucky’s standard 185-day
contract is shorter than many neighboring southern districts’ 190- to 200-day contracts, which raises
Kentucky’s effective daily rate.</li>
<li><strong>Verify TRS tier rules if transferring in:</strong> Out-of-state teachers moving into
Kentucky should confirm how prior service purchase and non-Social-Security TRS contributions affect
both current net pay and future retirement benefits.</li>
</ul>`,
});

const arkansas = buildStateGuide({
  code: "AR",
  slug: "arkansas-teacher-salary-guide",
  stateSlug: "arkansas",
  name: "Arkansas",
  title: "Arkansas teacher salary guide: LEARNS Act floor, district schedules and ATRS",
  description:
    "How Arkansas teacher pay works across 230+ school districts: the LEARNS Act starting-pay floor, compressed schedules vs. local step ladders, Northwest Arkansas pay and ATRS retirement.",
  summary:
    "Arkansas’s LEARNS Act starting-pay floor, local district step ladders, ATRS retirement and live medians.",
  related: [
    "oklahoma-teacher-salary-guide",
    "texas-teacher-salary-guide",
    "tennessee-teacher-salary-guide",
    "teacher-starting-salary",
  ],
  lede: "Arkansas transformed its public teacher pay landscape through the 2023 LEARNS Act, which raised the statewide minimum starting salary sharply while repealing the old statutory multi-step minimum schedule. As a result, comparing Arkansas’s 230+ school districts now requires inspecting whether a district preserved a full experience-and-degree ladder above the state floor or compressed early steps near the minimum.",
  structureHeading: "How Arkansas teacher salary schedules are structured",
  structureBody: html`<p>Understanding an Arkansas district’s published schedule requires seeing how
local boards responded to the shift from a statewide step-and-lane minimum table to a single minimum
starting salary floor:</p>
<ul>
<li><strong>Statutory starting floor with local discretion above it:</strong> The LEARNS Act set a
uniform statewide minimum starting salary for licensed teachers and provided state transition funding
for raises, while giving individual school boards authority over how to structure experience steps
and master’s-degree lanes above that base.</li>
<li><strong>Compression in smaller rural districts vs. full ladders in metros:</strong> In many
smaller rural districts, raising Step 0 up to the new state floor compressed the gap between first-year
and mid-career teachers—sometimes leaving the first 5 to 10 steps clustered closely together. Larger
suburban and regional districts generally preserved distinct annual step increments and BA, BA+15,
MA, MA+15 and MA+30/EdS columns above the floor.</li>
<li><strong>190-day standard contract:</strong> Arkansas teacher contracts are commonly built around
a 190-day school year (with extended contracts for agriculture, band, athletics and counselors paid
pro rata or via stipend schedules).</li>
<li><strong>Merit Teacher Incentive Fund and shortage bonuses:</strong> Alongside local base
schedules, Arkansas operates state-funded merit and high-needs incentive awards for teachers who
demonstrate strong student growth, mentor new educators or serve in designated shortage subjects and
geographic areas.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Arkansas",
  regionalBody: html`<p>Economic growth and local millage wealth divide Arkansas into clear regional
pay markets:</p>
<ul>
<li><strong>Northwest Arkansas (Bentonville, Rogers, Springdale, Fayetteville):</strong> Anchored by
rapid population growth and strong local property tax bases, Northwest Arkansas districts maintain
some of the highest mid-career and top-of-scale salaries in the state, with full multi-lane ladders
and competitive coaching stipends.</li>
<li><strong>Central Arkansas (Little Rock, Pulaski County Special, Bryant, Cabot, Conway, North Little Rock):</strong>
The Little Rock metro forms Arkansas’s second major recruiting hub, offering steady step-and-lane
progression and accessible urban/suburban living costs.</li>
<li><strong>Northeast, River Valley and Delta districts:</strong> Regional hubs such as Jonesboro,
Fort Smith and Texarkana compete with neighboring Missouri, Oklahoma and Texas districts, while
smaller rural districts rely heavily on state foundation funding and the LEARNS minimum floor.</li>
</ul>`,
  benefitsHeading: "ATRS retirement, Social Security and health benefits",
  benefitsBody: html`<p>Arkansas public school teachers participate in both <strong>Social
Security</strong> and the <strong>Arkansas Teacher Retirement System (ATRS)</strong>, a statewide
defined-benefit pension plan with contributory and non-contributory service tiers (most current
full-time educators are in the contributory tier, with five-year vesting). Public school employees
access health coverage through the Arkansas Public School Employees (PSE) health plan managed by the
Employee Benefits Division, with each district contributing at least the state statutory minimum
monthly employer share—and wealthier suburban districts frequently adding local health-insurance
contributions on top.</p>`,
  tips: html`<ul>
<li><strong>Inspect years 5 through 15 carefully:</strong> Because the LEARNS Act lifted Step 0
faster than higher steps in many districts, two Arkansas districts with identical starting pay can
diverge sharply by Step 10.</li>
<li><strong>Check whether the district adds above the minimum health contribution:</strong> Local
employer health-insurance add-ons vary significantly between Northwest/Central Arkansas suburbs and
smaller rural districts.</li>
<li><strong>Verify how master’s credits are recognized:</strong> Since the state no longer mandates
specific master’s-lane increments, verify that the district’s published schedule rewards an MA or
MA+30 before enrolling in graduate coursework purely for a pay bump.</li>
</ul>`,
});

const alabama = buildStateGuide({
  code: "AL",
  slug: "alabama-teacher-salary-guide",
  stateSlug: "alabama",
  name: "Alabama",
  title: "Alabama teacher salary guide: State Minimum Salary Matrix, local supplements and TRS",
  description:
    "How Alabama teacher salary schedules work across 140+ city and county systems: the statutory State Minimum Salary Matrix, Rank/Degree tiers, TEAMS STEM pay, RSA TRS pension and live medians.",
  summary:
    "Alabama’s State Minimum Salary Matrix, TEAMS STEM pay track, city vs. county supplements and TRS.",
  related: [
    "georgia-teacher-salary-guide",
    "tennessee-teacher-salary-guide",
    "florida-teacher-salary-guide",
    "teacher-salary-by-state",
  ],
  lede: "Alabama’s 140+ county and independent city school systems build every teacher pay table on top of a statutory State Minimum Salary Matrix enacted by the Alabama Legislature. What separates Alabama from many neighboring states is the sharp contrast between high-supplement suburban city systems and rural county systems—plus Alabama’s dedicated TEAMS salary schedule for eligible math and science teachers.",
  structureHeading: "How Alabama teacher salary schedules are structured",
  structureBody: html`<p>Alabama public school compensation revolves around a state-mandated
foundation matrix plus optional local board supplements and specialized statutory tracks:</p>
<ul>
<li><strong>State Minimum Salary Matrix:</strong> Alabama’s statutory matrix sets minimum annual
salaries for a 187-day contract across four main degree/certification columns—<strong>Bachelor’s
(Class B)</strong>, <strong>Master’s (Class A)</strong>, <strong>Education Specialist / 6-Year
(Class AA)</strong> and <strong>Doctorate</strong>—paired with experience brackets (historically
grouped in 3-year bands on the state floor, though later legislative updates expanded senior steps
well beyond 27 years and many local systems publish annual single-year steps).</li>
<li><strong>Local supplements above the matrix:</strong> Independent city school systems and wealthier
suburban counties add substantial local property- and sales-tax supplements on top of the state
matrix, creating wide pay gaps between neighboring districts in the same metro area.</li>
<li><strong>TEAMS (Teacher Excellence and Accountability for Mathematics and Science):</strong>
Alabama offers an optional, significantly higher statutory salary schedule for qualifying middle and
high school math and science teachers who sign renewable TEAMS contracts and hold qualifying
credentials—a major recruiting tool that sits separately from the standard matrix.</li>
<li><strong>Standard 187-day teacher contract:</strong> Most Alabama classroom schedules cover 187
work days (with 9-, 10-, 11- and 12-month scales for counselors, coaches and career-tech roles).</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Alabama",
  regionalBody: html`<p>Alabama’s dual structure of independent city districts and county districts
drives the clearest local pay tiers in the Southeast:</p>
<ul>
<li><strong>Birmingham “Over the Mountain” suburbs (Mountain Brook, Vestavia Hills, Homewood, Hoover, Trussville, Pelham):</strong>
Independent suburban city systems around Jefferson and Shelby counties consistently lead Alabama in
both starting and top-of-scale teacher salaries, paying large local supplements above the state
matrix.</li>
<li><strong>Huntsville / Madison metro (Madison City, Huntsville City, Madison County):</strong> Fast
aerospace and technology job growth supports competitive teacher schedules and strong demand for
TEAMS math and science educators.</li>
<li><strong>Auburn, Tuscaloosa, Baldwin County and rural counties:</strong> University cities
(Auburn City, Tuscaloosa City) and coastal Baldwin County maintain above-matrix schedules, while many
rural county systems pay at or just above the State Minimum Salary Matrix.</li>
</ul>`,
  benefitsHeading: "RSA Teachers’ Retirement System, Social Security and PEEHIP health insurance",
  benefitsBody: html`<p>Alabama public school teachers participate in <strong>Social
Security</strong> and the <strong>Teachers’ Retirement System of Alabama (TRS)</strong>, part of the
Retirement Systems of Alabama (RSA). TRS operates as a defined-benefit pension with Tier 1 (hired
before 2013) and Tier 2 (hired in 2013 or later, with updated statutory retirement-age and benefit
provisions enacted in recent legislative sessions) rules and 10-year vesting. Health coverage across
all public school systems is provided through the statewide <strong>Public Education Employees’
Health Insurance Plan (PEEHIP)</strong>, giving teachers uniform insurance structure and low
employee-only premiums across both rural and urban districts.</p>`,
  tips: html`<ul>
<li><strong>Check TEAMS eligibility if you teach math or science:</strong> Certified 6–12 math and
science teachers can earn substantially more on Alabama’s TEAMS schedule than on the standard matrix;
ask HR about available TEAMS slots and contract renewal terms.</li>
<li><strong>Compare city vs. county systems side by side:</strong> In Alabama metros like Birmingham,
Huntsville, Auburn and Tuscaloosa, crossing a city-district boundary can mean thousands of dollars in
local salary supplements.</li>
<li><strong>Watch the Class A and Class AA jumps:</strong> Alabama’s matrix awards clear, predictable
raises for moving from Class B (Bachelor’s) to Class A (Master’s) and Class AA (Education Specialist)
certification.</li>
</ul>`,
});

const westVirginia = buildStateGuide({
  code: "WV",
  slug: "west-virginia-teacher-salary-guide",
  stateSlug: "west-virginia",
  name: "West Virginia",
  title: "West Virginia teacher salary guide: 55 county boards, state minimum and excess levies",
  description:
    "How West Virginia teacher salary schedules work across all 55 county school districts: statutory state minimum pay, county excess-levy supplements, WV TRS retirement and live district medians.",
  summary:
    "West Virginia’s 55 county districts, statutory minimum grid, local excess-levy supplements and TRS.",
  related: [
    "virginia-teacher-salary-guide",
    "ohio-teacher-salary-guide",
    "kentucky-teacher-salary-guide",
    "pennsylvania-teacher-salary-guide",
  ],
  lede: "West Virginia organizes all public K-12 education into exactly 55 county-wide school districts—one board of education per county. Every single county starts from the statutory West Virginia State Minimum Salary Schedule set in West Virginia Code § 18A-4-2, and local pay differences depend almost entirely on voter-approved county excess levies.",
  structureHeading: "How West Virginia teacher salary schedules are structured",
  structureBody: html`<p>West Virginia has one of the cleanest, most transparent statewide teacher
salary structures in the country because every county uses the exact same statutory grid framework:</p>
<ul>
<li><strong>Ten standardized education lanes:</strong> West Virginia Code § 18A-4-2 establishes uniform
columns across all 55 counties—most notably <strong>AB (Bachelor’s)</strong>, <strong>AB+15</strong>,
<strong>MA (Master’s)</strong>, <strong>MA+15</strong>, <strong>MA+30</strong>, <strong>MA+45</strong>
and <strong>Doctorate</strong> (along with legacy non-degree/3rd-class tiers). Moving across each
15-hour graduate credit column adds a predictable statewide increment plus any county supplement.</li>
<li><strong>35-year experience ladder:</strong> The state minimum schedule runs continuously from
Year 0 through Year 35, awarding annual step increases across the entire span of a full career.</li>
<li><strong>200-day employment term:</strong> West Virginia classroom teachers are employed on a
standard 200-day contract (including instructional days, preparation days, continuing education and
paid holidays), which is important to keep in mind when comparing West Virginia’s annual pay against
185-day Kentucky or 180-day Pennsylvania schedules.</li>
<li><strong>County excess-levy supplements:</strong> Counties where voters pass an excess property
tax levy layer a local dollar supplement onto every cell of the state minimum grid—some counties
publish a flat supplement while others scale the county supplement by years of experience and degree
level.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across West Virginia’s 55 counties",
  regionalBody: html`<p>Because every county shares the same statutory base, regional differences
follow voter-approved excess levies and border-state recruiting competition:</p>
<ul>
<li><strong>Eastern Panhandle (Berkeley, Jefferson, Morgan):</strong> Counties bordering Virginia and
Maryland experience rapid suburban growth tied to the Washington, D.C. metro area and use local
supplements to compete against higher-paying Loudoun, Frederick and Washington County districts just
across state lines.</li>
<li><strong>North Central &amp; Metro Kanawha Valley (Monongalia, Kanawha, Putnam, Harrison, Cabell, Ohio):</strong>
Home to West Virginia University, the state capital Charleston and major regional employers, these
counties typically maintain strong excess-levy supplements and robust extra-duty schedules.</li>
<li><strong>Southern and rural mountain counties:</strong> Counties without a large local excess levy
often sit closer to the state minimum schedule, though housing costs remain among the most affordable
in the eastern United States.</li>
</ul>`,
  benefitsHeading: "West Virginia TRS retirement, Social Security and PEIA health benefits",
  benefitsBody: html`<p>West Virginia public school teachers participate in both <strong>Social
Security</strong> and the <strong>West Virginia Teachers’ Retirement System (TRS)</strong>, a
defined-benefit pension administered by the Consolidated Public Retirement Board (with five-year
vesting and Tier I / Tier II eligibility rules based on hire date). Health insurance for school
employees is provided through the statewide <strong>Public Employees Insurance Agency (PEIA)</strong>.
Because PEIA premiums and out-of-pocket tiers are set statewide and adjusted periodically by the
PEIA Finance Board, teachers comparing West Virginia with Virginia, Maryland or Ohio should review
current PEIA family premiums alongside base pay and local housing costs.</p>`,
  tips: html`<ul>
<li><strong>Check the county’s excess-levy renewal status:</strong> Local salary supplements in West
Virginia depend on voter-approved five-year excess levies; verify how much of a county’s published
table comes from the state minimum versus local levy funding.</li>
<li><strong>Leverage the MA+15, MA+30 and MA+45 lanes:</strong> West Virginia is one of the few
southern/Appalachian states with standardized statewide credit lanes all the way to MA+45, rewarding
continued graduate coursework across all 55 counties.</li>
<li><strong>Compare 200-day contracts on a daily-rate basis:</strong> When evaluating an Eastern
Panhandle county against neighboring Virginia or Maryland districts, divide annual pay by contract
days to compare true daily compensation.</li>
</ul>`,
});

const southCarolina = buildStateGuide({
  code: "SC",
  slug: "south-carolina-teacher-salary-guide",
  stateSlug: "south-carolina",
  name: "South Carolina",
  title: "South Carolina teacher salary guide: state minimum schedule, PEBA/SCRS and metro pay",
  description:
    "How South Carolina teacher salary schedules work across 70+ school districts: the statutory State Minimum Salary Schedule, BA to PhD lanes, coastal vs. Upstate pay, SCRS pension and live medians.",
  summary:
    "South Carolina’s State Minimum Salary Schedule, 5 degree tiers, coastal & Upstate districts and SCRS.",
  related: [
    "north-carolina-teacher-salary-guide",
    "georgia-teacher-salary-guide",
    "virginia-teacher-salary-guide",
    "teacher-salary-by-state",
  ],
  lede: "South Carolina organizes public K-12 schools into roughly 73 county-wide and sub-county districts, every one of which builds its teacher table on top of the statutory South Carolina State Minimum Salary Schedule. Unlike neighboring North Carolina—where the state scale sets most of the pay—South Carolina districts have wide latitude to add local property-tax supplements, producing sharp pay differences between coastal metros, the Upstate, the Midlands and rural counties.",
  structureHeading: "How South Carolina teacher salary schedules are structured",
  structureBody: html`<p>The South Carolina General Assembly updates the statewide minimum schedule
each budget cycle through the annual Appropriations Act, establishing a common structure used across
the state:</p>
<ul>
<li><strong>Five standardized degree columns:</strong> South Carolina’s statutory schedule uses five
clear certification lanes: <strong>Bachelor’s (Class III)</strong>, <strong>Bachelor’s + 18 graduate
hours (Class II)</strong>, <strong>Master’s (Class I)</strong>, <strong>Master’s + 30 graduate hours
(Class I-M+30)</strong> and <strong>Doctorate (Class VIII)</strong>. Unlike North Carolina, South
Carolina continues to pay distinct state-funded and locally supplemented master’s and MA+30 lanes for
all teachers.</li>
<li><strong>Extended step ladder through 28+ years:</strong> Recent South Carolina budget acts expanded
the statutory minimum schedule beyond its historic 23-year cap to 28 years of experience, and many
suburban districts publish steps reaching year 28 or 30 so senior teachers keep advancing.</li>
<li><strong>190-day standard teacher contract:</strong> South Carolina classroom teacher salaries are
based on a 190-day annual contract (180 instructional days plus 10 in-service/planning days).</li>
<li><strong>Non-collective-bargaining local adoption:</strong> South Carolina does not have formal
public-sector collective bargaining for teachers; each local school board sets its salary schedule
above the state minimum annually through its local budget process.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across South Carolina",
  regionalBody: html`<p>Rapid population growth along the coast and in the Charlotte and Greenville
corridors drives substantial local supplements above South Carolina’s state minimum:</p>
<ul>
<li><strong>Lowcountry &amp; Coast (Charleston County, Beaufort County, Dorchester Two, Berkeley, Horry):</strong>
High tourism and residential property tax bases allow coastal districts—especially Charleston and
Beaufort—to pay some of the highest starting and top-of-scale salaries in South Carolina, helping
offset elevated coastal housing costs.</li>
<li><strong>Charlotte border &amp; Upstate (Fort Mill, Clover, York, Rock Hill, Greenville County, Spartanburg districts):</strong>
Fort Mill and neighboring York County districts compete directly with Charlotte-Mecklenburg across
the North Carolina border, pairing strong base schedules with South Carolina’s master’s-degree lanes
(a notable advantage for teachers holding a master’s degree compared with North Carolina’s post-2014
master’s-pay restriction).</li>
<li><strong>Midlands (Lexington-Richland 5, Lexington One, Richland Two, Richland One) and rural Pee Dee:</strong>
Suburban Columbia districts offer competitive mid-career ladders, while rural counties rely more
heavily on the state minimum schedule and rural teacher recruitment incentives.</li>
</ul>`,
  benefitsHeading: "SCRS retirement, Social Security and PEBA State Health Plan",
  benefitsBody: html`<p>South Carolina public school teachers participate in <strong>Social
Security</strong> and choose between two plans administered by the <strong>South Carolina Public
Employee Benefit Authority (PEBA)</strong>: the <strong>South Carolina Retirement System
(SCRS)</strong>, a traditional defined-benefit pension (with Class Two and Class Three vesting and
retirement-age rules depending on hire date), or the <strong>State Optional Retirement Program
(State ORP)</strong>, a portable defined-contribution plan. School districts also participate in the
statewide <strong>PEBA State Health Plan</strong>, providing consistent medical plan design and
competitive employee-only premiums across the state.</p>`,
  tips: html`<ul>
<li><strong>Compare master’s pay across the NC/SC border:</strong> Teachers with a master’s degree
working near Charlotte or the Piedmont often earn significantly more in South Carolina districts
(such as Fort Mill or Clover) because South Carolina pays a full Master’s and MA+30 lane for new
hires.</li>
<li><strong>Verify how your district funds steps past Year 23:</strong> While the state extended the
minimum grid to 28 years, check your target district’s actual published steps and longevity rows.</li>
<li><strong>Ask about National Board and critical-needs stipends:</strong> South Carolina offers
state-level support and local district supplements for National Board Certification and rural or
hard-to-staff subject areas.</li>
</ul>`,
});

const tennessee = buildStateGuide({
  code: "TN",
  slug: "tennessee-teacher-salary-guide",
  stateSlug: "tennessee",
  name: "Tennessee",
  title: "Tennessee teacher salary guide: state floor, no income tax, TISA and TCRS hybrid",
  description:
    "How Tennessee teacher salary schedules work across 140+ districts: statutory minimum salary increases, no state income tax, Nashville/Knoxville/Memphis metro pay, TCRS hybrid pension and live medians.",
  summary:
    "Tennessee’s rising state minimum floor, zero state income tax, TCRS hybrid pension and live medians.",
  related: [
    "kentucky-teacher-salary-guide",
    "georgia-teacher-salary-guide",
    "north-carolina-teacher-salary-guide",
    "alabama-teacher-salary-guide",
  ],
  lede: "Tennessee combines more than 140 county, municipal and special school districts with a rising statutory minimum starting salary and zero state personal income tax. Because local county and municipal property and sales taxes fund large supplements on top of Tennessee’s TISA (Tennessee Investment in Student Achievement) formula, pay varies widely between Greater Nashville, East Tennessee suburbs and rural counties.",
  structureHeading: "How Tennessee teacher salary schedules are structured",
  structureBody: html`<p>Every Tennessee school board adopts its own certified salary schedule,
subject to statutory minimum salary targets enacted by the Tennessee General Assembly:</p>
<ul>
<li><strong>Multi-year statutory starting-salary floor:</strong> Under the Teachers’ Paycheck
Protection Act / statutory minimum salary legislation, Tennessee enacted phased annual increases to
the statewide minimum starting salary for licensed teachers, lifting entry pay across rural and
mid-sized counties while prompting suburban districts to adjust their entire grids upward.</li>
<li><strong>Degree lanes through EdS and Doctorate:</strong> Most Tennessee schedules include five
classic education columns—<strong>Bachelor’s</strong>, <strong>Master’s</strong>, <strong>Master’s +
30 (or MA+45)</strong>, <strong>Education Specialist (EdS)</strong> and <strong>Doctorate</strong>—
providing clear mid-career earnings steps for graduate study.</li>
<li><strong>200-day standard contract:</strong> Like West Virginia, Tennessee teacher schedules are
standardly written for a 200-day contract (including 180 instructional days, in-service/planning
days and paid vacation/holiday days built into the 200-day statutory term).</li>
<li><strong>Collaborative conferencing:</strong> Under Tennessee’s Professional Educators
Collaborative Conferencing Act (PECCA), local boards and educator panels may confer on salaries,
grievance procedures, insurance and leave policies, while final salary adoption rests with the local
board and county/city funding body.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Tennessee",
  regionalBody: html`<p>Rapid metropolitan growth and municipal school-district spin-offs shape
Tennessee’s regional salary tiers:</p>
<ul>
<li><strong>Greater Nashville / Middle Tennessee (Metro Nashville Public Schools / MNPS, Williamson County, Franklin SSD, Rutherford, Sumner, Wilson):</strong>
Middle Tennessee leads the state in starting and top-of-scale pay, driven by rapid population growth,
strong sales and property tax collections and tight competition for teachers across Davidson and
Williamson counties.</li>
<li><strong>Memphis &amp; Shelby County suburbs (Memphis-Shelby County Schools / MSCS, Germantown, Collierville, Bartlett, Arlington, Lakeland, Millington):</strong>
Independent municipal districts in suburban Shelby County and MSCS offer competitive starting pay and
structured step-and-lane ladders alongside lower housing costs than Nashville.</li>
<li><strong>East Tennessee and Chattanooga (Knox County, Oak Ridge, Maryville, Alcoa, Hamilton County, Kingsport, Johnson City):</strong>
Independent municipal systems such as Oak Ridge, Maryville and Alcoa consistently rank near the top
of East Tennessee teacher pay, competing directly with larger county systems like Knox and Hamilton.</li>
</ul>`,
  benefitsHeading: "Zero state income tax, TCRS Hybrid retirement and health benefits",
  benefitsBody: html`<p>Tennessee levies <strong>no state personal income tax</strong> on wages,
allowing teachers to keep a larger share of gross pay than in bordering states like Georgia, North
Carolina or Kentucky. Tennessee public school teachers participate in <strong>Social Security</strong>
and the <strong>Tennessee Consolidated Retirement System (TCRS)</strong>. Teachers hired since July
2014 belong to the <strong>TCRS Hybrid Plan</strong>, which automatically combines a defined-benefit
pension (with five-year vesting) with a 401(k) defined-contribution account receiving mandatory
employer contributions on top of employee deferrals. Most districts participate in the statewide
Tennessee State Group Insurance Program (ParTNers for Health), though each local board sets how
much of the employee and family premium the district subsidizes.</p>`,
  tips: html`<ul>
<li><strong>Factor in zero state income tax when comparing border offers:</strong> Teachers moving
from Georgia, Virginia, North Carolina or Kentucky keep an extra 3%–5%+ of taxable pay in Tennessee,
though local sales taxes and metro Nashville housing costs should also be weighed.</li>
<li><strong>Check municipal city systems vs. surrounding county districts:</strong> In Tennessee,
city and special school districts (such as Maryville, Oak Ridge, Franklin SSD, Germantown and
Collierville) frequently post higher schedules than surrounding county boards.</li>
<li><strong>Understand the TCRS Hybrid 401(k) employer contribution:</strong> Include the automatic
employer contribution to the TCRS 401(k) plan when calculating your true total compensation package.</li>
</ul>`,
});

export const SOUTH_STATE_GUIDES: Guide[] = [
  kentucky,
  arkansas,
  alabama,
  westVirginia,
  southCarolina,
  tennessee,
];
