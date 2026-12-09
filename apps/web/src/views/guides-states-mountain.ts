/**
 * Nhóm 7 bài hướng dẫn lương giáo viên chuyên sâu vùng Miền Tây & Núi Đá (D-204):
 * Nevada, Utah, Idaho, Montana, New Mexico, Wyoming và Alaska.
 * Mọi số liệu bang/học khu đều tính trực tiếp từ D1 qua `buildStateGuide`; phần thể chế chỉ nêu
 * luật lương, đàm phán và hưu trí thực tế của từng bang.
 */
import { html } from "hono/html";
import type { Guide } from "./guide-helpers";
import { buildStateGuide } from "./guides-states";

const nevada = buildStateGuide({
  code: "NV",
  slug: "nevada-teacher-salary-guide",
  stateSlug: "nevada",
  name: "Nevada",
  title: "Nevada teacher salary guide: 17 county districts, CCSD, no income tax and NVPERS",
  description:
    "How Nevada teacher salary schedules work across all 17 county school districts: Clark County (CCSD) and Washoe County bargaining, zero state income tax, non-Social-Security NVPERS and live medians.",
  summary:
    "17 county-wide Nevada districts, CCSD’s professional growth grid, zero income tax and NVPERS.",
  related: [
    "california-teacher-salary-guide",
    "arizona-teacher-salary-guide",
    "utah-teacher-salary-guide",
    "teacher-pension-and-social-security-by-state",
  ],
  lede: "Nevada organizes public K-12 education into just 17 county-wide school districts—anchored by Clark County School District (CCSD, one of the five largest school systems in the nation) and Washoe County School District (Reno-Sparks). Reading a Nevada salary table requires understanding how zero state personal income tax interacts with Nevada’s non-Social-Security PERS pension and how districts structure professional-growth column advancement.",
  structureHeading: "How Nevada teacher salary schedules are structured",
  structureBody: html`<p>Each of Nevada’s 17 county school boards bargains locally with its
recognized educators’ association under Nevada Revised Statutes Chapter 288, producing distinct local
salary grids:</p>
<ul>
<li><strong>Clark County’s Professional Growth System (PGS):</strong> Unlike traditional university-only
credit grids, CCSD pairs a structured column-and-step table with its Professional Growth System,
allowing teachers to earn Contact Units (CUs) through approved professional development, graduate
coursework or advanced degrees to advance across columns.</li>
<li><strong>Traditional credit columns in Washoe and rural counties:</strong> Washoe County (WCSD)
and smaller rural counties (such as Carson City, Douglas, Lyon and Elko) typically publish multi-lane
grids spanning BA, BA+16/32, MA, MA+16/32 and Doctorate/Specialist tiers.</li>
<li><strong>Employer-paid vs. shared NVPERS pay scales:</strong> Nevada contracts frequently publish
two parallel salary tables—an <strong>Employer-Paid PERS</strong> schedule (lower printed gross pay
because the district pays the entire statutory PERS contribution) and an <strong>Employee/Employer-Paid
PERS</strong> schedule (higher printed gross pay where the teacher pays half of the statutory PERS
contribution through payroll deduction). Always confirm which table you are reading before comparing
Nevada pay against California, Arizona or Utah!</li>
<li><strong>State funding boosts and hard-to-staff incentives:</strong> Nevada’s Pupil-Centered
Funding Plan and targeted legislative salary allocations have supported recent across-the-board
schedule raises alongside recruitment stipends for Title I, special education and rural schools.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Nevada’s 17 counties",
  regionalBody: html`<p>Population concentration makes Nevada a two-metro plus rural-county market:</p>
<ul>
<li><strong>Southern Nevada (Clark County / CCSD):</strong> Serving Las Vegas, Henderson and North Las
Vegas, CCSD employs the overwhelming majority of Nevada teachers and sets the benchmark for urban
recruiting, Title I incentives and multilingual/special-education supplements.</li>
<li><strong>Northern Nevada (Washoe County, Carson City, Douglas, Storey):</strong> Reno-Sparks and
Lake Tahoe-adjacent counties compete with northern California districts across the Sierra border,
maintaining competitive mid-career columns while balancing rising regional housing costs.</li>
<li><strong>Rural &amp; Mining Counties (Elko, Humboldt, Nye, Churchill, Lyon):</strong> Rural
counties often advertise four-day school weeks, full outside-experience placement or housing
assistance to attract educators to remote communities.</li>
</ul>`,
  benefitsHeading: "Zero state income tax, NVPERS (non-Social-Security) and health plans",
  benefitsBody: html`<p>Nevada levies <strong>no state personal income tax</strong>, giving teachers a
substantial take-home advantage relative to neighboring California and Oregon. Nevada public school
teachers belong to the <strong>Public Employees’ Retirement System of Nevada (NVPERS)</strong> and
<strong>do not participate in Social Security</strong> (teachers pay Medicare tax, not the 6.2% OASDI
Social Security tax). NVPERS provides a defined-benefit pension (five-year vesting) funded at high
statutory rates shared between employer and employee—or paid wholly by the employer on an
employer-paid schedule. Health benefits are negotiated locally (for example, through the Teachers
Health Trust in Clark County or district health trusts in Washoe and rural counties).</p>`,
  tips: html`<ul>
<li><strong>Check Employer-Paid vs. Shared PERS tables immediately:</strong> A Nevada PDF can print
two tables differing by double-digit percentages solely because of how NVPERS contributions are
booked—compare net pay after PERS, not just headline gross numbers.</li>
<li><strong>Verify how out-of-state experience transfers:</strong> CCSD and Washoe periodically adjust
their caps on credited incoming teaching years during recruitment drives—confirm your exact step in
writing before relocating.</li>
<li><strong>Weigh zero income tax against NVPERS non-Social-Security rules:</strong> Check how
NVPERS vesting and Social Security rules fit your long-term retirement timeline if you split a career
across states.</li>
</ul>`,
});

const utah = buildStateGuide({
  code: "UT",
  slug: "utah-teacher-salary-guide",
  stateSlug: "utah",
  name: "Utah",
  title: "Utah teacher salary guide: Wasatch Front districts, Educator Salary Adjustment and URS",
  description:
    "How Utah teacher salary schedules work across 41 school districts: legislative Educator Salary Adjustments (ESA), Wasatch Front suburban grids, URS Tier 2 retirement and live district medians.",
  summary:
    "Utah’s 41 districts, state Educator Salary Adjustment add-ons, Wasatch Front pay and URS Tier 2.",
  related: [
    "colorado-teacher-salary-guide",
    "nevada-teacher-salary-guide",
    "idaho-teacher-salary-guide",
    "teacher-starting-salary",
  ],
  lede: "Utah operates 41 public school districts—including massive, fast-growing Wasatch Front suburban systems like Alpine, Davis, Granite, Jordan and Canyons—and layers a recurring state legislative Educator Salary Adjustment (ESA) onto local district pay tables. Comparing Utah districts means checking whether ESA dollars are folded into the published grid, how credit lanes reward graduate work, and how URS Tier 2 retirement works.",
  structureHeading: "How Utah teacher salary schedules are structured",
  structureBody: html`<p>Each Utah local board of education negotiates or adopts its own certified
salary schedule alongside state-earmarked teacher compensation dollars:</p>
<ul>
<li><strong>Educator Salary Adjustment (ESA):</strong> The Utah Legislature funds a permanent,
state-earmarked annual salary adjustment paid to qualifying licensed classroom educators (plus
associated retirement and FICA benefits). Some districts print ESA directly inside every cell of
their salary table, while others print a local base grid and list the state ESA add-on as a separate
column or footnote—verify whether ESA is included before comparing two Utah schedules.</li>
<li><strong>Multi-lane credit progression:</strong> Most Wasatch Front schedules feature structured
lanes such as <strong>BS/BA</strong>, <strong>BS+20/24</strong>, <strong>MS/MA</strong>,
<strong>MS+20/30</strong>, <strong>MS+40/60</strong> and <strong>Doctorate</strong>, with 15 to 20+
experience steps and additional longevity increments at senior years.</li>
<li><strong>Teacher and Student Success Act (TSSA) &amp; optional extra days:</strong> Districts
frequently pair base schedules with extra paid professional-development days, extended-day contracts
or legislative stipends for high-demand secondary math, science and special education endorsements.</li>
<li><strong>Local association negotiations:</strong> Utah school boards and local education
associations negotiate compensation packages, leave policies and benefit-sharing annually or on
multi-year calendars.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Utah’s 41 districts",
  regionalBody: html`<p>Enrollment density along the Wasatch Front and resort-county property values
drive Utah’s salary spread:</p>
<ul>
<li><strong>Resort &amp; Mountain Districts (Park City, Grand, Summit County):</strong> High local
property tax bases and elevated mountain housing costs push districts like Park City to the top of
Utah’s starting and top-of-scale tables.</li>
<li><strong>Wasatch Front Metro (Canyons, Salt Lake City, Jordan, Granite, Davis, Alpine, Nebo, Provo, Weber, Ogden):</strong>
These large suburban and urban districts compete intensely for Utah university graduates and transfer
teachers, maintaining strong starting salaries and deep lane progressions.</li>
<li><strong>Southern &amp; Rural Utah (Washington County / St. George, Iron, Cache, rural counties):</strong>
Fast-growing St. George and Cache Valley offer structured schedules with lower living costs than Salt
Lake County, while small rural districts rely on state equalization and rural stipends.</li>
</ul>`,
  benefitsHeading: "Utah Retirement Systems (URS), Social Security and flat income tax",
  benefitsBody: html`<p>Utah public school teachers participate in <strong>Social Security</strong>
and the <strong>Utah Retirement Systems (URS)</strong>. Teachers entering public service since July
2011 enroll in <strong>URS Tier 2</strong>, choosing between the <strong>Tier 2 Hybrid Plan</strong>
(combining a modest defined-benefit pension with a 401(k) defined-contribution component funded by
employer contributions) and the <strong>Tier 2 Defined Contribution Plan</strong> (a 100% employer-funded
401(k) account with four-year vesting). Utah levies a flat state personal income tax (dedicated by
constitutional rule to public education and related programs), and health-insurance employer shares
are negotiated locally—often covering a large share of family coverage in major Wasatch Front
districts.</p>`,
  tips: html`<ul>
<li><strong>Confirm whether ESA is included in the printed numbers:</strong> Always check the header
or footnote of a Utah schedule PDF so you do not double-count or overlook the state Educator Salary
Adjustment.</li>
<li><strong>Compare family health-insurance subsidies across Wasatch Front districts:</strong> Family
medical plan premiums differ substantially among Alpine, Davis, Granite, Jordan, Canyons and Salt
Lake City—ask HR for the exact monthly employee deduction table.</li>
<li><strong>Understand URS Tier 2 plan choice within your first year:</strong> New Utah teachers have
a one-year window to choose between the Tier 2 Hybrid and Defined Contribution plans; compare vesting
and career length before the irrevocable election deadline.</li>
</ul>`,
});

const idaho = buildStateGuide({
  code: "ID",
  slug: "idaho-teacher-salary-guide",
  stateSlug: "idaho",
  name: "Idaho",
  title: "Idaho teacher salary guide: Career Ladder funding, local levies and PERSI",
  description:
    "How Idaho teacher salary schedules work across 115+ districts: the statutory Career Ladder (Residency, Professional, Advanced Professional), Boise/West Ada pay, PERSI pension and live medians.",
  summary:
    "Idaho’s Career Ladder funding rungs, local supplemental levies, PERSI retirement and live medians.",
  related: [
    "washington-teacher-salary-guide",
    "utah-teacher-salary-guide",
    "montana-teacher-salary-guide",
    "oregon-teacher-salary-guide",
  ],
  lede: "Idaho funds public teacher pay through a statewide statutory Career Ladder (Residency, Professional and Advanced Professional rungs) while leaving final salary schedules to local collective bargaining across more than 115 school districts. Because local supplemental property-tax levies play a major role above the state funding allocation, pay varies noticeably between the Treasure Valley (Boise/Meridian), resort towns and rural counties.",
  structureHeading: "How Idaho teacher salary schedules are structured",
  structureBody: html`<p>Idaho Code § 33-1004B establishes the state Career Ladder allocation model,
which strongly shapes how local districts design their bargained schedules:</p>
<ul>
<li><strong>Career Ladder funding rungs:</strong> The state allocates teacher salary funding across
three main progression tiers—<strong>Residency</strong> (early-career rungs 1–3),
<strong>Professional</strong> (mid-career rungs 1–5) and <strong>Advanced Professional</strong>
(veteran rungs requiring sustained performance and leadership criteria)—plus state allocations for
holding a bachelor’s + 24 credits or a master’s degree.</li>
<li><strong>Local district grids vs. Career Ladder alignment:</strong> Smaller rural districts often
mirror the state Career Ladder rungs directly, while larger districts (such as Boise and West Ada)
bargain richer multi-column schedules with BA, BA+24, MA, MA+12/24/36 and Doctorate lanes funded by
local supplemental levies.</li>
<li><strong>Education-allocation rules:</strong> State education add-ons tie closely to BA+24 and MA
attainment; check whether your target district rewards additional post-master’s columns (MA+24,
MA+36/45) with local levy funds.</li>
<li><strong>Annual local negotiations:</strong> Idaho districts negotiate salaries and benefits with
local education associations each spring under Idaho’s statutory bargaining timelines, publishing
updated tables ahead of the new school year.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Idaho",
  regionalBody: html`<p>Supplemental levy capacity, population growth and border-state competition
create distinct regional tiers across Idaho:</p>
<ul>
<li><strong>Treasure Valley (Boise Independent, West Ada, Nampa, Vallivue, Caldwell, Kuna):</strong>
Boise and West Ada—Idaho’s two largest districts—anchor the state’s pay market with full step-and-lane
tables, competitive starting salaries and structured extracurricular stipends.</li>
<li><strong>Resort &amp; North Idaho Corridors (Blaine County / Sun Valley, Coeur d’Alene, Post Falls, Lake Pend Oreille, Moscow):</strong>
Blaine County sits near the top of Idaho pay tables due to high property values and resort housing
costs, while North Idaho districts compete directly with Spokane-area Washington districts just across
the state line.</li>
<li><strong>Eastern &amp; Rural Idaho (Idaho Falls, Bonneville, Pocatello/Chubbuck, Twin Falls, rural districts):</strong>
Regional hubs offer steady schedules and affordable housing, while small rural districts frequently
use four-day school weeks and state rural educator incentives.</li>
</ul>`,
  benefitsHeading: "PERSI pension, Social Security and health benefits",
  benefitsBody: html`<p>Idaho public school teachers participate in <strong>Social Security</strong>
and the <strong>Public Employee Retirement System of Idaho (PERSI)</strong>, a traditional
defined-benefit pension plan with five-year vesting complemented by the optional PERSI Choice 401(k)
plan. Idaho also expanded state funding in recent budget cycles to bring public school districts into
the state employee health insurance pool (or fund equivalent district insurance allocations),
meaningfully reducing out-of-pocket medical costs for many Idaho educators.</p>`,
  tips: html`<ul>
<li><strong>Verify how your district treats Advanced Professional placement:</strong> Moving into
Idaho’s Advanced Professional tier requires meeting statutory performance and leadership indicators—
ask HR how incoming experienced teachers are evaluated for placement.</li>
<li><strong>Check supplemental levy stability:</strong> Many Idaho districts rely on two-year voter-approved
supplemental levies to fund pay above the state Career Ladder; check the district’s levy history.</li>
<li><strong>Compare North Idaho vs. Eastern Washington carefully:</strong> Washington has no personal
income tax and higher top-of-scale tables, while Idaho offers lower property/living costs in many
communities—compare full after-tax pay and commuting costs.</li>
</ul>`,
});

const montana = buildStateGuide({
  code: "MT",
  slug: "montana-teacher-salary-guide",
  stateSlug: "montana",
  name: "Montana",
  title: "Montana teacher salary guide: 400+ districts, local bargaining and Montana TRS",
  description:
    "How Montana teacher salary schedules work across elementary, high school and K-12 districts: local collective bargaining, TEACH Act incentives, Bozeman/Missoula/Billings pay and Montana TRS.",
  summary:
    "Montana’s local bargaining grids, TEACH Act starting-pay incentives, metro vs. rural tiers and TRS.",
  related: [
    "idaho-teacher-salary-guide",
    "wyoming-teacher-salary-guide",
    "north-dakota-teacher-salary-guide",
    "washington-teacher-salary-guide",
  ],
  lede: "Montana maintains more than 400 public school districts—spanning separate elementary, high school and unified K-12 boards—each negotiating its own teacher salary schedule locally. With zero general sales tax, surging housing costs in western university/resort valleys and targeted state starting-pay incentives under the TEACH Act, comparing Montana districts means balancing base grids against local housing and benefits.",
  structureHeading: "How Montana teacher salary schedules are structured",
  structureBody: html`<p>Montana has no mandatory statewide teacher salary schedule; local boards of
trustees and educator unions (affiliated primarily with MFPE) bargain master contracts under Montana
public-sector labor law:</p>
<ul>
<li><strong>Index-based step-and-lane matrices:</strong> Many Montana schedules use a classic
<em>base-index</em> matrix (where BA Step 1 equals 1.000 and every higher step and lane is a fixed
multiplier—such as 1.04, 1.08, up to 2.00+—so raising the BA base cell automatically lifts every cell
in the grid proportionately).</li>
<li><strong>Graduate-credit columns (BA to MA+45/60):</strong> Urban and suburban districts in
Billings, Missoula, Bozeman, Helena, Great Falls and Kalispell publish multi-lane grids rewarding
every 10 to 15 semester credits beyond a bachelor’s and master’s degree.</li>
<li><strong>TEACH Act (Tomorrow’s Educators Are Coming Home):</strong> Montana enacted state
financial incentives encouraging districts to raise base starting pay for newly licensed teachers—
helping lift entry steps in rural and mid-sized districts that historically trailed regional neighbors.</li>
<li><strong>187-day typical contract:</strong> Standard Montana teacher contracts typically run around
187 work days (including Pupil-Instruction-Related / PIR professional development days).</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Montana",
  regionalBody: html`<p>Local property tax bases and western Montana’s rapid population growth divide
the state into clear regional pay markets:</p>
<ul>
<li><strong>Major Class AA Cities (Billings, Missoula, Bozeman, Helena, Great Falls, Kalispell, Butte):</strong>
Montana’s largest cities maintain the deepest credit lanes and highest top-of-scale salaries, though
housing affordability in Bozeman, Missoula and the Flathead Valley has become a major factor in real
purchasing power.</li>
<li><strong>Suburban &amp; Resort Valleys (Belgrade, Whitefish, Columbia Falls, Big Sky, Laurel):</strong>
Fast-growing valley districts compete directly with adjacent Class AA cities and often emphasize
competitive starting steps and strong employer health contributions.</li>
<li><strong>Eastern &amp; Rural Montana:</strong> Small rural and frontier K-12 districts often offer
lower top-of-scale pay than urban hubs, but frequently provide teacher housing, four-day weeks,
loan-repayment eligibility or full experience credit to recruit educators.</li>
</ul>`,
  benefitsHeading: "Montana TRS retirement, Social Security and health benefits",
  benefitsBody: html`<p>Montana public school teachers participate in both <strong>Social
Security</strong> and the <strong>Montana Teachers’ Retirement System (TRS)</strong>, a defined-benefit
pension plan with five-year vesting and Tier 1 (pre-July 2013) vs. Tier 2 (July 2013 and later)
retirement-age and benefit formulas. Health insurance is negotiated locally—many districts belong to
statewide public-school insurance trusts (such as MUST / Montana Unified School Trust), and employer
monthly contributions toward health premiums vary considerably between Class AA cities and smaller
rural boards.</p>`,
  tips: html`<ul>
<li><strong>Check whether the schedule uses an index matrix:</strong> Index-based Montana schedules
protect mid-career and veteran pay whenever the BA base rises, preventing step compression.</li>
<li><strong>Price housing alongside gross pay in western valleys:</strong> Comparing Billings, Great
Falls or Helena against Bozeman or Whitefish requires factoring in sharp differences in rent and home
prices.</li>
<li><strong>Ask rural districts about teacher housing and loan repayment:</strong> Many small Montana
districts offer subsidized district housing or qualify teachers for state/federal rural educator loan
assistance.</li>
</ul>`,
});

const newMexico = buildStateGuide({
  code: "NM",
  slug: "new-mexico-teacher-salary-guide",
  stateSlug: "new-mexico",
  name: "New Mexico",
  title: "New Mexico teacher salary guide: Three-Tiered Licensure minimums, APS and ERB",
  description:
    "How New Mexico teacher salary schedules work across 89 school districts: statutory Level 1/2/3-A minimum floors, Albuquerque (APS) & Santa Fe pay, NMERB pension and live district medians.",
  summary:
    "New Mexico’s Level 1/2/3-A statutory minimum pay tiers, local bargaining, NMERB pension and medians.",
  related: [
    "arizona-teacher-salary-guide",
    "colorado-teacher-salary-guide",
    "texas-teacher-salary-guide",
    "teacher-starting-salary",
  ],
  lede: "New Mexico operates 89 public school districts under one of the clearest statutory career-tier pay systems in the country: Three-Tiered Licensure (Level 1, Level 2 and Level 3-A). Because the New Mexico Legislature raised the statutory minimum salary floors for all three licensure levels significantly in recent years, New Mexico offers highly competitive starting and mid-career pay relative to regional living costs.",
  structureHeading: "How New Mexico teacher salary schedules are structured",
  structureBody: html`<p>New Mexico Statutes Annotated (NMSA § 22-10A) establish mandatory minimum
salaries tied to three progressive teaching license tiers rather than a traditional degree-only grid:</p>
<ul>
<li><strong>Level 1 (Provisional / Beginning Teacher):</strong> Applies to newly licensed educators
during their first three to five years of classroom teaching, anchored by a statewide statutory
minimum salary floor.</li>
<li><strong>Level 2 (Professional Teacher):</strong> Earned after at least three full years at Level
1 and successful completion of New Mexico’s Professional Development Dossier (PDD) or equivalent
micro-credential pathway—triggering a mandatory statutory jump in minimum base pay.</li>
<li><strong>Level 3-A (Master Teacher):</strong> Earned after at least three full years at Level 2
plus a master’s degree (or National Board Certification) and an approved Level 3-A dossier—triggering
a second major statutory jump in minimum base salary.</li>
<li><strong>Local district steps above statutory floors:</strong> Individual districts (including
Albuquerque Public Schools, Las Cruces, Rio Rancho and Santa Fe) build annual experience steps on top
of the Level 1, Level 2 and Level 3-A floors through local collective bargaining under New Mexico’s
Public Employee Bargaining Act (PEBA).</li>
</ul>`,
  regionalHeading: "Regional pay patterns across New Mexico",
  regionalBody: html`<p>State equalization funding (the SEG formula) keeps base floors uniform across
all 89 districts, while metro bargaining and local oil-and-gas/federal corridors add regional nuance:</p>
<ul>
<li><strong>Albuquerque &amp; Rio Rancho Metro (Albuquerque Public Schools / APS, Rio Rancho):</strong>
APS is by far the largest employer in New Mexico, offering structured multi-step ladders within each
licensure tier plus stipends for bilingual, TESOL and special education endorsements.</li>
<li><strong>Northern New Mexico (Santa Fe, Los Alamos, Taos):</strong> Los Alamos Public Schools and
Santa Fe maintain high top-of-scale pay to compete with national-lab employers and offset higher
northern housing costs.</li>
<li><strong>Southern &amp; Southeastern New Mexico (Las Cruces, Gadsden, Hobbs, Carlsbad, Roswell):</strong>
Border and Permian Basin districts compete aggressively with El Paso and West Texas ISDs, pairing
New Mexico’s strong Level 2/3-A floors with local recruitment incentives and extended-learning pay.</li>
</ul>`,
  benefitsHeading: "NMERB retirement, Social Security and health benefits",
  benefitsBody: html`<p>New Mexico public school teachers participate in both <strong>Social
Security</strong> and the <strong>New Mexico Educational Retirement Board (NMERB)</strong>, a
defined-benefit pension plan with five-year vesting and tiered retirement-age rules based on hire date.
Note that both employees and districts contribute substantial statutory percentages to NMERB (helping
improve long-term pension solvency). Most districts outside Albuquerque participate in the statewide
<strong>New Mexico Public Schools Insurance Authority (NMPSIA)</strong> for health, dental and vision
coverage, with state statutory rules setting tiered employer premium subsidies based on salary band
(higher employer subsidy percentages for lower salary brackets).</p>`,
  tips: html`<ul>
<li><strong>Submit your Level 2 and Level 3-A dossiers on schedule:</strong> Advancing from Level 1 to
Level 2 and Level 3-A triggers the largest guaranteed pay raises in New Mexico—missing a dossier
window delays a major statutory base-pay increase by a full year.</li>
<li><strong>Use National Board Certification as a Level 3-A shortcut:</strong> Teachers who hold
National Board Certification can qualify for Level 3-A licensure without a master’s degree under New
Mexico rules.</li>
<li><strong>Compare New Mexico vs. El Paso / West Texas net pay:</strong> Weigh New Mexico’s high
statutory Level 2/3-A base floors and NMERB/Social Security coverage against Texas’s zero state
income tax and non-Social-Security TRS structure.</li>
</ul>`,
});

const wyoming = buildStateGuide({
  code: "WY",
  slug: "wyoming-teacher-salary-guide",
  stateSlug: "wyoming",
  name: "Wyoming",
  title: "Wyoming teacher salary guide: 48 districts, zero income tax, regional cost and WRS",
  description:
    "How Wyoming teacher salary schedules work across all 48 school districts: state block-grant funding, regional cost-of-living adjustments, zero state income tax, WRS pension and live medians.",
  summary:
    "All 48 Wyoming districts, block-grant funding, zero state income tax, WRS pension and live medians.",
  related: [
    "colorado-teacher-salary-guide",
    "montana-teacher-salary-guide",
    "south-dakota-teacher-salary-guide",
    "utah-teacher-salary-guide",
  ],
  lede: "Wyoming organizes public education into exactly 48 school districts funded through a constitutionally mandated, state-equalized block grant model—resulting in some of the strongest teacher salaries in the Mountain West alongside zero state personal income tax. Because Wyoming’s funding model includes regional cost-of-living adjustments, pay stays competitive even in small rural towns.",
  structureHeading: "How Wyoming teacher salary schedules are structured",
  structureBody: html`<p>Each of Wyoming’s 48 school boards adopts its own salary schedule locally
(often through collaborative interest-based negotiations with local educator associations), supported
by the state’s School Foundation Program block grant:</p>
<ul>
<li><strong>Deep step-and-lane matrices:</strong> Nearly all 48 Wyoming districts publish full
two-dimensional grids spanning <strong>BA</strong>, <strong>BA+15</strong>, <strong>BA+30</strong>,
<strong>MA</strong>, <strong>MA+15</strong>, <strong>MA+30</strong>, <strong>MA+45</strong> and
<strong>Doctorate</strong>, with 15 to 25+ vertical experience steps.</li>
<li><strong>Regional Cost Adjustment (RCA):</strong> Under Wyoming’s court-shaped funding formula,
districts receive a regional cost-of-living index adjustment so high-cost resort and energy-hub
counties receive higher state per-teacher funding than lower-cost counties.</li>
<li><strong>Employer-paid retirement pickup:</strong> A standout feature of many Wyoming school
districts is that the district pays a large portion (or all) of the employee’s statutory Wyoming
Retirement System contribution on the teacher’s behalf—boosting real take-home pay far above what
the gross grid alone suggests.</li>
<li><strong>National Board Certification state supplement:</strong> Wyoming statutes provide an
annual state-funded stipend for teachers holding active National Board Certification, paid on top
of the local district schedule.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Wyoming’s 48 districts",
  regionalBody: html`<p>Wyoming’s equalized funding keeps rural districts remarkably strong while
resort and urban hubs top the tables:</p>
<ul>
<li><strong>Teton County (Jackson Hole):</strong> High resort housing costs and the state’s highest
Regional Cost Adjustment place Teton County #1 in Wyoming base pay, though local housing affordability
still requires careful budgeting.</li>
<li><strong>Front Range &amp; Urban Centers (Laramie County #1 / Cheyenne, Natrona County #1 / Casper, Albany County #1 / Laramie, Campbell County #1 / Gillette, Sheridan County #2):</strong>
Wyoming’s largest districts offer strong step-and-lane progression, competitive health insurance and
substantially lower living costs than neighboring Colorado Front Range suburbs.</li>
<li><strong>Rural &amp; Energy-Basin Districts (Sweetwater, Sublette, Park, Fremont, Converse):</strong>
Unlike many states where rural teacher pay drops sharply, Wyoming’s block grant supports competitive
starting and veteran pay across small rural districts—many also using four-day school weeks.</li>
</ul>`,
  benefitsHeading: "Zero state income tax, WRS retirement and health insurance",
  benefitsBody: html`<p>Wyoming levies <strong>no state personal income tax</strong>, giving educators
an immediate after-tax boost compared with neighboring Colorado, Montana, Utah and Idaho. Wyoming
public school teachers participate in <strong>Social Security</strong> and the <strong>Wyoming
Retirement System (WRS)</strong> Public Employee Pension Plan (defined-benefit plan with four-year
vesting and Tier 1 vs. Tier 2 benefit rules based on September 2012 hire date). Because many Wyoming
districts pick up a substantial portion of the employee WRS contribution and subsidize local or
state health-insurance plans generously, total compensation packages in Wyoming rank among the best
in the region.</p>`,
  tips: html`<ul>
<li><strong>Verify how much of the employee WRS contribution the district pays:</strong> Districts vary
on what share of the employee WRS contribution they pick up—that pickup can add several thousand
dollars a year in net take-home pay.</li>
<li><strong>Compare Cheyenne / Laramie against Northern Colorado after tax:</strong> Living and
teaching in Wyoming avoids Colorado’s state income tax while keeping full Social Security coverage
(unlike Colorado PERA).</li>
<li><strong>Ask about National Board stipends and district housing:</strong> Especially in Teton
County and remote rural districts, check employer housing programs and Wyoming’s statutory National
Board stipend.</li>
</ul>`,
});

const alaska = buildStateGuide({
  code: "AK",
  slug: "alaska-teacher-salary-guide",
  stateSlug: "alaska",
  name: "Alaska",
  title: "Alaska teacher salary guide: geographic differentials, zero income tax and TRS",
  description:
    "How Alaska teacher salary schedules work across 54 urban and rural school districts: geographic cost differentials, Anchorage/Mat-Su/Fairbanks/bush pay, zero income tax and non-Social-Security TRS.",
  summary:
    "Alaska’s 54 urban & bush districts, geographic cost differentials, zero income tax and TRS/DCR.",
  related: [
    "washington-teacher-salary-guide",
    "hawaii-teacher-salary-guide",
    "teacher-pension-and-social-security-by-state",
    "moving-states-as-a-teacher-pay-guide",
  ],
  lede: "Alaska operates 54 public school districts spanning urban road-system hubs (Anchorage, Matanuska-Susitna, Fairbanks, Juneau, Kenai) and remote off-road Regional Educational Attendance Areas (REAAs). Reading an Alaska salary table requires understanding how zero state personal income tax, steep geographic cost-of-living differentials, subsidized bush teacher housing and Alaska’s non-Social-Security defined-contribution retirement system shape real earnings.",
  structureHeading: "How Alaska teacher salary schedules are structured",
  structureBody: html`<p>Every Alaska school district negotiates its own collective bargaining
agreement with its local teachers’ union (affiliated primarily with NEA-Alaska), creating traditional
step-and-lane schedules tailored to local living costs:</p>
<ul>
<li><strong>Wide credit-hour lanes:</strong> Alaska district grids typically run from
<strong>BA</strong> through <strong>BA+18/36</strong>, <strong>MA (or BA+54)</strong>,
<strong>MA+18/36</strong> and <strong>MA+54/Doctorate</strong>, rewarding graduate coursework
consistently across urban and rural contracts.</li>
<li><strong>District Cost Factors (geographic differentials):</strong> Alaska’s state foundation
funding formula applies statutory District Cost Factors to offset dramatically higher freight, fuel,
utility and food prices in remote coastal, Arctic and interior villages—allowing bush districts to
post higher nominal starting salaries than road-system districts.</li>
<li><strong>Relocation, signing and retention bonuses:</strong> Many rural Alaska districts offer
annual retention bonuses, airfare travel allowances and heavily subsidized district-owned teacher
housing on top of the printed salary grid.</li>
<li><strong>Standard 180- to 190-day contracts:</strong> Most Alaska teacher contracts run between
180 and 190 work days per school year.</li>
</ul>`,
  regionalHeading: "Regional pay patterns across Alaska’s 54 districts",
  regionalBody: html`<p>Road-system access versus fly-in rural communities defines Alaska’s pay
geography:</p>
<ul>
<li><strong>Road-System Urban Hubs (Anchorage, Mat-Su Borough, Fairbanks North Star, Kenai Peninsula, Juneau):</strong>
Anchorage School District (ASD) and its road-system peers offer full city amenities, strong union
contracts, multi-year step ladders and predictable medical benefits without bush freight prices.</li>
<li><strong>Coastal &amp; Hub Communities (Kodiak, Sitka, Ketchikan, Bethel / Lower Kuskokwim, Nome, Utqiaġvik / North Slope):</strong>
Hub districts often post some of the highest starting and top-of-scale base salaries in Alaska to
compensate for high local living costs and remote travel.</li>
<li><strong>Remote Off-Road REAAs (Yukon-Koyukuk, Bering Strait, Northwest Arctic, Lower Yukon):</strong>
Remote village districts combine competitive base schedules with subsidized teacher housing (often
making net savings rates high for single or dual-teacher households willing to live in bush Alaska).</li>
</ul>`,
  benefitsHeading: "Zero state income tax, Alaska TRS Tier III (DCR) and non-Social-Security rules",
  benefitsBody: html`<p>Alaska levies <strong>no state personal income tax</strong> and no statewide
sales tax (and eligible long-term Alaska residents receive the annual Permanent Fund Dividend).
However, teachers relocating to Alaska must study retirement carefully: Alaska public school teachers
<strong>do not participate in Social Security</strong>, and since July 2006 newly hired teachers enter
<strong>Alaska TRS Tier III — the Defined Contribution Retirement (DCR) Plan</strong> rather than a
traditional defined-benefit pension. Under TRS Tier III, both the employee and the district contribute
statutory percentages into an individual investment account (plus an HRA retiree medical account and
occupational disability coverage). Comparing an Alaska offer against Washington or Oregon requires
factoring in the lack of both Social Security and a traditional defined-benefit pension.</p>`,
  tips: html`<ul>
<li><strong>Price the lack of Social Security + defined-benefit pension:</strong> Because Alaska TRS
Tier III is a non-Social-Security defined-contribution plan, budget extra personal 403(b)/457(b)
savings out of your tax-free take-home pay.</li>
<li><strong>Ask bush districts for exact housing and utility costs:</strong> In remote Alaska
districts, subsidized teacher housing and utility allowances can easily equal tens of thousands of
dollars per year in real value.</li>
<li><strong>Confirm incoming experience step caps:</strong> Alaska districts vary widely on how many
years of outside teaching experience they credit—many rural districts credit more years than urban
road-system districts.</li>
</ul>`,
});

export const MOUNTAIN_STATE_GUIDES: Guide[] = [
  nevada,
  utah,
  idaho,
  montana,
  newMexico,
  wyoming,
  alaska,
];
