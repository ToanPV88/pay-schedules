/**
 * Nhóm 4 bài hướng dẫn lương giáo viên chuyên sâu vùng Đông Bắc & Miền Tây (D-201):
 * Connecticut, Maryland, Oregon và Arizona.
 * Mọi số liệu bang/học khu đều tính trực tiếp từ D1 qua `buildStateGuide`; phần thể chế chỉ nêu
 * luật lương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const connecticut = buildStateGuide({
  code: "CT",
  slug: "connecticut-teacher-salary-guide",
  stateSlug: "connecticut",
  name: "Connecticut",
  title: "Connecticut teacher salary guide: town bargaining, 6th-year lanes and CT TRB",
  description:
    "How Connecticut teacher salary schedules work across 160+ town and regional districts: binding arbitration under TNA, 6th-Year credit lanes, balloon top steps, non-Social-Security TRB pension and live medians.",
  summary:
    "160+ Connecticut town & regional districts, 6th-Year lanes, binding arbitration and non-Social-Security TRB.",
  related: [
    "massachusetts-teacher-salary-guide",
    "new-york-teacher-salary-guide",
    "new-jersey-teacher-salary-guide",
    "six-figure-teacher-salary",
  ],
  lede: "Connecticut consistently ranks among the highest-paying teacher states in the United States, with more than 160 town, regional and technical school districts negotiating multi-year collective bargaining agreements under the Teacher Negotiation Act (TNA). Reading a Connecticut salary schedule requires knowing two distinctly local features: the “Sixth Year” education lane and the non-Social-Security Connecticut Teachers’ Retirement Board (TRB) pension.",
  structureHeading: "How Connecticut teacher salary schedules are structured",
  structureBody: html`<p>Under Connecticut’s Teacher Negotiation Act (Conn. Gen. Stat. § 10-153a et
seq.), local boards of education and teacher unions negotiate three-year contracts backed by last-best-offer
binding arbitration—creating disciplined, transparent step-and-lane tables across the state:</p>
<ul>
<li><strong>The “Sixth Year” (MA+30) lane:</strong> Almost every Connecticut schedule uses four core
columns: <strong>BA</strong>, <strong>MA</strong>, <strong>6th Year</strong> (a sixth-year
certificate or 30 planned graduate credits beyond a master’s degree) and <strong>6th Year + 15 /
PhD</strong>. Because Connecticut certification historically encourages graduate study, the majority
of veteran Connecticut teachers sit in the MA or 6th Year column.</li>
<li><strong>Compact step ladders with steep top-step jumps:</strong> Many Connecticut schedules run
only 12 to 16 vertical steps rather than 25 to 30, meaning teachers reach six-figure top-of-scale pay
far earlier in their careers than in most states. As in Massachusetts and Pennsylvania, the final
step (“top step”) frequently includes a large balloon jump over the preceding step.</li>
<li><strong>Three-year contract tables and step-freeze awareness:</strong> Connecticut contracts print
separate year-1, year-2 and year-3 salary grids. In some budget cycles, districts negotiate a half-year
or full-year step delay while raising the top step—always verify the active school year’s column and
step-advancement clause.</li>
<li><strong>185- to 188-day contracts:</strong> Standard Connecticut teacher contracts typically run
around 185–188 work days per school year.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Connecticut",
  regionalBody: html`<p>Municipal property wealth and proximity to New York City drive Connecticut’s
regional salary hierarchy:</p>
<ul>
<li><strong>Fairfield County / Gold Coast (Greenwich, Darien, New Canaan, Westport, Wilton, Ridgefield, Stamford, Norwalk):</strong>
Districts bordering New York’s Westchester County lead Connecticut in both starting and top-of-scale
salaries, with top-step 6th-Year and Doctorate lanes reaching well above six figures to compete with
New York metro districts and offset high housing costs.</li>
<li><strong>Hartford and New Haven suburbs (West Hartford, Farmington, Glastonbury, Simsbury, Avon, Madison, Guilford, Cheshire):</strong>
Central Connecticut suburban districts offer strong top-of-scale pay, solid health benefits and
significantly lower home prices than lower Fairfield County.</li>
<li><strong>Urban centers and eastern Connecticut (Hartford, New Haven, Bridgeport, Waterbury, Windham, New London):</strong>
Larger cities and rural eastern towns generally have lower top-of-scale ceilings than Fairfield
County suburbs, though most still reach competitive mid-career and top-step salaries compared with
national medians.</li>
</ul>`,
  benefitsHeading: "CT TRB (non-Social-Security) pension and health benefits",
  benefitsBody: html`<p>Connecticut public school teachers belong to the <strong>Connecticut
Teachers’ Retirement System (TRB)</strong> and <strong>do not participate in Social Security</strong>
(teachers pay Medicare tax, not the 6.2% OASDI Social Security tax). Teachers contribute a statutory
percentage of salary toward both their defined-benefit TRB pension (10-year vesting) and the retired
teachers’ health fund. Health insurance is bargained locally—many districts offer the Connecticut
Partnership Plan (a statewide public-sector plan) or high-deductible health plans paired with
employer-funded HSA contributions, making employee premium shares and HSA seed money essential items
to compare across town contracts.</p>`,
  tips: html`<ul>
<li><strong>Plan for the 6th-Year certificate early:</strong> Moving from MA to the 6th-Year column
is the single biggest career-earnings lever on Connecticut schedules, and reaching top step in 12–15
years makes the payoff rapid.</li>
<li><strong>Watch for top-step balloon jumps:</strong> Compare not only Step 1 and Step 10, but also
how many steps it takes to hit the final row—reaching top step at Step 13 instead of Step 16 can mean
tens of thousands of dollars in extra lifetime pay.</li>
<li><strong>Account for non-Social-Security TRB when relocating from NY or NJ:</strong> Teachers
moving from New York or New Jersey (which both participate in Social Security) into Connecticut
should check how TRB contributions and vesting affect their long-term retirement mix.</li>
</ul>`,
});

const maryland = buildStateGuide({
  code: "MD",
  slug: "maryland-teacher-salary-guide",
  stateSlug: "maryland",
  name: "Maryland",
  title: "Maryland teacher salary guide: 24 county systems, Blueprint minimum and MSRPS",
  description:
    "How Maryland teacher salary schedules work across all 24 county and Baltimore City school systems: the Blueprint for Maryland’s Future pay floor, National Board bonuses, MSRPS pension and live medians.",
  summary:
    "Maryland’s 24 county-wide school systems, Blueprint starting-pay floor, NBC career ladder and MSRPS.",
  related: [
    "virginia-teacher-salary-guide",
    "pennsylvania-teacher-salary-guide",
    "new-jersey-teacher-salary-guide",
    "six-figure-teacher-salary",
  ],
  lede: "Maryland organizes all public K-12 education into just 24 large county-wide school systems (23 counties plus Baltimore City), each negotiating collective bargaining agreements with local educator unions. Under the Blueprint for Maryland’s Future, Maryland pairs high county-level base pay with a statutory statewide starting-salary floor and one of the largest National Board Certification salary incentives in the nation.",
  structureHeading: "How Maryland teacher salary schedules are structured",
  structureBody: html`<p>Every one of Maryland’s 24 local school systems operates a locally bargained
step-and-lane grid shaped by state Blueprint legislation:</p>
<ul>
<li><strong>Blueprint starting-salary floor and career ladder:</strong> The Blueprint for Maryland’s
Future established a statewide minimum starting teacher salary target ($60,000 statewide floor phased
in by FY 2027) alongside a four-tier teacher career ladder designed to keep accomplished educators in
the classroom.</li>
<li><strong>Major National Board Certification (NBC) add-ons:</strong> A signature feature of
Maryland’s Blueprint law is a substantial annual state-and-local salary increase for teachers who earn
and maintain National Board Certification, with an additional recurring bonus for National Board
Certified teachers serving in designated low-performing or high-poverty schools—making NBC one of the
highest-return credentials in American public education.</li>
<li><strong>Deep Maryland certification lanes:</strong> County schedules typically feature lanes for
<strong>Bachelor’s (SPC)</strong>, <strong>Master’s / APC</strong>, <strong>MA+30</strong>,
<strong>MA+60</strong> and <strong>Doctorate</strong>, with many large metro systems reaching well
into six figures at the top of the MA+30 and MA+60 columns.</li>
<li><strong>190- to 195-day standard 10-month contracts:</strong> Most Maryland classroom teachers
work 190 to 195 duty days on a 10-month schedule, with separate 11- and 12-month scales for
counselors and specialists.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Maryland’s 24 systems",
  regionalBody: html`<p>Because Maryland has only 24 districts, almost every county is a major
employer competing across the Washington–Baltimore corridor:</p>
<ul>
<li><strong>Washington, D.C. suburbs (Montgomery County / MCPS, Howard County / HCPSS, Prince George’s / PGCPS, Charles, Frederick):</strong>
Montgomery and Howard counties sit among the highest-paying large school systems in the Mid-Atlantic,
competing directly with Northern Virginia (Fairfax, Loudoun, Arlington) and DCPS across the Potomac
River.</li>
<li><strong>Baltimore metro (Baltimore County, Anne Arundel, Baltimore City, Harford, Carroll):</strong>
Central Maryland systems offer strong base grids, competitive health benefits and lower housing costs
than Montgomery County, with Baltimore City also offering unique performance/interval-based career
pathways alongside traditional lane movement.</li>
<li><strong>Eastern Shore and Western Maryland (Wicomico, Worcester, Queen Anne’s, Washington, Allegany, Garrett):</strong>
Smaller rural and coastal counties have seen meaningful entry-level gains from the Blueprint minimum
floor while maintaining lower local living costs than the I-95 corridor.</li>
</ul>`,
  benefitsHeading: "MSRPS pension, Social Security and local health benefits",
  benefitsBody: html`<p>Maryland public school teachers participate in both <strong>Social
Security</strong> and the <strong>Maryland State Retirement and Pension System (MSRPS)</strong>
Teachers’ Pension System (a defined-benefit pension with Reformed Contributory Pension Benefit rules
and 10-year vesting for teachers hired since July 2011). Health insurance plans and employer premium
shares are bargained individually in each of the 24 county systems—several large Maryland counties
cover 75% to 85%+ of medical premiums and offer robust dental, vision and tuition-reimbursement
benefits that materially improve net compensation.</p>`,
  tips: html`<ul>
<li><strong>Factor in Maryland’s Blueprint NBC salary boost:</strong> If you already hold National
Board Certification—or plan to pursue it—confirm how the county layers the Blueprint NBC add-on and
low-performing-school supplement onto its base schedule.</li>
<li><strong>Compare Maryland vs. Northern Virginia total pay:</strong> Maryland county income taxes
(local piggyback income tax on top of state income tax) are higher than Virginia’s, so compare
post-tax pay, pension contributions and health premiums alongside gross base salary.</li>
<li><strong>Check prior-experience step caps:</strong> Large Maryland counties differ in how many
years of outside teaching service they credit to incoming hires (and whether out-of-state credit is
capped during budget years)—get your step and lane verified in writing before accepting.</li>
</ul>`,
});

const oregon = buildStateGuide({
  code: "OR",
  slug: "oregon-teacher-salary-guide",
  stateSlug: "oregon",
  name: "Oregon",
  title: "Oregon teacher salary guide: collective bargaining, PERS pickup and Portland metro pay",
  description:
    "How Oregon teacher salary schedules work across 197 school districts: PECBA collective bargaining, BA to MA+45 credit lanes, 6% Oregon PERS pickup, Portland metro pay and live district medians.",
  summary:
    "Oregon PECBA bargaining, deep MA+45 lanes, the 6% PERS pickup rule, Portland metro pay and live medians.",
  related: [
    "washington-teacher-salary-guide",
    "california-teacher-salary-guide",
    "colorado-teacher-salary-guide",
    "comparing-teacher-job-offers",
  ],
  lede: "Oregon’s 197 public school districts negotiate teacher salary schedules locally under the Public Employee Collective Bargaining Act (PECBA), with no statewide salary table. For teachers comparing Oregon districts—or weighing Oregon against neighboring Washington—two local rules matter just as much as the printed grid: whether the district pays the 6% employee Oregon PERS contribution (“PERS pickup”) and how Oregon’s state income tax compares across the Columbia River.",
  structureHeading: "How Oregon teacher salary schedules are structured",
  structureBody: html`<p>Oregon teacher associations (primarily affiliated with the Oregon Education
Association) bargain multi-year collective bargaining agreements with each district board:</p>
<ul>
<li><strong>Deep quarter-hour graduate credit lanes:</strong> Because Oregon public universities
operate on the quarter system, most Oregon schedules define columns in <em>quarter</em> credits (such
as BA, BA+15, BA+30, BA+45, MA, MA+15, MA+30, MA+45 and sometimes MA+60 or Doctorate)—be sure to
convert semester hours properly (typically 1 semester credit = 1.5 quarter credits) when checking
your lane placement from out of state.</li>
<li><strong>13- to 17-step career ladders:</strong> Urban and suburban Oregon districts typically
compress full step progression into 13 to 17 steps, allowing teachers to reach top-of-scale pay in
mid-career rather than waiting 25+ years.</li>
<li><strong>The 6% PERS pickup:</strong> A crucial quirk of Oregon public-sector contracts is how the
mandatory 6% employee contribution to the Oregon PERS Individual Account Program (IAP) is handled.
Many districts “pick up” and pay that 6% on top of the printed salary schedule, while other districts
fold a ~6% raise into the published grid and require the employee to pay the 6% via payroll deduction.
Always read the retirement article of the contract before comparing two Oregon tables!</li>
<li><strong>190- to 193-day standard contracts:</strong> Most Oregon classroom teacher schedules cover
190–193 contract days per year, with bargained class-size/caseload overage stipends in several large
metro contracts.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Oregon",
  regionalBody: html`<p>State School Fund per-pupil weighting, local option levies and metro housing
costs shape Oregon’s regional pay spread:</p>
<ul>
<li><strong>Portland metro (Portland Public Schools / PPS, Beaverton, Hillsboro, Lake Oswego, West Linn-Wilsonville, Tigard-Tualatin, North Clackamas, David Douglas):</strong>
Tri-county Portland districts lead Oregon in starting, mid-career and top-of-scale salaries, competing
directly with Vancouver and Evergreen districts across the Columbia River in Washington.</li>
<li><strong>Willamette Valley &amp; Central Oregon (Eugene 4J, Springfield, Salem-Keizer, Corvallis, Bend-La Pine):</strong>
University and regional-hub districts offer structured step-and-lane ladders and strong health
insurance pools, though Bend’s housing costs have climbed sharply relative to base pay.</li>
<li><strong>Southern, Coastal and Eastern Oregon:</strong> Smaller rural districts generally have
lower top-of-scale ceilings, though many offer 6% PERS pickup, four-day school weeks or rural
recruitment incentives.</li>
</ul>`,
  benefitsHeading: "Oregon PERS, Social Security, OEBB health insurance and state taxes",
  benefitsBody: html`<p>Oregon public school teachers participate in <strong>Social Security</strong>
and the <strong>Oregon Public Employees Retirement System (PERS)</strong>. Teachers hired since August
2003 belong to the <strong>OPSRP (Oregon Public Service Retirement Plan)</strong> tier, which pairs a
defined-benefit pension (five-year vesting) with an Individual Account Program (IAP) funded by the 6%
contribution (with a small statutory redirection toward pension stability when earnings exceed
statutory thresholds). Nearly all Oregon districts obtain medical, dental and vision insurance
through the statewide <strong>Oregon Educators Benefit Board (OEBB)</strong>, with each local
contract negotiating the district’s monthly dollar cap toward premiums. Remember that Oregon levies
a relatively high personal income tax (and no general sales tax), whereas neighboring Washington
levies no personal income tax on wages—an essential factor for Portland/Vancouver commuters.</p>`,
  tips: html`<ul>
<li><strong>Always check the 6% PERS pickup rule first:</strong> Two Oregon districts with identical
printed salaries can differ by 6% in real cash compensation depending on whether the district pays
the employee’s 6% IAP contribution on top of the grid.</li>
<li><strong>Convert semester credits to quarter credits:</strong> Out-of-state teachers often qualify
for a higher Oregon lane once semester graduate credits are multiplied by 1.5 under the district’s
quarter-hour column definitions.</li>
<li><strong>Price Oregon vs. Washington income tax on the Columbia River:</strong> If you work in
Oregon you generally owe Oregon state income tax even if you live in Washington, so compare after-tax
pay plus OEBB/SEBB insurance caps carefully.</li>
</ul>`,
});

const arizona = buildStateGuide({
  code: "AZ",
  slug: "arizona-teacher-salary-guide",
  stateSlug: "arizona",
  name: "Arizona",
  title: "Arizona teacher salary guide: Prop 301 Classroom Site Fund, Phoenix metro and ASRS",
  description:
    "How Arizona teacher salary schedules work across 220+ unified, elementary and high school districts: Prop 301 Classroom Site Fund pay, override funding, ASRS retirement and live district medians.",
  summary:
    "Arizona’s Prop 301 Classroom Site Fund add-ons, district overrides, ASRS pension and live medians.",
  related: [
    "california-teacher-salary-guide",
    "colorado-teacher-salary-guide",
    "texas-teacher-salary-guide",
    "comparing-teacher-job-offers",
  ],
  lede: "Arizona operates more than 220 public school districts—spanning unified (K-12), elementary (K-8) and union high school (9-12) districts—alongside a large charter sector. Reading an Arizona teacher salary schedule requires one critical skill that catches many out-of-state applicants off guard: separating the base placement table from Proposition 301 Classroom Site Fund pay, which can add thousands of dollars on top of base salary.",
  structureHeading: "How Arizona teacher salary schedules are structured",
  structureBody: html`<p>Arizona does not mandate a statewide teacher salary grid; each local
governing board adopts its own placement schedule and pay-for-performance rules:</p>
<ul>
<li><strong>Base placement schedule plus Prop 301 (Classroom Site Fund):</strong> Funded by a
statewide 0.6% sales tax dedicated to public education, Arizona’s Classroom Site Fund (commonly
called “Prop 301” or “301 pay”) distributes recurring annual dollars to districts for base salary
add-ons and performance/menu pay. Some Arizona districts print Prop 301 base dollars directly inside
their placement schedule while listing performance-pay payouts separately; others exclude all Prop
301 money from the main table and list an estimated annual Prop 301 add-on in the footnotes. Always
check whether 301 pay is inside or outside the numbers you are comparing!</li>
<li><strong>Hiring placement grids vs. step ladders:</strong> Many Arizona districts publish a
<em>Initial Placement Schedule</em> (showing starting pay by degree—BA, BA+15, BA+30, MA, MA+15,
MA+30, Doctorate—and up to 5–12 years of credited incoming experience) rather than a guaranteed
automatic step grid; continuing teachers then receive annual percentage or flat-dollar raises voted
by the governing board each spring.</li>
<li><strong>Local Maintenance &amp; Operations (M&amp;O) overrides:</strong> Because state equalization
funding is modest, voter-approved local M&amp;O overrides (up to 15% of the district’s revenue control
limit) play a decisive role in funding competitive teacher raises and smaller class sizes.</li>
<li><strong>High school vs. elementary vs. unified districts:</strong> In metro Phoenix, standalone
union high school districts (such as Phoenix Union, Tempe Union and Tolleson Union) often post higher
salary ranges than neighboring K-8 elementary districts because high school funding weights and
local property tax bases differ.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Arizona",
  regionalBody: html`<p>Metro Phoenix and Tucson account for the vast majority of Arizona’s public
school enrollment and recruiting competition:</p>
<ul>
<li><strong>Phoenix East Valley &amp; Metro (Chandler, Gilbert, Mesa, Scottsdale, Tempe Union, Phoenix Union, Peoria, Deer Valley, Kyrene, Paradise Valley):</strong>
Large East and North Valley unified and union high school districts lead Arizona in total teacher
compensation, combining competitive base schedules with substantial Prop 301 payouts, hard-to-fill
STEM/SPED stipends and voter-approved M&amp;O overrides.</li>
<li><strong>Tucson metro (Tucson Unified / TUSD, Catalina Foothills, Vail, Marana, Amphitheater):</strong>
Southern Arizona districts offer lower housing costs than metro Phoenix alongside distinct suburban
and urban placement tables, with strong demand for bilingual and special education teachers.</li>
<li><strong>Northern &amp; Rural Arizona (Flagstaff, Prescott, Yuma, rural counties):</strong> High-cost
mountain towns like Flagstaff and Sedona face steep housing-to-pay gaps, while rural border and
tribal-adjacent districts often rely on recruitment stipends, housing subsidies or four-day weeks.</li>
</ul>`,
  benefitsHeading: "ASRS retirement, Social Security and flat state income tax",
  benefitsBody: html`<p>Arizona public school teachers participate in <strong>Social
Security</strong> and the <strong>Arizona State Retirement System (ASRS)</strong>, a statewide
defined-benefit pension funded by an equal 50/50 split between employee and employer contributions
(rates adjust slightly each fiscal year based on actuarial funding, and benefits include long-term
disability coverage). Note that ASRS employee contribution rates are higher than in many Social-Security
states because of the 50/50 cost-sharing statute—a deduction worth budgeting for alongside Arizona’s
low flat 2.5% state personal income tax. Health insurance plans vary by district, with many Phoenix
metro districts covering employee-only coverage fully while family tiers carry higher monthly costs.</p>`,
  tips: html`<ul>
<li><strong>Ask for base pay + Prop 301 total in writing:</strong> Never compare two Arizona districts
on raw table numbers alone without confirming whether each table includes or excludes Classroom Site
Fund (Prop 301) base and performance pay.</li>
<li><strong>Check whether the district has an active M&amp;O override:</strong> Voter-approved local
overrides sustain teacher pay in Arizona; districts whose overrides recently passed generally have
stronger multi-year raise stability.</li>
<li><strong>Account for the 50/50 ASRS contribution rate:</strong> When moving from a low-contribution
pension state, calculate net paycheck impact from ASRS’s statutory 50/50 employee contribution alongside
Arizona’s low 2.5% flat state income tax.</li>
</ul>`,
});

export const WEST_NE_STATE_GUIDES: Guide[] = [connecticut, maryland, oregon, arizona];
