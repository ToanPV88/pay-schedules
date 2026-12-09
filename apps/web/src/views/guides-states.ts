/**
 * Nhóm bài "State-by-state teacher pay guides" (5 bài chuyên sâu, D-190): California, Texas,
 * New York, Ohio và Washington. Mỗi bài kết hợp đặc thù thể chế thật của bang (luật lương, cấu trúc
 * bảng, công đoàn/hợp đồng, lương hưu) với số liệu và biểu đồ tính trực tiếp từ D1.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { type GuideData, type StateGuideDetail, statesBy } from "../guides";
import { ordinal } from "../ranks";
import { barChart, distributionChart } from "./guide-chart";
import {
  about,
  count,
  distributionTable,
  districtTable,
  type Guide,
  methodologyNote,
  noData,
  pct,
  signed,
  times,
} from "./guide-helpers";
import type { Html } from "./layout";

export interface StateGuideConfig {
  code: string;
  slug: string;
  stateSlug: string;
  name: string;
  title: string;
  description: string;
  summary: string;
  related: string[];
  lede: string;
  structureHeading: string;
  structureBody: Html;
  regionalHeading: string;
  regionalBody: Html;
  benefitsHeading: string;
  benefitsBody: Html;
  tips: Html;
}

function stateRank(
  d: GuideData,
  code: string,
  pick: (s: GuideData["states"][number]) => number | null,
): { rank: number; total: number } | null {
  const ranked = statesBy(d.states, pick);
  const idx = ranked.findIndex((s) => s.code === code);
  return idx < 0 ? null : { rank: idx + 1, total: ranked.length };
}

function stateSnapshot(cfg: StateGuideConfig, d: GuideData): Html {
  const local: StateGuideDetail | undefined = d.stateDetails.get(cfg.code);
  if (!local || local.districts === 0) {
    return html`<p class="muted">Live ${cfg.name} district statistics appear here automatically from
published schedules on ${SITE_NAME}. Browse <a href="/${cfg.stateSlug}">${cfg.name} salary
schedules</a> for the latest district tables.</p>`;
  }
  const rs = stateRank(d, cfg.code, (s) => s.medianStart);
  const rm = stateRank(d, cfg.code, (s) => s.medianMax);
  const sixShare =
    local.sixFigureBase === 0 ? null : local.sixFigureDistricts / local.sixFigureBase;
  const rankNote =
    rs && rm
      ? html` Among states with at least five published districts on ${SITE_NAME}, ${cfg.name} ranks
<strong>${ordinal(rs.rank)} of ${rs.total}</strong> for median starting pay and
<strong>${ordinal(rm.rank)} of ${rm.total}</strong> for median top of scale.`
      : "";
  // So sánh trung vị của bang với trung vị toàn site và các bang dẫn đầu.
  // Bang chủ yếu dùng bảng 1 cột (vd. Texas: start ít hơn nhiều so với max) thì so theo đỉnh bảng.
  const useMaxPeers =
    !local.start?.p50 || (local.max !== null && local.start.count < Math.min(5, local.districts));
  const peerMetricLabel = useMaxPeers ? "top-of-scale pay" : "starting pay";
  const peerRows: { label: string; cents: number; highlight?: boolean }[] = [];
  if (useMaxPeers) {
    if (local.max?.p50) {
      peerRows.push({ label: `${cfg.name} median`, cents: local.max.p50, highlight: true });
    }
    if (d.max?.p50) {
      peerRows.push({ label: "All-site median", cents: d.max.p50 });
    }
    for (const st of statesBy(d.states, (s) => s.medianMax).slice(0, 6)) {
      if (st.code !== cfg.code && st.medianMax) {
        peerRows.push({ label: st.name, cents: st.medianMax });
      }
    }
  } else {
    if (local.start?.p50) {
      peerRows.push({ label: `${cfg.name} median`, cents: local.start.p50, highlight: true });
    }
    if (d.start?.p50) {
      peerRows.push({ label: "All-site median", cents: d.start.p50 });
    }
    for (const st of statesBy(d.states, (s) => s.medianStart).slice(0, 6)) {
      if (st.code !== cfg.code && st.medianStart) {
        peerRows.push({ label: st.name, cents: st.medianStart });
      }
    }
  }
  peerRows.sort((a, b) => b.cents - a.cents);

  const raiseBlock =
    local.raises.compared >= 5
      ? html`<p>Across the ${count(local.raises.compared)} ${cfg.name} districts with published
schedules in two consecutive school years, ${pct(local.raises.raisedShare)} raised starting pay,
with a median year-over-year schedule shift of ${signed(local.raises.medianStartPct)} at BA step 1
and ${signed(local.raises.medianMaxPct)} at the top of the scale.</p>`
      : "";

  return html`<dl class="stats">
<div><dt>${cfg.name} districts published</dt><dd>${count(local.districts)}</dd></div>
<div><dt>Median starting pay (BA, step 1)</dt><dd>${about(local.start?.p50 ?? null)}</dd></div>
<div><dt>Median MA, step 10</dt><dd>${about(local.ma10?.p50 ?? null)}</dd></div>
<div><dt>Median top of scale</dt><dd>${about(local.max?.p50 ?? null)}</dd></div>
</dl>
<p>Across the ${count(local.districts)} ${cfg.name} public school districts published on
${SITE_NAME}, the median starting salary is <strong>${about(local.start?.p50 ?? null)}</strong>,
median master’s step 10 pay is <strong>${about(local.ma10?.p50 ?? null)}</strong>, and median
top-of-scale pay reaches <strong>${about(local.max?.p50 ?? null)}</strong>—a median career growth
multiple of ${times(local.careerMultiple?.p50 ?? null)}. ${count(local.sixFigureDistricts)} of
${count(local.sixFigureBase)} districts (${pct(sixShare)}) reach $100,000 or more in base pay.${rankNote}</p>
${raiseBlock}
${distributionChart(
  `${cfg.code.toLowerCase()}-dist`,
  `${cfg.name} teacher pay distribution`,
  `10th–90th percentile spread across published annual schedules in ${cfg.name}.`,
  [
    { label: "BA, step 1", d: local.start },
    { label: "MA, step 10", d: local.ma10 },
    { label: "Top of scale", d: local.max },
  ],
)}
${distributionTable(`${cfg.name} salary percentiles across published districts`, [
  { label: "Starting pay (BA, step 1)", d: local.start },
  { label: "Master’s, step 10", d: local.ma10 },
  { label: "Top of scale", d: local.max },
])}
${
  peerRows.length >= 2
    ? barChart(
        `${cfg.code.toLowerCase()}-peers`,
        `${cfg.name} median ${peerMetricLabel} vs. site median and leading states`,
        `Highlighted bar shows ${cfg.name} against the all-site median and leading states by ${peerMetricLabel}.`,
        peerRows,
      )
    : ""
}
<h2 id="largest-districts">Largest ${cfg.name} school districts</h2>
${
  local.largest.length > 0
    ? districtTable(
        `Largest ${cfg.name} districts by enrollment with published schedules`,
        local.largest,
        [
          { label: "Starting pay", pick: (e) => e.startBaCents },
          { label: "MA, step 10", pick: (e) => e.maStep10Cents },
          { label: "Top of scale", pick: (e) => e.maxSalaryCents },
        ],
        false,
      )
    : noData()
}
<h2 id="highest-paying">Highest-paying ${cfg.name} districts</h2>
<p>Below are the highest top-of-scale schedules currently published for ${cfg.name}. Open the full
<a href="/${cfg.stateSlug}">${cfg.name} district directory</a> to filter by city or sort every
district by starting pay, MA step 10 or maximum salary.</p>
${
  local.topMax.length > 0
    ? districtTable(
        `Highest top-of-scale teacher salaries in ${cfg.name}`,
        local.topMax,
        [
          { label: "Top of scale", pick: (e) => e.maxSalaryCents },
          { label: "Starting pay", pick: (e) => e.startBaCents },
        ],
        false,
      )
    : noData()
}`;
}

export function buildStateGuide(cfg: StateGuideConfig): Guide {
  return {
    slug: cfg.slug,
    category: "states",
    title: cfg.title,
    description: cfg.description,
    summary: cfg.summary,
    published: "2026-12-08",
    updated: "2026-12-08",
    related: cfg.related,
    body: (d) => html`<p class="lede">${cfg.lede}</p>
<h2 id="numbers">Live ${cfg.name} teacher pay benchmarks</h2>
${stateSnapshot(cfg, d)}
<h2 id="structure">${cfg.structureHeading}</h2>
${cfg.structureBody}
<h2 id="regional">${cfg.regionalHeading}</h2>
${cfg.regionalBody}
<h2 id="benefits">${cfg.benefitsHeading}</h2>
${cfg.benefitsBody}
<h2 id="checklist">Practical tips for ${cfg.name} teachers</h2>
${cfg.tips}
<p>Browse every published district table on the <a href="/${cfg.stateSlug}">${cfg.name} teacher
salary schedules page</a>, or compare specific ${cfg.name} districts side by side using
<a href="/compare">Compare</a>.</p>
${methodologyNote(`${cfg.name} medians, percentiles and district tables are recomputed from published annual teacher schedules in ${cfg.name} on this site and represent the districts covered here rather than an official state average.`)}`,
  };
}

const california = buildStateGuide({
  code: "CA",
  slug: "california-teacher-salary-guide",
  stateSlug: "california",
  name: "California",
  title: "California teacher salary guide: Form J-90, unit columns and district pay",
  description:
    "How California public school teacher salary schedules work: post-BA unit columns (BA+30 to BA+75), Basic Aid vs. LCFF districts, Form J-90 reporting, CalSTRS and live district medians.",
  summary:
    "How California’s unit-based columns, Basic Aid districts and CalSTRS shape real teacher pay.",
  related: [
    "teacher-salary-by-state",
    "six-figure-teacher-salary",
    "how-to-move-across-salary-lanes",
    "washington-teacher-salary-guide",
  ],
  lede: "California operates nearly one thousand public school districts and consistently posts some of the highest nominal teacher salaries in the United States. Yet California grids work differently from East Coast and Midwest schedules—especially in how graduate units, local property taxes and CalSTRS pension contributions shape take-home pay.",
  structureHeading: "How California salary columns work (BA + units, not just BA vs. MA)",
  structureBody: html`<p>Outside California, most districts draw a sharp line between a bachelor’s
column and a master’s column. California schedules are usually built around <strong>upper-division
or graduate semester units earned after the bachelor’s degree</strong>—for example,
<code>BA+30</code>, <code>BA+45</code>, <code>BA+60</code> and <code>BA+75</code>. Because
California’s teacher-credentialing fifth year already requires roughly 30 post-baccalaureate units,
many first-year credentialed hires immediately enter at BA+30 rather than column 1.</p>
<ul>
<li><strong>Master’s and doctorate stipends vs. columns:</strong> Some California districts require
an earned master’s degree to enter the rightmost column (such as <code>BA+75 with MA</code>);
others allow you to reach the highest base column purely through post-BA units and add a separate
$1,500 to $4,000 flat stipend for a master’s or doctorate.</li>
<li><strong>Intern and emergency-permit rows:</strong> Teachers working on a preliminary intern
credential or short-term staff permit are often placed in a lower “Non-credentialed / Column I”
track until they clear their credential requirements.</li>
<li><strong>Form J-90 transparency:</strong> California districts report their certificated salary
schedules annually to the California Department of Education via Form J-90, making statewide
district-to-district comparison unusually transparent.</li>
</ul>`,
  regionalHeading: "Basic Aid (community-funded) districts vs. LCFF districts",
  regionalBody: html`<p>Inside California, two adjacent suburban districts serving similar student
populations can pay $20,000 to $35,000 apart at the top of the schedule. A major reason is
California’s school funding split:</p>
<ul>
<li><strong>LCFF districts</strong> (the majority of California systems) receive state-equalized
per-pupil funding under the Local Control Funding Formula, with supplemental grants for high-need
student populations.</li>
<li><strong>Basic Aid (community-funded) districts</strong> collect more in local property taxes
than their state LCFF entitlement—and under California law they keep the excess locally. High-wealth
Basic Aid high school and elementary districts in the Bay Area, coastal Southern California and
Marin or San Mateo counties frequently sit at the very top of California’s salary rankings.</li>
<li><strong>Unified vs. high school districts:</strong> California splits many regions into
separate K–8 elementary districts and 9–12 union high school districts. High school districts often
have higher top-of-scale cells and different health-benefit caps than the K–8 feeder districts right
next door.</li>
</ul>`,
  benefitsHeading: "Health benefit caps, CalSTRS and Social Security",
  benefitsBody: html`<p>Two payroll details matter enormously when evaluating a California offer:</p>
<ul>
<li><strong>Hard-cap vs. fully paid health benefits:</strong> Some California districts pay 100% of
family HMO/PPO premiums (worth $20,000 to $30,000+ a year tax-free), while others impose a hard
employer cap (for example, $10,000/year) and pass the remaining $1,000+/month to the employee.
Always compare salary <em>plus</em> the district’s health-benefit contribution—not salary alone.</li>
<li><strong>CalSTRS without Social Security:</strong> California public school teachers participate
in CalSTRS and generally do <em>not</em> pay into federal Social Security (6.2% FICA). Instead,
teachers contribute roughly 10.2% to 10.25% of pensionable pay toward CalSTRS (exact rate depends on
PEPRA tier).</li>
</ul>`,
  tips: html`<ul>
<li>Confirm whether the district has a <strong>hard cap on health benefits</strong> or pays full
family premiums—this often flips which neighboring district yields higher net income.</li>
<li>Ask how many <strong>out-of-district years</strong> count for initial step placement; many
California contracts cap incoming step credit at 5 to 12 years even when desperate to hire.</li>
<li>Verify whether units earned <em>during</em> your credential program count toward BA+45/BA+60 and
keep official transcripts ready before the district’s annual reclassification deadline.</li>
</ul>`,
});

const texas = buildStateGuide({
  code: "TX",
  slug: "texas-teacher-salary-guide",
  stateSlug: "texas",
  name: "Texas",
  title: "Texas teacher salary guide: ISD schedules, stipends and TIA explained",
  description:
    "How Texas Independent School District (ISD) teacher pay works: state minimum salary schedule, single-column grids, flat master’s stipends, Teacher Incentive Allotment (TIA), TRS and live district data.",
  summary:
    "Texas ISD single-column grids, master’s stipends, TIA performance designations and TRS rules.",
  related: [
    "teacher-salary-by-state",
    "teacher-starting-salary",
    "moving-states-as-a-teacher-pay-guide",
    "comparing-teacher-job-offers",
  ],
  lede: "Texas educates more than five million public school students across over a thousand Independent School Districts (ISDs). Texas teacher schedules look strikingly different from union-bargained states: almost every ISD uses a single experience column paired with flat stipends rather than multi-column graduate grids, and state law prohibits collective bargaining for public school teachers.",
  structureHeading: "Single-column ISD grids and the Texas statutory minimum",
  structureBody: html`<p>Under Texas Education Code § 21.402, the state publishes a statutory
<strong>Minimum Salary Schedule</strong> covering 0 through 20+ years of experience. Every ISD must
pay at least that minimum—and almost all suburban and urban districts in Dallas–Fort Worth,
Houston, Austin and San Antonio pay well above the state floor.</p>
<ul>
<li><strong>One main experience column:</strong> Rather than separate BA, BA+30, MA and MA+30
columns, most Texas ISDs publish a single column running from 0 years of experience up to 25 or 30
years. That keeps entry pay simple to compare, though it produces a noticeably flatter career
multiple than lane-based schedules in Northern and Western states.</li>
<li><strong>Flat master’s and doctorate stipends:</strong> In most Texas ISDs, holding a master’s
degree adds a flat annual supplement—commonly $1,000 to $2,500 per year—rather than shifting you
into a column that widens over time.</li>
<li><strong>No collective bargaining:</strong> Texas school boards adopt annual compensation plans
each spring or summer based on state legislative funding and local tax revenue. Annual raises are
approved year by year rather than locked into multi-year union contracts.</li>
</ul>`,
  regionalHeading: "Metro competition and the Teacher Incentive Allotment (TIA)",
  regionalBody: html`<p>Because Texas metro areas contain dozens of fast-growing suburban ISDs
competing aggressively for teachers, neighboring districts publish their new-hire schedules every
spring in a closely watched regional race:</p>
<ul>
<li><strong>Starting pay vs. veteran compression:</strong> Rapidly growing suburbs around Dallas,
Houston and Austin often push starting pay well into the $60,000s, while annual step increments can
be modest ($400 to $1,000 per year). Look carefully at years 10, 15 and 20—not just year 0.</li>
<li><strong>Teacher Incentive Allotment (TIA):</strong> Created under House Bill 3, TIA allows
participating Texas districts to designate high-performing classroom teachers as
<em>Recognized</em>, <em>Exemplary</em> or <em>Master</em>—delivering state-funded annual allotments
that can add $3,000 to $32,000+ on top of base salary, with higher payouts at rural and high-need
campuses. TIA payments do not appear on the standard base salary schedule, so ask whether a target
ISD has an approved TIA system in your subject area.</li>
<li><strong>Shortage stipends:</strong> Bilingual/dual-language, special education, high school
math/science and coaching stipends are major components of Texas total compensation (check our
<a href="/coaching-stipends">coaching stipends</a> tables for Texas districts).</li>
</ul>`,
  benefitsHeading: "No state income tax, TRS ActiveCare and Social Security",
  benefitsBody: html`<p>Comparing a Texas salary against a state with income tax requires checking
three Texas-specific payroll items:</p>
<ul>
<li><strong>No state personal income tax:</strong> Texas levies zero state income tax, which boosts
take-home pay relative to high-tax states—though local property taxes for homeowners are relatively
high.</li>
<li><strong>Teacher Retirement System of Texas (TRS) and Social Security:</strong> The vast majority
of Texas ISDs do <em>not</em> participate in federal Social Security (only a small group of districts
do). Teachers contribute a statutory percentage (over 8%) to TRS instead of 6.2% FICA.</li>
<li><strong>Health insurance (TRS-ActiveCare vs. self-funded ISD plans):</strong> Employer monthly
contributions toward health insurance vary dramatically across Texas ISDs—some pay only the low
state-minimum contribution (leaving family coverage expensive), while larger districts contribute
substantially more. Always inspect the district’s benefits rate sheet.</li>
</ul>`,
  tips: html`<ul>
<li>Verify your <strong>official service record</strong> from prior districts: Texas ISDs generally
credit full-time accredited public teaching years for step placement, making lateral moves inside
Texas smoother than in states with strict 5-year caps.</li>
<li>Check whether a prospective district participates in <strong>TIA</strong> for your specific grade
and subject—and whether TIA payouts count toward TRS retirement.</li>
<li>Compare <strong>contract days</strong> (typically 187 days in Texas) and employer health
contributions side by side before choosing between two suburban ISDs $1,500 apart on base pay.</li>
</ul>`,
});

const newYork = buildStateGuide({
  code: "NY",
  slug: "new-york-teacher-salary-guide",
  stateSlug: "new-york",
  name: "New York",
  title: "New York teacher salary guide: union grids, lanes and downstate vs. upstate pay",
  description:
    "How New York public school teacher salary schedules work: multi-column credit lanes (BA through MA+60), Triborough step protections, regional spreads from Long Island and NYC to upstate, and live medians.",
  summary:
    "New York’s deep credit lanes, Triborough protections, downstate vs. upstate gaps and NYSTRS.",
  related: [
    "teacher-salary-by-state",
    "six-figure-teacher-salary",
    "how-to-move-across-salary-lanes",
    "ohio-teacher-salary-guide",
  ],
  lede: "New York consistently ranks among the highest-paying states in the nation for experienced public school teachers—yet a single statewide median hides one of the widest regional pay gaps in America. Understanding New York’s deep credit lanes, collective bargaining rules and downstate-versus-upstate divide is essential before comparing offers.",
  structureHeading: "Deep credit lanes and master’s degree certification rules",
  structureBody: html`<p>New York State requires teachers to earn a master’s degree within five
years of receiving an initial certificate to obtain a permanent/professional license. Because nearly
every career New York teacher completes graduate study, district schedules are engineered around
extensive post-graduate lane progression:</p>
<ul>
<li><strong>Wide credit ladders:</strong> Typical New York grids span BA, BA+15, BA+30, MA, MA+15,
MA+30, MA+45, MA+60 and sometimes MA+75 or Doctorate—often with 15 to 25+ steps and additional
longevity increments at years 15, 20, 25 and 30.</li>
<li><strong>Strong collective bargaining (Taylor Law &amp; Triborough Amendment):</strong> Under New
York’s Triborough Amendment, if a teachers’ union contract expires before a successor agreement is
ratified, existing terms—including scheduled step increments—generally continue in force while
bargaining continues. That protects teachers against unilateral step freezes during prolonged
negotiations.</li>
<li><strong>High career multiples:</strong> Because both steps and credit lanes pay substantially,
New York teachers routinely double their starting salary over a full career in the same district.</li>
</ul>`,
  regionalHeading: "Downstate (NYC, Long Island, Hudson Valley) vs. Upstate New York",
  regionalBody: html`<p>New York’s nearly 700 school districts fall into sharply distinct regional
pay markets:</p>
<ul>
<li><strong>Long Island (Nassau and Suffolk counties) and Lower Hudson Valley (Westchester,
Rockland, Putnam):</strong> Funded by high local property wealth and strong suburban unions, many
districts here top out well past $125,000 to $150,000+ in the highest graduate lanes—though local
housing costs and property taxes are among the highest in the nation.</li>
<li><strong>New York City (NYC Public Schools / UFT):</strong> The nation’s largest district runs a
unified schedule featuring distinct salary differentials (C1 through C6+PD, corresponding to BA,
MA and MA+30) plus longevity milestones after 5, 10, 13, 15, 18, 20 and 22 years.</li>
<li><strong>Upstate and Western New York (Buffalo, Rochester, Syracuse, Capital Region and rural
counties):</strong> Nominal salaries are substantially lower than downstate, yet moderate housing
costs mean real purchasing power is often surprisingly strong compared with downstate suburbs.</li>
</ul>`,
  benefitsHeading: "NYSTRS pension tiers, Social Security and tenure",
  benefitsBody: html`<ul>
<li><strong>Dual retirement coverage:</strong> Unlike teachers in California, Texas or Ohio, New
York public school teachers participate in <strong>both</strong> federal Social Security and a state
defined-benefit pension (NYSTRS outside NYC, or TRS of the City of New York inside NYC).</li>
<li><strong>Pension tier rules:</strong> Newer hires generally enter Tier 6, which uses tiered
employee contribution rates (3% to 6% based on earnings) and a multi-year final average salary
formula. Vesting in NYSTRS was reduced to 5 years in 2022, making early-career mobility less
punishing than before.</li>
<li><strong>Graduate tuition planning:</strong> Because New York mandates a master’s degree for
professional certification and heavily rewards MA+30 and MA+60 columns, completing approved graduate
credits early in your career produces decades of compounded base-pay and pension gains.</li>
</ul>`,
  tips: html`<ul>
<li>Check <strong>where the district credits prior experience</strong>—Long Island and Westchester
districts can be very selective and sometimes cap incoming step placement for lateral hires.</li>
<li>Verify whether your district pays <strong>per-credit stipends</strong> between full 15-credit
columns (for example, $100 per approved graduate credit earned between MA and MA+15), which lets you
collect partial lane raises every semester instead of waiting for 15 full credits.</li>
<li>Check whether <strong>APPR / in-service credits</strong> offered by local BOCES count toward
MA+30 and MA+60—they often cost far less than university graduate tuition.</li>
</ul>`,
});

const ohio = buildStateGuide({
  code: "OH",
  slug: "ohio-teacher-salary-guide",
  stateSlug: "ohio",
  name: "Ohio",
  title: "Ohio teacher salary guide: SERB contracts, indexed grids and leave terms",
  description:
    "How Ohio public school teacher salary schedules work: SERB public union contracts, indexed step-and-lane grids (BA, BA+150, MA, MA+30), work days, sick leave caps, STRS Ohio and live district medians.",
  summary:
    "Ohio’s indexed schedules, SERB collective bargaining contracts, leave caps and STRS Ohio.",
  related: [
    "teacher-salary-by-state",
    "teacher-contract-days-and-hours",
    "how-to-read-a-teacher-salary-schedule",
    "new-york-teacher-salary-guide",
  ],
  lede: "Ohio has more than six hundred public school districts and one of the most transparent public bargaining archives in the United States through the State Employment Relations Board (SERB). While Ohio’s starting pay often sits near the national middle, strong suburban schedules, indexed grids and generous sick-leave banks make mid- and late-career compensation notably competitive relative to Midwestern living costs.",
  structureHeading: "Indexed salary schedules and Ohio’s distinctive BA+150 lane",
  structureBody: html`<p>Many Ohio districts build their schedules on a <strong>base-index
system</strong>: BA Step 0 is set at <code>1.000</code>, and every other cell is a fixed index
multiplier specified in the negotiated agreement. When the union negotiates a 3% increase to the
base cell, every single step and lane rises automatically by 3%.</p>
<ul>
<li><strong>The “BA+150” (or 5-year) column:</strong> Unique to Ohio and a few neighboring states,
many schedules include a column labeled <code>BA+150</code> or <code>150 Semester Hours</code>
between BA and MA—representing 150 total undergraduate and graduate semester hours (roughly 20–30
hours past a typical 120-credit bachelor’s degree).</li>
<li><strong>Standard graduate columns:</strong> Most Ohio contracts progress through BA, BA+150,
MA, MA+15 and MA+30 (with some larger suburban districts adding MA+45 or PhD).</li>
<li><strong>Step numbering from 0:</strong> Ohio schedules frequently begin at <code>Step 0</code>
for a first-year teacher with zero years of credited experience, rather than Step 1—always check
whether a row labeled “Step 10” represents 10 completed years (11th year teaching) or 9 completed
years.</li>
</ul>`,
  regionalHeading: "Metro suburbs vs. rural counties and contract leave benefits",
  regionalBody: html`<p>Ohio’s school funding relies heavily on local property-tax levies voted on
by district residents—creating pronounced differences between wealthy suburbs around Columbus,
Cleveland and Cincinnati and rural or small-town districts:</p>
<ul>
<li><strong>Suburban rings:</strong> Suburban districts in Franklin, Delaware, Cuyahoga, Hamilton
and Warren counties often reach $95,000 to $115,000+ at the top of the MA+30/MA+45 columns, paired
with strong cost-of-living purchasing power.</li>
<li><strong>Rich contract terms beyond base pay:</strong> Because SERB archives full collective
bargaining agreements, ${SITE_NAME} also tracks exact work days, sick leave accumulation caps and
personal days across hundreds of Ohio districts—explore every district’s terms on our
<a href="/teacher-contracts/ohio">Ohio teacher contracts page</a>.</li>
<li><strong>Statutory sick leave floor:</strong> Ohio law guarantees public school employees 15
sick days per year (1.25 days per month), and many union agreements allow teachers to bank 200 to
300+ days—or unlimited days—with a retirement severance payout covering 25% to 35% of unused days.</li>
</ul>`,
  benefitsHeading: "STRS Ohio retirement, Social Security and step transfer rules",
  benefitsBody: html`<ul>
<li><strong>STRS Ohio without Social Security:</strong> Ohio public school teachers belong to the
State Teachers Retirement System of Ohio (STRS) and do not pay into federal Social Security. Ohio
teachers contribute 14% of gross salary into STRS (one of the highest employee contribution rates in
the country), matched by a 14% employer contribution—factor that 14% deduction into take-home pay
comparisons.</li>
<li><strong>Experience credit across Ohio districts:</strong> Under Ohio Revised Code § 3317.13,
districts must grant at least up to 5 years of prior Ohio public teaching credit (and up to 5 years
of military service), while many negotiated agreements credit up to 10 years or all prior years.</li>
<li><strong>Health-insurance sharing:</strong> Employee premium shares in Ohio union contracts
commonly run 10% to 20% of the total premium, often accompanied by HSA employer contributions.</li>
</ul>`,
  tips: html`<ul>
<li>Check our <a href="/teacher-contracts/ohio">Ohio teacher contracts table</a> alongside base pay:
two suburban districts with similar MA+30 ceilings can differ by 5 work days a year and 100+ days in
sick-leave accumulation caps.</li>
<li>Confirm whether your undergraduate plus post-BA credits already qualify you for the
<strong>BA+150 (5-year)</strong> lane on day one—many new teachers overlook that column.</li>
<li>Remember to compare <strong>net take-home pay after the 14% STRS deduction</strong> (and local
Ohio municipal income taxes, typically 1% to 2.5%) when weighing an Ohio offer against a neighboring
state.</li>
</ul>`,
});

const washington = buildStateGuide({
  code: "WA",
  slug: "washington-teacher-salary-guide",
  stateSlug: "washington",
  name: "Washington",
  title: "Washington teacher salary guide: post-McCleary pay, TRI and clock-hour lanes",
  description:
    "How Washington public school teacher salary schedules work: post-McCleary local bargaining, TRI (Time, Responsibility, Incentive) supplemental pay, BA+45/BA+90/MA+90 clock-hour lanes and live district medians.",
  summary:
    "Washington’s post-McCleary local schedules, TRI supplemental days, clock-hour lanes and WA medians.",
  related: [
    "teacher-salary-by-state",
    "california-teacher-salary-guide",
    "six-figure-teacher-salary",
    "how-to-move-across-salary-lanes",
  ],
  lede: "Washington has become one of the highest-paying states in the country for public school teachers—and with zero state personal income tax, Washington’s schedules deliver standout after-tax compensation. Yet reading a Washington salary table requires understanding two state-specific features: clock-hour lane progression and local TRI (Time, Responsibility, Incentive) supplemental pay.",
  structureHeading: "Clock-hour lanes (BA+45, BA+90, MA+45, MA+90) and post-McCleary bargaining",
  structureBody: html`<p>Before 2018, Washington districts used a statewide state-allocation salary
grid supplemented by local levy dollars. Following the Washington Supreme Court’s landmark
<strong>McCleary</strong> school-funding decision, the legislature boosted state salary funding and
shifted full salary-schedule bargaining to local school districts and their unions. Today, every
district negotiates its own schedule while keeping the familiar Washington column structure:</p>
<ul>
<li><strong>Quarter-credit and clock-hour columns:</strong> Washington lanes typically progress from
<code>BA+0</code> to <code>BA+45</code>, <code>BA+90</code> (and sometimes <code>BA+135</code>),
<code>MA+0</code>, <code>MA+45</code> and <code>MA+90 or PhD</code>. Crucially, Washington allows
teachers to earn lane movement through affordable <strong>OSPI-approved clock hours</strong>
(10 clock hours = 1 quarter credit), making movement all the way to MA+90 far less expensive than
in states requiring pure university graduate tuition.</li>
<li><strong>16-step standard ladder:</strong> Most Washington schedules run 16 steps (0 through 15
or 16 years), meaning teachers reach the top base step noticeably earlier in their career than in
25- or 30-step Eastern and Midwestern states.</li>
<li><strong>IPD automatic inflation link:</strong> State funding for teacher salaries adjusts
annually using the Implicit Price Deflator (IPD), and many local union contracts tie minimum annual
schedule raises directly to the state IPD figure (often IPD + 1% or IPD + local adjustment).</li>
</ul>`,
  regionalHeading: "TRI supplemental pay and the Puget Sound vs. Eastern Washington gap",
  regionalBody: html`<p>Many Washington districts publish <strong>two</strong> pay figures—a
180-day base salary schedule and a <strong>total compensation schedule</strong> that adds local
enrichment days or TRI (Time, Responsibility, Incentive) pay:</p>
<ul>
<li><strong>Enrichment / TRI days:</strong> Funded by local voter-approved educational-programs and
operations (EP&amp;O) levies, districts pay teachers for additional non-student professional
learning, collaboration or responsibility days—often adding 3% to 15% on top of the 180-day base
table. Always check whether a published Washington PDF shows the 180-day base table or the combined
total-pay table (our district pages note both when published).</li>
<li><strong>Regional spread:</strong> Districts across King, Snohomish and Pierce counties (Seattle,
Bellevue, Lake Washington, Northshore, Tacoma and nearby suburbs) sit at the top of Washington’s
scale, frequently crossing $115,000 to $140,000+ at MA+90 Step 16. Even mid-sized and rural
districts in Eastern and Southwest Washington, however, typically reach $90,000 to $105,000+ at
the top of MA+90—creating very high purchasing power outside the Seattle metro.</li>
</ul>`,
  benefitsHeading: "SEBB statewide health benefits, Social Security and TRS Plans",
  benefitsBody: html`<ul>
<li><strong>No state income tax:</strong> Washington has no personal state income tax, increasing
net take-home pay compared with neighboring Oregon or California.</li>
<li><strong>Statewide SEBB health insurance:</strong> Since 2020, school employees across all
Washington districts receive health coverage through the statewide School Employees Benefits Board
(SEBB), giving teachers in small rural districts access to the exact same plans and competitive
premium structure as Seattle-area districts.</li>
<li><strong>Dual retirement (TRS + Social Security):</strong> Washington public school teachers
participate in federal Social Security <em>and</em> choose between Washington’s Teachers’ Retirement
System Plan 2 (pure defined-benefit pension) or Plan 3 (hybrid defined-benefit pension +
employee-funded investment account).</li>
<li><strong>National Board Certification bonus:</strong> Washington offers one of the nation’s
strongest state-funded annual bonuses for National Board Certified Teachers, plus an additional
stipend for teaching in qualifying high-poverty (“challenging”) schools.</li>
</ul>`,
  tips: html`<ul>
<li>Start tracking <strong>OSPI clock hours</strong> immediately in year one—climbing to BA+90 or
MA+90 early in a 16-step Washington schedule pays back faster than almost anywhere else in the US.</li>
<li>When comparing two Washington districts, confirm whether both numbers include <strong>local TRI
/ enrichment days</strong> so you do not compare one district’s 180-day base table against another’s
188-day total table.</li>
<li>Verify prior experience credit cleanly—Washington uses standardized OSPI S-275 experience
reporting rules, making lateral moves between Washington school districts straightforward.</li>
</ul>`,
});

export const STATE_GUIDES: Guide[] = [california, texas, newYork, ohio, washington];
