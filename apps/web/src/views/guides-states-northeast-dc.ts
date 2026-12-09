/**
 * Nhóm 7 bài hướng dẫn lương giáo viên chuyên sâu vùng Đông Bắc, Đại Tây Dương, D.C. & Hawaii (D-204):
 * District of Columbia, Rhode Island, Delaware, Maine, New Hampshire, Vermont và Hawaii.
 * Mọi số liệu bang/học khu đều tính trực tiếp từ D1 qua `buildStateGuide`; phần thể chế chỉ nêu
 * luật lương, đàm phán và hưu trí thực tế của từng địa phương.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const districtOfColumbia = buildStateGuide({
  code: "DC",
  slug: "district-of-columbia-teacher-salary-guide",
  stateSlug: "district-of-columbia",
  name: "District of Columbia",
  title: "Washington, D.C. (DCPS) teacher salary guide: WTU pay scale, IMPACT bonuses and TRP",
  description:
    "How Washington, D.C. (DCPS) teacher pay works: the Washington Teachers’ Union (WTU) step-and-lane scale, IMPACT performance bonuses, non-Social-Security DC Teachers’ Retirement Plan and live data.",
  summary:
    "DCPS’s WTU collective bargaining scale, IMPACT performance bonuses and DC Teachers’ Retirement Plan.",
  related: [
    "maryland-teacher-salary-guide",
    "virginia-teacher-salary-guide",
    "six-figure-teacher-salary",
    "teacher-pension-and-social-security-by-state",
  ],
  lede: "Washington, D.C. operates a single traditional public school system—District of Columbia Public Schools (DCPS)—alongside an independent public charter sector. DCPS pairs a collective bargaining scale negotiated with the Washington Teachers’ Union (WTU) with performance-based bonuses and base-pay accelerators under the IMPACT evaluation system.",
  structureHeading: "How the DCPS teacher salary schedule is structured",
  structureBody: html`<p>The collective bargaining agreement between DCPS and the Washington Teachers’
Union (WTU) sets one unified salary schedule covering classroom teachers across traditional D.C. public
schools:</p>
<ul>
<li><strong>Education lanes:</strong> The DCPS teacher pay scale runs across bachelor’s, bachelor’s
plus credits, master’s, master’s plus credits and doctorate columns, with step jumps across the
published schedule.</li>
<li><strong>Service steps with IMPACT accelerators:</strong> Standard progression moves down annual
experience steps, and teachers who earn consecutive <strong>Highly Effective</strong> ratings under
DCPS’s IMPACT evaluation system can earn permanent base-salary step accelerators—advancing ahead of
standard years of service—plus recurring cash bonuses (especially in designated Title I schools).</li>
<li><strong>Separate public charter pay scales:</strong> Independent D.C. public charter schools set
their own pay scales outside the WTU contract and are not governed by the DCPS grid.</li>
<li><strong>Academic calendar and extended pay:</strong> DCPS classroom teachers work a standard
school-year calendar, with optional extended-year and summer-school compensation paid separately—check
the district page for recorded contract details.</li>
</ul>`,
  regionalHeading: "Comparing DCPS with suburban Maryland and Northern Virginia",
  regionalBody: html`<p>Because teachers in the National Capital Region easily commute across D.C.,
Maryland and Virginia, DCPS competes directly with neighboring county giants:</p>
<ul>
<li><strong>DCPS vs. Montgomery County (MCPS) and Prince George’s (PGCPS), MD:</strong> Compare base
grids side by side using our <a href="/compare">Compare</a> tool, noting that Maryland counties
participate in Social Security while DCPS does not.</li>
<li><strong>DCPS vs. Fairfax (FCPS), Arlington and Loudoun, VA:</strong> Northern Virginia districts
pair strong base grids with Virginia’s state income tax structure and Social Security participation,
whereas DCPS pairs its WTU scale with IMPACT performance incentives.</li>
<li><strong>Cost of living and commuting:</strong> D.C.’s municipal income tax applies to D.C.
residents (Maryland and Virginia commuters pay income tax to their state of residence under regional
reciprocity agreements), making residency location a meaningful factor in net take-home pay.</li>
</ul>`,
  benefitsHeading: "DC Teachers’ Retirement Plan (non-Social-Security) and benefits",
  benefitsBody: html`<p>DCPS teachers belong to the <strong>District of Columbia Teachers’ Retirement
Plan (TRP)</strong> and <strong>do not participate in Social Security</strong> (teachers pay Medicare
tax, not the 6.2% OASDI Social Security tax). Administered by the District of Columbia Retirement
Board (DCRB), TRP is a defined-benefit pension with five-year vesting and statutory employee
contribution rates. DCPS teachers also receive access to health insurance plans with District employer
subsidies, optional 403(b) and 457(b) savings plans, and District commuter benefits.</p>`,
  tips: html`<ul>
<li><strong>Confirm incoming step credit with DCPS HR:</strong> DCPS has specific caps and verification
rules for crediting prior public, charter or private teaching experience—get your step and lane in
writing before resigning a prior role.</li>
<li><strong>Understand IMPACT before counting on bonuses:</strong> IMPACT bonuses and base-pay
accelerators depend on annual classroom observations and evaluation ratings rather than automatic step
movement.</li>
<li><strong>Check reciprocity tax rules if commuting from MD or VA:</strong> Under D.C. tax
reciprocity, teachers who live in Maryland or Virginia pay state income tax to their home state rather
than D.C., while earning the DCPS scale.</li>
</ul>`,
});

const rhodeIsland = buildStateGuide({
  code: "RI",
  slug: "rhode-island-teacher-salary-guide",
  stateSlug: "rhode-island",
  name: "Rhode Island",
  title: "Rhode Island teacher salary guide: compact step ladders, town bargaining and ERSRI",
  description:
    "How Rhode Island teacher salary schedules work across municipal and regional districts: compact step ladders to top pay, local NEA/AFT bargaining, ERSRI hybrid pension and live medians.",
  summary:
    "Rhode Island’s compact step ladders, municipal union contracts and ERSRI hybrid pension.",
  related: [
    "connecticut-teacher-salary-guide",
    "massachusetts-teacher-salary-guide",
    "six-figure-teacher-salary",
    "teacher-step-freezes-and-longevity-traps",
  ],
  lede: "Rhode Island’s municipal and regional public school districts are widely known for compact step ladders that bring teachers to top-of-scale base pay faster than many longer-step states, paired with locally bargained degree stipends, longevity tiers and the ERSRI hybrid retirement system.",
  structureHeading: "How Rhode Island teacher salary schedules are structured",
  structureBody: html`<p>Every Rhode Island municipal or regional school committee negotiates a
collective bargaining agreement with its local union (affiliated with NEA Rhode Island or the Rhode
Island Federation of Teachers / AFT):</p>
<ul>
<li><strong>Compact career step ladders:</strong> A defining trait of many Rhode Island teacher
contracts is a shorter climb to the top step—often with a notable final-step jump—meaning cumulative
career earnings can outperform districts with higher headline Step 1 figures. Check the exact number
of steps on each Rhode Island district page.</li>
<li><strong>Degree and credit stipends vs. full lanes:</strong> Some Rhode Island contracts publish a
single base step table and add fixed annual dollar stipends for graduate credits, master’s degrees,
CAGS and doctorates, while other districts print separate full columns for each lane—always check the
degree-stipend article so you do not miss extra pay.</li>
<li><strong>Longevity increments past top step:</strong> Once a teacher reaches the top base step,
additional seniority pay typically arrives through negotiated longevity tiers based on years of
district service.</li>
<li><strong>Verify contract work days per district:</strong> Check the <strong>Contract days</strong>
line and linked CBA on each district page for exact instructional and professional-development days.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Rhode Island",
  regionalBody: html`<p>Because Rhode Island is geographically compact, teachers routinely compare
contracts across the entire state and nearby Massachusetts/Connecticut border towns:</p>
<ul>
<li><strong>East Bay &amp; Coastal Suburbs (Barrington, East Greenwich, South Kingstown, Narragansett, North Kingstown, Portsmouth):</strong>
Suburban and coastal districts maintain strong top-step salaries, competitive advanced-degree stipends
and favorable working conditions.</li>
<li><strong>Providence Metro (Providence, Cranston, Warwick, Pawtucket, East Providence, Cumberland, Lincoln):</strong>
Urban and inner-ring suburban systems offer robust union contracts and competitive top-of-scale pay,
with Providence (PPSD) also offering targeted recruitment and bilingual/SPED incentives.</li>
<li><strong>Border competition with MA and CT:</strong> Northern and western Rhode Island towns
compete directly with Massachusetts and Connecticut school districts across state lines.</li>
</ul>`,
  benefitsHeading: "ERSRI hybrid retirement, local Social Security variation and health plans",
  benefitsBody: html`<p>Rhode Island public school teachers participate in the <strong>Employees’
Retirement System of Rhode Island (ERSRI)</strong>, which operates as a <strong>hybrid plan</strong>
following the 2011 Rhode Island Retirement Security Act—combining a traditional defined-benefit
pension (five-year vesting) with a mandatory 401(a) defined-contribution account funded by employee
and employer contributions. Crucially, <strong>Social Security coverage varies by municipality in
Rhode Island</strong>: some Rhode Island school districts participate in Social Security while several
do not! Always verify Social Security coverage for your specific town alongside ERSRI contributions
and locally bargained health-insurance co-shares.</p>`,
  tips: html`<ul>
<li><strong>Check whether Social Security applies in your specific town:</strong> Rhode Island is one
of the few states where Social Security participation depends on the individual municipal school
district—confirm this directly with HR.</li>
<li><strong>Add degree and longevity stipends to the base grid:</strong> Several Rhode Island
contracts list master’s, post-master’s and longevity pay as separate flat-dollar add-ons outside the
main step table.</li>
<li><strong>Compare 10-year cumulative pay against neighboring MA and CT:</strong> Use each district’s
salary calculator on this site to compare 10-year cumulative earnings alongside step length.</li>
</ul>`,
});

const delaware = buildStateGuide({
  code: "DE",
  slug: "delaware-teacher-salary-guide",
  stateSlug: "delaware",
  name: "Delaware",
  title: "Delaware teacher salary guide: state base + local supplements and DPERS",
  description:
    "How Delaware teacher salary schedules work across public and county vo-tech school districts: the statutory state base schedule, local property-tax supplements, BA to PhD lanes, DPERS pension and live medians.",
  summary:
    "Delaware’s two-part state base + local supplement grids, no sales tax and DPERS pension.",
  related: [
    "maryland-teacher-salary-guide",
    "pennsylvania-teacher-salary-guide",
    "new-jersey-teacher-salary-guide",
    "how-to-read-a-teacher-salary-schedule",
  ],
  lede: "Every Delaware public school teacher paycheck is a two-part blend across traditional and county vocational-technical districts: a statewide statutory base salary paid by the State of Delaware plus a locally bargained supplement funded by district property taxes. Knowing how both pieces combine is the key to comparing Delaware offers.",
  structureHeading: "How Delaware teacher salary schedules are structured",
  structureBody: html`<p>Under Delaware Code Title 14 § 1305, the state funds a uniform statewide
base schedule, and each local district adds its own negotiated local supplement on top:</p>
<ul>
<li><strong>Standardized statewide credit lanes:</strong> Delaware’s statutory state grid defines
uniform columns across districts—spanning bachelor’s, bachelor’s-plus, master’s, master’s-plus and
doctorate tiers—making graduate-credit transfers straightforward when moving between Delaware
districts.</li>
<li><strong>State step cap vs. local extended steps:</strong> After the statutory state salary table
reaches its top state step, many districts continue adding local experience or longevity steps solely
through local supplement funds.</li>
<li><strong>Two tables in one contract:</strong> Some Delaware collective bargaining agreements print
a single <em>combined</em> total salary table (state + local), while others print the <em>local
supplement</em> table separately from the state § 1305 schedule—verify that you are looking at the
combined total when comparing districts.</li>
<li><strong>Standard school-year contract:</strong> Check the <strong>Contract days</strong> line on
each Delaware district page for exact contract days stated in the source schedule.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Delaware’s three counties",
  regionalBody: html`<p>Local referendum tax capacity across New Castle, Kent and Sussex counties
determines the size of the local supplement above Delaware’s uniform state base:</p>
<ul>
<li><strong>New Castle County (Brandywine, Red Clay Consolidated, Christina, Colonial, Appoquinimink, New Castle County Vo-Tech):</strong>
Northern Delaware districts bordering Pennsylvania and Maryland typically pay large local supplements
and high top-of-scale salaries, competing directly with southeastern Pennsylvania and Maryland
counties.</li>
<li><strong>Kent County (Caesar Rodney, Capital, Smyrna, Lake Forest, Milford, POLYTECH):</strong>
Central Delaware districts offer solid combined schedules with more affordable housing than northern
New Castle County.</li>
<li><strong>Sussex County (Cape Henlopen, Indian River, Seaford, Laurel, Woodbridge, Delmar, Sussex Tech):</strong>
Coastal Sussex districts like Cape Henlopen benefit from strong beach-area property tax bases, while
inland rural districts maintain lower local supplements and lower housing costs.</li>
</ul>`,
  benefitsHeading: "DPERS pension, Social Security, state health plan and zero sales tax",
  benefitsBody: html`<p>Delaware public school teachers participate in both <strong>Social
Security</strong> and the <strong>Delaware Public Employees’ Retirement System (DPERS)</strong> State
Employees’ Pension Plan, a defined-benefit pension (with 10-year vesting for post-2011 hires). Public
school districts access the uniform <strong>State of Delaware Group Health Insurance Program</strong>,
and Delaware levies <strong>no state or local sales tax</strong>—a meaningful everyday cost savings
alongside moderate property taxes.</p>`,
  tips: html`<ul>
<li><strong>Verify you are reading the combined (state + local) schedule:</strong> Never compare a
Delaware district’s local-supplement-only table directly against another district’s combined schedule.</li>
<li><strong>Track graduate-credit lane progression:</strong> Because Delaware’s statutory state base
rewards post-bachelor’s and post-master’s credit increments, approved coursework lifts both the state
portion and often the local supplement permanently.</li>
<li><strong>Watch local operating referendum votes:</strong> Local supplements in Delaware depend on
periodic voter-approved district operating referendums—districts with recently passed referendums
have stronger multi-year raise trajectories.</li>
</ul>`,
});

const maine = buildStateGuide({
  code: "ME",
  slug: "maine-teacher-salary-guide",
  stateSlug: "maine",
  name: "Maine",
  title: "Maine teacher salary guide: state minimum floor, RSU bargaining and MainePERS",
  description:
    "How Maine teacher salary schedules work across municipal, RSU and MSAD school units: the statutory state minimum starting salary, Southern Maine vs. rural pay, non-Social-Security MainePERS and medians.",
  summary:
    "Maine’s municipal/RSU/MSAD bargaining grids, state minimum salary floor and non-Social-Security MainePERS.",
  related: [
    "new-hampshire-teacher-salary-guide",
    "vermont-teacher-salary-guide",
    "massachusetts-teacher-salary-guide",
    "teacher-pension-and-social-security-by-state",
  ],
  lede: "Maine organizes public schools across municipal school departments, Regional School Units (RSUs) and Maine School Administrative Districts (MSADs), each negotiating its own union contract. Reading a Maine teacher pay table requires knowing how the state’s statutory minimum starting salary sets the floor, how Southern Maine coastal suburbs differ from rural Downeast and northern units, and how Maine’s non-Social-Security MainePERS pension works.",
  structureHeading: "How Maine teacher salary schedules are structured",
  structureBody: html`<p>Under Maine’s Municipal Public Employees Labor Relations Law, local school
boards and educator associations (primarily MEA) negotiate multi-year collective bargaining agreements
built on top of Maine’s statutory minimum salary floor:</p>
<ul>
<li><strong>Statutory minimum starting salary:</strong> Maine Title 20-A establishes a statewide
minimum base salary for certified teachers, supported by state Essential Programs and Services (EPS)
school funding—lifting entry-level pay in smaller rural towns.</li>
<li><strong>Multi-lane graduate columns:</strong> Maine schedules commonly span bachelor’s,
bachelor’s-plus, master’s, master’s-plus and CAS/doctorate lanes paired with locally bargained step
ladders.</li>
<li><strong>Step compression vs. veteran progression:</strong> Raising Maine’s statutory starting floor
compressed early steps in some smaller units where local property tax budgets stayed tight; larger
southern and midcoast districts generally maintained wider vertical step spacing through top step.</li>
<li><strong>Verify contract work days per unit:</strong> Check the <strong>Contract days</strong> line
on each Maine district page for exact instructional and workshop days in that agreement.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Maine",
  regionalBody: html`<p>Property wealth and proximity to Greater Portland and the New Hampshire border
create distinct pay tiers across Maine:</p>
<ul>
<li><strong>Greater Portland &amp; York/Cumberland Coast (Falmouth, Cape Elizabeth, Yarmouth, Scarborough, Cumberland/MSAD 51, Portland, South Portland, Kennebunk/RSU 21, York):</strong>
Southern coastal districts lead Maine in starting, mid-career and top-of-scale pay, reflecting strong
local property tax bases and elevated coastal housing costs.</li>
<li><strong>Midcoast, Kennebec &amp; Bangor Regions (Brunswick, Camden/RSU 28, Augusta, Bangor, Brewer, Orono/RSU 26):</strong>
Regional hubs offer solid step-and-lane contracts with more moderate home prices than southern coastal
towns.</li>
<li><strong>Northern, Western &amp; Downeast Rural Units:</strong> Smaller rural districts generally
sit closer to the statutory starting floor with lower top-of-scale pay, though housing costs remain
far lower than southern Maine.</li>
</ul>`,
  benefitsHeading: "MainePERS (non-Social-Security) pension and MEA Benefits Trust health plans",
  benefitsBody: html`<p>Maine public school teachers belong to the <strong>Maine Public Employees
Retirement System (MainePERS)</strong> Teacher Plan and <strong>do not participate in Social
Security</strong> (teachers pay Medicare tax, not the 6.2% OASDI Social Security payroll tax).
MainePERS is a defined-benefit pension (five-year vesting, with retirement-age rules tied to vesting
and hire dates). Most Maine school units obtain health insurance through the statewide <strong>MEA
Benefits Trust</strong>, with each local contract negotiating the percentage of single, two-person and
family premiums paid by the school board—family premium subsidies vary sharply from one RSU to the
next.</p>`,
  tips: html`<ul>
<li><strong>Compare family health-insurance percentages carefully:</strong> Neighboring Maine RSUs
with similar base grids can differ significantly in out-of-pocket family health premiums.</li>
<li><strong>Verify how MainePERS affects cross-border moves with New Hampshire:</strong> New Hampshire
teachers participate in Social Security while Maine teachers do not—factor that into any southern
Maine vs. Seacoast NH comparison (noting that WEP and GPO were repealed in January 2025).</li>
<li><strong>Check early-step spacing:</strong> Inspect early steps on smaller rural Maine grids to see
whether statutory starting-pay increases flattened early raises.</li>
</ul>`,
});

const newHampshire = buildStateGuide({
  code: "NH",
  slug: "new-hampshire-teacher-salary-guide",
  stateSlug: "new-hampshire",
  name: "New Hampshire",
  title: "New Hampshire teacher salary guide: town voting, zero wage income tax and NHRS",
  description:
    "How New Hampshire teacher salary schedules work across local school districts and SAUs: town-meeting contract approval, zero state wage income tax, NHRS pension and live district medians.",
  summary:
    "New Hampshire’s town-voted SAU contracts, zero state wage income tax, NHRS retirement and medians.",
  related: [
    "massachusetts-teacher-salary-guide",
    "maine-teacher-salary-guide",
    "vermont-teacher-salary-guide",
    "comparing-teacher-job-offers",
  ],
  lede: "New Hampshire organizes public schools across local school districts grouped into School Administrative Units (SAUs), where teacher contracts must be approved directly by local voters at town meetings or ballot referendums. Paired with zero state tax on earned wages, New Hampshire offers strong take-home pay along the southern border and Seacoast while showing sharp local property-tax disparities.",
  structureHeading: "How New Hampshire teacher salary schedules are structured",
  structureBody: html`<p>New Hampshire has no statutory statewide teacher salary schedule; local school
boards bargain multi-year agreements with educator unions (mostly NEA-NH and AFT-NH) subject to local
voter approval of cost items:</p>
<ul>
<li><strong>Traditional multi-lane step grids:</strong> New Hampshire contracts typically run across
bachelor’s, bachelor’s-plus, master’s, master’s-plus and CAGS/doctorate lanes paired with locally
negotiated experience steps.</li>
<li><strong>Evergreen / status-quo contract dynamics:</strong> Because town voters must ratify the
financial terms of a new collective bargaining agreement, rejected contracts can temporarily hold
teachers on an expired schedule until voters approve a revised warrant article—making a district’s
recent voter-approval track record worth checking.</li>
<li><strong>Longevity and off-step stipends:</strong> Veteran teachers past the top step commonly
receive annual longevity stipends or off-step increases negotiated into multi-year deals.</li>
<li><strong>Verify contract work days per SAU:</strong> Check the <strong>Contract days</strong> line
on each New Hampshire district page for the exact number of instructional and workshop days.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across New Hampshire",
  regionalBody: html`<p>Because local property taxes carry an unusually large share of New Hampshire
school funding, district pay closely tracks local property wealth and proximity to Boston:</p>
<ul>
<li><strong>Southern Tier &amp; Seacoast (Hanover/Dresden, Oyster River, Exeter/SAU 16, Portsmouth, Bedford, Windham, Londonderry, Nashua, Salem, Hollis-Brookline):</strong>
Southern border towns and Seacoast communities compete directly with northeastern Massachusetts
districts and consistently top New Hampshire’s pay rankings.</li>
<li><strong>Upper Valley &amp; Central NH (Hanover/Lebanon, Concord, Bow, Goffstown, Manchester):</strong>
Upper Valley (Dartmouth corridor) and capital-area districts provide competitive multi-lane schedules
and strong mid-career progression.</li>
<li><strong>North Country &amp; Lakes Region:</strong> Smaller rural districts north of the Lakes
Region generally post lower base grids than southern New Hampshire, paired with substantially lower
housing costs.</li>
</ul>`,
  benefitsHeading: "Zero state wage income tax, NHRS pension and Social Security",
  benefitsBody: html`<p>New Hampshire levies <strong>no state income tax on wages or salaries</strong>
(and no general sales tax), giving New Hampshire teachers an after-tax advantage relative to
neighboring Massachusetts, Maine and Vermont. New Hampshire public school teachers participate in both
<strong>Social Security</strong> and the <strong>New Hampshire Retirement System (NHRS)</strong> Group
I defined-benefit pension (10-year vesting). Health insurance is bargained locally (commonly through
SchoolCare or HealthTrust plans), with negotiated employee premium shares and HSA/FSA contributions
varying significantly by district.</p>`,
  tips: html`<ul>
<li><strong>Compare New Hampshire vs. Massachusetts after state income tax:</strong> Living and working
in New Hampshire avoids state wage income tax—though Massachusetts teachers do not pay Social Security
(MTRS), so compare total paycheck deductions and pension accrual carefully.</li>
<li><strong>Check whether the current CBA is ratified and active:</strong> Always verify the
expiration date and voter-ratification status of a New Hampshire district’s contract.</li>
<li><strong>Review local property-tax and health co-share trade-offs:</strong> Zero wage income tax
is offset in part by higher local New Hampshire residential property taxes if you plan to buy a home
in-state.</li>
</ul>`,
});

const vermont = buildStateGuide({
  code: "VT",
  slug: "vermont-teacher-salary-guide",
  stateSlug: "vermont",
  name: "Vermont",
  title: "Vermont teacher salary guide: supervisory unions, statewide health bargaining and VSTRS",
  description:
    "How Vermont teacher salary schedules work across supervisory unions and unified school districts: local step-and-lane bargaining, statewide health-benefit negotiation, VSTRS pension and live medians.",
  summary:
    "Vermont’s supervisory union contracts, statewide health-benefit bargaining, VSTRS pension and medians.",
  related: [
    "new-hampshire-teacher-salary-guide",
    "maine-teacher-salary-guide",
    "massachusetts-teacher-salary-guide",
    "how-to-move-across-salary-lanes",
  ],
  lede: "Vermont organizes public K-12 education into Supervisory Unions (SUs) and Supervisory Districts following Act 46 school-district consolidation. Vermont stands out in New England for pairing locally bargained teacher salary schedules with statewide collective bargaining for school employee health benefits—making benefits uniform across the state while base salaries vary by region.",
  structureHeading: "How Vermont teacher salary schedules are structured",
  structureBody: html`<p>Each Vermont supervisory union or unified district negotiates its own
collective bargaining agreement with its local Vermont-NEA affiliate:</p>
<ul>
<li><strong>Wide credit-hour matrices:</strong> Vermont teacher schedules consistently reward graduate
coursework across fine-grained lanes—spanning bachelor’s, bachelor’s-plus, master’s, master’s-plus and
doctorate columns paired with multi-step ladders.</li>
<li><strong>Tuition-reimbursement clauses:</strong> Many Vermont contracts include paid graduate
tuition reimbursement (often benchmarked to University of Vermont in-state tuition), helping teachers
move across credit lanes at low personal cost.</li>
<li><strong>Statewide Education Fund equalization:</strong> Because Vermont funds schools primarily
through a statewide Education Fund rather than purely isolated town property tax bases, rural Vermont
districts stay closer to Chittenden County pay levels than rural districts in many neighboring states.</li>
<li><strong>Verify contract work days per supervisory union:</strong> Check the <strong>Contract
days</strong> line on each Vermont district page for the exact number of work days in that agreement.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Vermont",
  regionalBody: html`<p>Regional labor markets and local housing costs shape pay across Vermont’s
supervisory unions:</p>
<ul>
<li><strong>Chittenden County / Greater Burlington (Burlington, South Burlington, Champlain Valley, Essex-Westford, Colchester, Winooski):</strong>
Northwestern Vermont districts consistently lead the state in starting and top-of-scale salaries,
balancing strong multi-lane grids against Vermont’s highest local housing costs.</li>
<li><strong>Central Vermont &amp; Upper Valley (Montpelier-Roxbury, Harwood, Hartford, Norwich/Dresden):</strong>
Capital-region and Upper Valley districts compete with neighboring New Hampshire towns across the
Connecticut River and offer strong mid-career ladders.</li>
<li><strong>Southern Vermont &amp; Northeast Kingdom (Bennington, Brattleboro/Windham, Rutland, Caledonia/Orleans):</strong>
Rural and southern districts generally post somewhat lower top-of-scale pay than Chittenden County,
offset by lower real-estate costs and uniform statewide health benefits.</li>
</ul>`,
  benefitsHeading: "VSTRS pension, Social Security and statewide health insurance",
  benefitsBody: html`<p>Vermont public school teachers participate in both <strong>Social
Security</strong> and the <strong>Vermont State Teachers’ Retirement System (VSTRS)</strong>, a
defined-benefit pension plan with five-year vesting and tiered retirement-age and progressive employee
contribution rules updated by Vermont’s 2022 pension reform legislation (Act 114). Unlike most states
where health coverage varies widely by town, Vermont negotiates school employee health insurance
<strong>statewide</strong> through the Commission on Public School Employee Health Benefits (VEHI
plans), providing standardized plan tiers, employer premium shares and HRA/HSA structures across
Vermont districts.</p>`,
  tips: html`<ul>
<li><strong>Use contract tuition reimbursement immediately:</strong> Because Vermont contracts pair
UVM-benchmarked graduate tuition reimbursement with deep post-master’s lanes, moving right on the grid
delivers a strong long-term return.</li>
<li><strong>Enjoy standardized health benefits across districts:</strong> Statewide health-benefit
bargaining lets you compare Vermont districts cleanly on base salary, steps, tuition reimbursement and
working conditions.</li>
<li><strong>Check Upper Valley border trade-offs:</strong> If comparing Vermont vs. New Hampshire along
the Connecticut River, factor in Vermont’s state income tax against New Hampshire’s zero wage tax and
differing health co-shares.</li>
</ul>`,
});

const hawaii = buildStateGuide({
  code: "HI",
  slug: "hawaii-teacher-salary-guide",
  stateSlug: "hawaii",
  name: "Hawaii",
  title:
    "Hawaii (HIDOE) teacher salary guide: statewide HSTA scale, shortage differentials and ERS",
  description:
    "How Hawaii Department of Education (HIDOE) teacher pay works: one unified statewide HSTA salary schedule, Class II–VII lanes, SPED/hard-to-staff/Hawaiian immersion differentials and Hawaii ERS.",
  summary:
    "Hawaii’s single statewide HIDOE/HSTA salary grid, Class II–VII lanes, shortage differentials and ERS.",
  related: [
    "california-teacher-salary-guide",
    "alaska-teacher-salary-guide",
    "washington-teacher-salary-guide",
    "moving-states-as-a-teacher-pay-guide",
  ],
  lede: "Hawaii is the only state in the United States with a single, unified statewide public school district—the Hawaii State Department of Education (HIDOE). Every public school teacher across Oʻahu, Maui, Hawaiʻi Island, Kauaʻi, Molokaʻi and Lānaʻi is paid on the same collective bargaining salary schedule negotiated with the Hawaii State Teachers Association (HSTA), supplemented by targeted shortage and geographic differentials.",
  structureHeading: "How the Hawaii (HIDOE) teacher salary schedule is structured",
  structureBody: html`<p>The HSTA collective bargaining agreement establishes one unified statewide
matrix organized by educational classification (“Classes”) and experience steps:</p>
<ul>
<li><strong>Classes II through VII (education lanes):</strong> Hawaii uses Roman-numeral classes
instead of standard BA/MA column headers. <strong>Class II</strong> covers a bachelor’s degree with
teacher licensing; <strong>Class III</strong> covers post-bachelor’s / 5th-year professional
preparation; <strong>Class IV</strong> through <strong>Class VI</strong> cover advanced graduate
credit increments and master’s degrees; and <strong>Class VII</strong> covers an earned doctorate.</li>
<li><strong>Step progression and compression fixes:</strong> The HSTA grid uses numbered steps (with
recent HSTA contracts addressing historic step compression by moving veteran educators closer to their
years-of-service step—see our <a href="/hawaii">Hawaii page</a> for the exact current step labels).</li>
<li><strong>Major shortage &amp; hard-to-staff differentials:</strong> Because one statewide grid cannot
capture every recruiting challenge, HIDOE pays recurring annual differentials on top of base pay for
<strong>Special Education</strong>, <strong>Hawaiian Language Immersion (Ka Papahana Kaiapuni)</strong>
and designated <strong>hard-to-staff geographic locations</strong> (including remote rural complexes on
Neighbor Islands and Leeward Oʻahu).</li>
<li><strong>Academic calendar:</strong> Standard HIDOE classroom teachers work a 10-month academic
calendar, with optional multi-track or extended-year assignments paid separately—check the district
page for recorded contract days.</li>
</ul>`,
  regionalHeading: "Island cost-of-living differences on one statewide scale",
  regionalBody: html`<p>Because HIDOE pays the exact same base table on every island, real purchasing
power depends heavily on island housing costs and hard-to-staff differentials:</p>
<ul>
<li><strong>Oʻahu (Honolulu &amp; Leeward/Windward complexes):</strong> Offers the largest selection of
schools and urban amenities, with high housing costs; designated hard-to-staff complexes on the
Leeward Coast (such as Waiʻanae and Nānākuli) carry geographic differentials on top of base pay.</li>
<li><strong>Hawaiʻi Island (Big Island — Hilo, Kona, Puna, Kaʻū):</strong> Generally offers lower
housing costs than Oʻahu or Maui alongside hard-to-staff geographic differentials in rural complexes.</li>
<li><strong>Maui, Kauaʻi, Molokaʻi &amp; Lānaʻi:</strong> Resort islands (Maui, Kauaʻi) carry high
housing costs, while remote schools on Molokaʻi, Lānaʻi and Hāna qualify for geographic differentials
and targeted recruitment support.</li>
</ul>`,
  benefitsHeading: "Hawaii ERS retirement, Social Security and EUTF health benefits",
  benefitsBody: html`<p>Hawaii public school teachers participate in both <strong>Social
Security</strong> and the <strong>Employees’ Retirement System of the State of Hawaii (ERS)</strong>,
a defined-benefit pension plan with 10-year vesting for Hybrid Plan members hired since July 2012.
Health, dental and vision coverage is provided statewide through the <strong>Hawaii Employer-Union
Health Benefits Trust Fund (EUTF)</strong>, with the State covering a major share of medical premiums
for employees and families. Teachers relocating from the mainland should factor in Hawaii’s
progressive state personal income tax and local living costs alongside the statewide grid.</p>`,
  tips: html`<ul>
<li><strong>Check shortage differentials before judging base pay alone:</strong> Special Education,
Hawaiian Immersion and hard-to-staff rural complexes receive recurring annual differentials that sit
outside the base Class/Step table.</li>
<li><strong>Submit mainland transcripts early for Class III–VII reclassification:</strong> Getting
graduate credits evaluated by HIDOE right away ensures you start in the correct Class rather than
Class II.</li>
<li><strong>Verify out-of-state teaching credit rules:</strong> Confirm how many years of verified
mainland public school experience HIDOE will credit for your initial step placement before accepting
a relocation offer.</li>
</ul>`,
});

export const NORTHEAST_DC_STATE_GUIDES: Guide[] = [
  districtOfColumbia,
  rhodeIsland,
  delaware,
  maine,
  newHampshire,
  vermont,
  hawaii,
];
