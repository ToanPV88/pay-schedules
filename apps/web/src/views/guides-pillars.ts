/**
 * Nhóm 4 bài Pillar tìm kiếm cao (D-204, cập nhật D-207):
 * 1) teacher-pension-and-social-security-by-state (các bang không đóng Social Security & bãi bỏ WEP/GPO từ 1/2025)
 * 2) highest-paying-states-for-teachers (top bang lương cao nhất theo 3 mốc + thuế thu nhập bang)
 * 3) teacher-step-placement-and-salary-negotiation (xếp bậc khi chuyển việc & thương lượng kinh nghiệm)
 * 4) special-education-and-stem-teacher-stipends (phụ cấp môn thiếu hụt SPED/STEM/song ngữ/NBC)
 * Mọi con số thống kê đều tính trực tiếp từ D1 qua `GuideData`; không giữ số ước lượng tự suy diễn.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { statesBy } from "../guides";
import { barChart, careerSpreadChart } from "./guide-chart";
import {
  about,
  count,
  type Guide,
  guidePath,
  methodologyNote,
  pct,
  stateTable,
  times,
  yearNote,
} from "./guide-helpers";

/** 14 bang/khu vực (cộng thêm một số học khu tại Georgia và Rhode Island) không tham gia Social Security. */
const NON_SS_STATES = [
  {
    name: "Alaska",
    slug: "alaska",
    note: "All TRS teachers (Defined Contribution Tier III for post-2006 hires)",
  },
  { name: "California", slug: "california", note: "All CalSTRS-covered public school teachers" },
  { name: "Colorado", slug: "colorado", note: "All Colorado PERA-covered school districts" },
  { name: "Connecticut", slug: "connecticut", note: "All Connecticut TRB-covered public teachers" },
  {
    name: "District of Columbia",
    slug: "district-of-columbia",
    note: "DCPS teachers under DC Teachers’ Retirement Plan",
  },
  { name: "Illinois", slug: "illinois", note: "All TRS Illinois and Chicago CTPF teachers" },
  { name: "Kentucky", slug: "kentucky", note: "All TRS Kentucky certified teachers" },
  { name: "Louisiana", slug: "louisiana", note: "All TRSL-covered public school teachers" },
  { name: "Maine", slug: "maine", note: "All MainePERS Teacher Plan educators" },
  {
    name: "Massachusetts",
    slug: "massachusetts",
    note: "All MTRS and Boston Retirement System teachers",
  },
  {
    name: "Missouri",
    slug: "missouri",
    note: "PSRS districts (all except KCPS and St. Louis Public Schools)",
  },
  { name: "Nevada", slug: "nevada", note: "All NVPERS-covered county school districts" },
  { name: "Ohio", slug: "ohio", note: "All STRS Ohio public school teachers" },
  {
    name: "Texas",
    slug: "texas",
    note: "Most TRS Texas districts (a small subset also participates in Social Security)",
  },
] as const;

const NO_INCOME_TAX_STATES = new Set(["AK", "FL", "NH", "NV", "SD", "TN", "TX", "WA", "WY"]);

const pensionSocialSecurity: Guide = {
  slug: "teacher-pension-and-social-security-by-state",
  category: "career",
  title: "Teacher pensions and Social Security by state: the non-Social-Security states explained",
  description:
    "Which states do not pay into Social Security for public school teachers, how non-Social-Security pensions change your paycheck, and how the January 2025 Social Security Fairness Act permanently repealed WEP and GPO.",
  summary:
    "How Social Security coverage differs across U.S. states, paycheck withholding rules and the January 2025 repeal of WEP and GPO.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "moving-states-as-a-teacher-pay-guide",
    "comparing-teacher-job-offers",
    "california-teacher-salary-guide",
    "texas-teacher-salary-guide",
  ],
  body: (d) => html`<p class="lede">A large share of American public school teachers—concentrated in
specific states and jurisdictions—do not pay into Social Security through their teaching job. Instead,
their state or municipal teacher retirement system replaces Social Security, changing both payroll
withholding today and retirement benefit formulas later. Comparing two offers across state lines
without checking Social Security coverage can make two similar base schedules deliver very different
take-home pay and retirement wealth.</p>

<h2 id="which-states">States where public school teachers do not pay into Social Security</h2>
<p>In most states, public school teachers pay the federal Social Security (OASDI, 6.2%) and Medicare
(1.45%) payroll taxes <em>and</em> contribute to a state teacher pension. However, in the following
14 states and jurisdictions—plus select individual school districts in Georgia and Rhode Island—public
school teachers do <strong>not</strong> pay the 6.2% Social Security tax on their teaching wages
(teachers hired since April 1986 still pay the 1.45% Medicare tax):</p>
<div class="table-scroll" role="region" aria-label="Non-Social-Security teacher retirement states" tabindex="0">
<table class="schedule">
<caption>Major non-Social-Security public school teacher systems in the United States</caption>
<thead><tr><th scope="col">State / Jurisdiction</th><th scope="col">Coverage scope</th></tr></thead>
<tbody>
${NON_SS_STATES.map(
  (s) =>
    html`<tr><th scope="row"><a href="/${s.slug}">${s.name}</a> (<a href="${guidePath(`${s.slug}-teacher-salary-guide`)}">guide</a>)</th><td>${s.note}</td></tr>`,
)}
</tbody>
</table>
</div>

<h2 id="paycheck-math">How non-Social-Security status changes your paycheck</h2>
<p>Skipping the 6.2% Social Security deduction does <strong>not</strong> automatically mean a bigger
take-home check. Because non-Social-Security pensions must replace both a pension and Social Security
benefits, states set higher statutory employee pension contribution rates:</p>
<ul>
<li><strong>Net deduction comparison:</strong> A teacher in a Social-Security state pays 6.2% to
Social Security plus an employee pension contribution, whereas a teacher in a non-Social-Security
system such as Ohio (STRS), Missouri (PSRS), California (CalSTRS) or Colorado (PERA) pays 0% to Social
Security but contributes a higher statutory share directly into the state teacher pension. Always
check each system’s current statutory contribution rate before comparing net pay.</li>
<li><strong>Tax-deferred vs. after-tax withholding:</strong> Under federal law (IRC § 414(h) pickup),
mandatory employee teacher pension contributions are generally deducted <em>pre-tax</em> for federal
income tax purposes, whereas the 6.2% Social Security tax is paid <em>after</em> federal income tax.
As a result, two teachers with identical total withholding percentages often keep slightly more net
cash in a non-Social-Security state today—while building a different retirement income mix.</li>
<li><strong>Employer pickup states:</strong> In states like Nevada (Employer-Paid NVPERS schedules) or
select Oklahoma and Wyoming districts, the employer pays part or all of the employee’s retirement
contribution on top of the printed grid—always check the contract’s retirement article.</li>
</ul>

<h2 id="wep-gpo-repeal">WEP and GPO have been permanently repealed (Social Security Fairness Act, 2025)</h2>
<p><strong>Teachers are no longer penalized by WEP or GPO.</strong> The federal <strong>Social Security
Fairness Act (H.R. 82)</strong>, signed into law on January 5, 2025, permanently repealed both the
<strong>Windfall Elimination Provision (WEP)</strong> and the <strong>Government Pension Offset
(GPO)</strong>, retroactively effective for benefits payable after December 2023. Previously, those
rules reduced a teacher’s own earned Social Security benefit (WEP) or spousal and survivor Social
Security benefits (GPO) if the teacher also received a pension from non-Social-Security teaching
service. Under current federal law, both reductions are gone: career-changers and teachers who move
between Social-Security and non-Social-Security states keep full Social Security benefits earned from
covered work or eligible spousal/survivor records. Keep in mind, however, that years worked in a
non-Social-Security teaching job still do not earn new Social Security work credits.</p>

<h2 id="vesting-and-portability">Vesting, plan types and mid-career moves</h2>
<p>When comparing offers across our ${count(d.districts)} published districts${yearNote(d)}, check
four pension mechanics before focusing solely on base pay:</p>
<ol>
<li><strong>Vesting period:</strong> Vesting requirements vary widely across states—for example,
South Dakota SDRS vests in 3 years, systems such as CalSTRS, Colorado PERA, Texas TRS, Missouri PSRS
and MainePERS vest in 5 years, and systems such as Connecticut TRB, Massachusetts MTRS, New Jersey
TPAF, New York NYSTRS, Maryland MSRPS and Alabama TRS require 10 years. Leaving before vesting usually
returns only your employee contributions plus statutory interest, forfeiting employer pension value.</li>
<li><strong>Defined Benefit vs. Hybrid vs. Defined Contribution:</strong> Most states run traditional
defined-benefit pensions based on final average salary, service years and a statutory multiplier, while
several states offer or require hybrid/cash-balance plans (such as Florida FRS Investment option,
Indiana TRF, Kansas KPERS 3, Michigan MPSERS, Pennsylvania PSERS, Rhode Island ERSRI, Tennessee TCRS,
Utah URS Tier 2 and Virginia VRS Hybrid) or defined-contribution plans (such as Alaska TRS Tier III).</li>
<li><strong>Out-of-state service purchase:</strong> Many pension systems allow you to purchase prior
out-of-state public teaching years, but actuarial purchase costs can be high—verify rules early.</li>
<li><strong>403(b) / 457(b) employer matches:</strong> In districts that negotiate employer matches
into a 403(b) or 401(k) (common in parts of Minnesota, Indiana and Tennessee), portable retirement
contributions accumulate even if you relocate later.</li>
</ol>
<p>For a complete relocation checklist, read our <a href="${guidePath("moving-states-as-a-teacher-pay-guide")}">guide to moving states as a teacher</a> or compare individual state guides on our <a href="/guides">guides index</a>.</p>
${methodologyNote(`Pension and Social Security classifications reflect statutory public-school retirement system coverage across U.S. states (including the January 2025 repeal of WEP and GPO under H.R. 82); ${count(d.districts)} published district schedules are referenced on ${SITE_NAME} for base-salary comparison.`)}`,
};

const highestPayingStates: Guide = {
  slug: "highest-paying-states-for-teachers",
  category: "benchmarks",
  title: "Highest-paying states for teachers: starting pay, top of scale and tax-free states",
  description:
    "Which states pay public school teachers the most at BA step 1, MA step 10 and top of scale—ranked directly from published district salary schedules, alongside state income tax differences.",
  summary:
    "Live rankings of the highest-paying states at starting pay, mid-career and top of scale, plus zero-income-tax states.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-salary-by-state",
    "six-figure-teacher-salary",
    "teacher-starting-salary",
    "moving-states-as-a-teacher-pay-guide",
  ],
  body: (d) => {
    const byStart = statesBy(d.states, (s) => s.medianStart);
    const byMax = statesBy(d.states, (s) => s.medianMax);
    const topStartChart = barChart(
      "pillar-top-states-start",
      "Top 12 states by median starting teacher pay (BA, step 1)",
      "Median BA step 1 across published districts in states with at least five published schedules.",
      byStart.slice(0, 12).map((s, i) => ({
        label: s.name,
        cents: s.medianStart as number,
        highlight: i === 0,
      })),
    );
    const topSpreadChart = careerSpreadChart(
      "pillar-top-states-spread",
      "Top 12 states by median top-of-scale pay: starting to maximum",
      "Left dot shows median BA step 1; right dot shows median top of scale for the twelve leading states.",
      byMax
        .filter(
          (s) => s.medianStart !== null && s.medianMax !== null && s.medianMax > s.medianStart,
        )
        .slice(0, 12)
        .map((s) => ({
          label: s.name,
          startCents: s.medianStart as number,
          maxCents: s.medianMax as number,
        })),
    );
    const noTaxStates = byMax.filter((s) => NO_INCOME_TAX_STATES.has(s.code));
    return html`<p class="lede">There is no single “highest-paying state for teachers” because
different states reward different stages of a career. A state that ranks near the top for first-year
bachelor’s pay can trail by mid-career, while coastal and suburban union states that start modestly
often pay well over six figures at the top of the scale. Below, we rank states directly from the
${count(d.districts)} published district schedules on ${SITE_NAME}${yearNote(d)}.</p>

<h2 id="by-starting-pay">Highest-paying states for starting teachers (BA, step 1)</h2>
<p>Starting pay matters most for new graduates, career-changers and teachers who plan to work in a
district for fewer than five years. Across all published districts on ${SITE_NAME}, the overall median
starting salary is <strong>${about(d.start?.p50 ?? null)}</strong>, while the top states stand far
above the national median:</p>
${topStartChart}
${stateTable("Top 15 states by median starting teacher salary (BA, step 1)", byStart.slice(0, 15), [
  { label: "Median starting", value: (s) => about(s.medianStart) },
  { label: "Median MA, step 10", value: (s) => about(s.medianMa10) },
  { label: "Median top of scale", value: (s) => about(s.medianMax) },
  { label: "Reaches $100k", value: (s) => pct(s.sixFigureShare) },
])}

<h2 id="by-top-of-scale">Highest-paying states at the top of the scale</h2>
<p>For career teachers who complete a master’s degree and post-master’s graduate credits, top-of-scale
pay and career growth multiple (median <strong>${times(d.careerMultiple?.p50 ?? null)}</strong> across
the site) drive lifetime earnings and defined-benefit pension calculations. Notice how strongly
Northeast, Mid-Atlantic and West Coast states lead top-of-scale rankings:</p>
${topSpreadChart}
${stateTable("Top 15 states by median top-of-scale teacher salary", byMax.slice(0, 15), [
  { label: "Median top of scale", value: (s) => about(s.medianMax) },
  { label: "Median starting", value: (s) => about(s.medianStart) },
  { label: "Career growth", value: (s) => times(s.careerMultiple) },
  { label: "Reaches $100k", value: (s) => pct(s.sixFigureShare) },
])}

<h2 id="no-income-tax">High-paying states with no personal income tax</h2>
<p>Nine states—<strong>Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas,
Washington and Wyoming</strong>—levy no state personal income tax on teacher wages. Among those nine,
Washington pairs zero wage income tax with high coastal collective-bargaining schedules, while Texas,
Tennessee, Nevada and Wyoming combine zero state income tax with varied local living costs:</p>
${
  noTaxStates.length > 0
    ? stateTable("Zero-income-tax states with at least five published districts", noTaxStates, [
        { label: "Median starting", value: (s) => about(s.medianStart) },
        { label: "Median top of scale", value: (s) => about(s.medianMax) },
        { label: "Reaches $100k", value: (s) => pct(s.sixFigureShare) },
      ])
    : html`<p class="muted">Zero-income-tax state medians populate automatically as districts are published.</p>`
}

<h2 id="why-regions-diverge">Why teacher pay diverges so sharply by region</h2>
<p>Three institutional forces explain most of the gap between top-paying and lower-paying states—and
show why state averages alone can mislead job seekers:</p>
<ul>
<li><strong>Local collective bargaining and operating levies:</strong> States with strong local union
bargaining and local property-tax authority (such as California, New York, Massachusetts, New Jersey,
Connecticut, Washington, Illinois and Minnesota) tend to build deep post-master’s credit ladders and
shorter climbs to six-figure base pay.</li>
<li><strong>Statewide statutory minimum schedules:</strong> Many Southern and Plains states (such as
Texas, Oklahoma, Alabama, Georgia, South Carolina, Mississippi and West Virginia) anchor pay around a
legislature-set minimum grid, so actual earnings depend on whether a local district funds supplements
above the statutory floor.</li>
<li><strong>Contract work days and non-grid benefits:</strong> Two districts with the same annual
salary but different required work days yield meaningfully different daily pay rates—always check the
<strong>Contract days</strong> line on each district page. Employer-paid retirement pickups (common in
Nevada, Wyoming, Oklahoma and North Dakota) and generous employer health-insurance subsidies also add
value outside the printed grid.</li>
</ul>

<h2 id="beyond-gross">Why gross salary rankings are only the starting point</h2>
<ul>
<li><strong>Housing and local taxes:</strong> High-paying coastal metros (San Francisco Bay Area,
New York City suburbs, Boston, Seattle, Fairfield County, Montgomery County) carry significantly higher
housing and local tax costs than Midwest or Mountain West hubs.</li>
<li><strong>Steps to reach top pay:</strong> Reaching the top of the scale in fewer steps yields far
higher cumulative career earnings than taking twice as many steps to reach the same ceiling—use the
10-year projection in each district’s salary calculator to compare total earnings.</li>
<li><strong>Health premiums and retirement:</strong> Employer-paid family medical coverage, 403(b)
matches and Social Security coverage can materially change net annual compensation even when base
schedules look identical.</li>
</ul>
<p>Explore every individual state’s institutional rules in our <a href="/guides#cat-states">50-state + D.C. teacher pay guides</a>, or browse district-by-district <a href="/rankings">national and state rankings</a>.</p>
${methodologyNote(`State rankings cover states with at least five published annual teacher salary schedules on ${SITE_NAME} (${count(d.districts)} districts total).`)}`;
  },
};

const stepNegotiation: Guide = {
  slug: "teacher-step-placement-and-salary-negotiation",
  category: "career",
  title: "Teacher step placement and salary negotiation: how to get credit for your experience",
  description:
    "Can public school teachers negotiate salary? Learn what is actually negotiable on a published step-and-lane grid—prior experience credit, lane placement, hard-to-staff stipends and contract review.",
  summary:
    "How to verify and negotiate incoming step placement, out-of-state credit, lane placement and stipends on a public pay grid.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "comparing-teacher-job-offers",
    "how-to-read-a-teacher-salary-schedule",
    "how-to-move-across-salary-lanes",
    "teacher-step-freezes-and-longevity-traps",
  ],
  body: (
    d,
  ) => html`<p class="lede">Many teachers hear that public school salaries are “non-negotiable”
because pay comes from a published step-and-lane table. While you cannot usually invent a custom dollar
figure outside a union contract, <strong>your initial placement on the grid is frequently negotiable</strong>—and
starting higher on the ladder (or one column farther right) compounds every year until you reach the
top of your lane.</p>

<h2 id="what-is-negotiable">What teachers can (and cannot) negotiate on a public schedule</h2>
<p>Once you sign a contract and start working, vertical step movement is locked to your initial
placement year after year. Before you sign, however, four parts of an offer often have real flexibility:</p>
<ol>
<li><strong>Incoming step placement (years of experience credit):</strong> Many districts publish a
stated cap on credited outside experience but grant exceptions for hard-to-staff subjects (special
education, secondary math/science, bilingual/ESL, speech-language pathology) or when an applicant
presents competing written offers.</li>
<li><strong>Non-traditional and private/charter credit:</strong> Contracts differ sharply on whether
charter school years, accredited private school teaching, Peace Corps, military service, industry
experience (for CTE/STEM teachers) or long-term substitute years count toward step placement. Always
ask HR for the exact written placement rubric.</li>
<li><strong>Education lane placement (semester vs. quarter credits):</strong> Miscounted graduate
credits are one of the most common costly mistakes on initial offers. Verify whether post-bachelor’s
credits earned <em>before</em> your master’s degree count toward post-master’s lanes, whether quarter
credits convert properly (1 semester credit = 1.5 quarter credits), and whether dual master’s or
National Board Certification unlock a higher column.</li>
<li><strong>Signing bonuses and extra-duty assignments:</strong> Even when a union contract strictly
locks the base step, districts often have board-authorized flexibility to add shortage signing bonuses,
relocation reimbursements, paid summer curriculum hours or coaching/advisor stipends.</li>
</ol>

<h2 id="why-one-step-matters">Why starting higher on Day 1 compounds across your career</h2>
<p>Across the ${count(d.districts)} published schedules on ${SITE_NAME}${yearNote(d)}, the median
career span runs from <strong>${about(d.start?.p50 ?? null)}</strong> at BA step 1 to
<strong>${about(d.ma10?.p50 ?? null)}</strong> at MA step 10 and
<strong>${about(d.max?.p50 ?? null)}</strong> at the top of the scale. Because you climb one row per
year from wherever you start, landing two steps lower than your experience warrants does not cost you
two steps for one year—it leaves you two steps behind <em>every single year</em> until you reach the
top of the column, and it can also reduce your final average salary if you retire before topping out.</p>

<h2 id="step-by-step">A 5-step playbook before signing a teacher contract</h2>
<ul>
<li><strong>Step 1 — Pull the district’s actual published schedule and contract first:</strong> Look up
the district on ${SITE_NAME} (and open the linked source PDF) before your HR offer call so you know
the exact step labels, column headers and credit definitions.</li>
<li><strong>Step 2 — Gather official verification early:</strong> Request signed Employment Verification
Forms from every previous school district and official sealed transcripts from every graduate
institution—many districts place new hires at Step 1 / BA temporarily until paperwork arrives, and some
miss retroactive back-pay deadlines if transcripts arrive late.</li>
<li><strong>Step 3 — Ask for written step and lane confirmation before accepting:</strong> Never accept
an offer based on a verbal estimate. Ask HR: <em>“Can you send my tentative step, lane, contract days
and base annual salary in writing so I can confirm all prior credits were counted?”</em></li>
<li><strong>Step 4 — Use neighboring schedules as objective benchmarks:</strong> Open
<a href="/compare">Compare</a> on ${SITE_NAME} to place the hiring district side by side with neighboring
districts in the same metro—if an adjacent district credits full experience, citing a concrete competing
offer gives HR a clear basis to request a step-cap waiver.</li>
<li><strong>Step 5 — Clarify lane-change deadlines for your first year:</strong> If you are only a few
credits short of the next column (such as BA+15 or MA+30), check the contract’s fall or mid-year
transcript deadline so you do not wait an extra school year for a permanent raise.</li>
</ul>
<p>Next, use our <a href="/calculator">teacher salary calculator</a> to model 10-year cumulative
earnings at different starting steps, or read our
<a href="${guidePath("comparing-teacher-job-offers")}">guide to comparing teacher job offers</a>.</p>
${methodologyNote(`National median benchmarks reflect the ${count(d.districts)} published annual teacher salary schedules currently indexed on ${SITE_NAME}.`)}`,
};

const spedStemStipends: Guide = {
  slug: "special-education-and-stem-teacher-stipends",
  category: "career",
  title: "Special education, STEM, bilingual and National Board teacher stipends explained",
  description:
    "How public school districts pay extra stipends for special education (SPED), math/science (STEM), bilingual/ESL and National Board Certification—plus how shortage stipends affect pensions and raises.",
  summary:
    "How hard-to-staff stipends for SPED, STEM, bilingual and National Board teachers work across U.S. districts.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-stipends-longevity-extra-duty-pay",
    "teacher-step-placement-and-salary-negotiation",
    "comparing-teacher-job-offers",
    "maryland-teacher-salary-guide",
  ],
  body: (d) => html`<p class="lede">Base salary schedules treat a 1st-grade teacher, a high school
physics teacher and a self-contained special education teacher identically at the same step and lane.
To recruit and retain educators in chronic shortage fields, however, school districts and states
increasingly layer recurring <strong>hard-to-staff stipends, separate STEM pay tracks and National
Board Certification bonuses</strong> on top of the printed grid.</p>

<h2 id="four-categories">The four biggest shortage &amp; credential stipends in public schools</h2>
<ul>
<li><strong>Special Education (SPED) stipends:</strong> The most widespread shortage supplement
nationwide. Districts commonly pay tiered annual stipends distinguishing between resource/inclusion
teachers and high-needs self-contained classrooms (life skills, behavioral/emotional support, autism
programs), plus separate stipends for IEP caseload management or speech-language pathologists (SLPs)
and school psychologists.</li>
<li><strong>Secondary Math, Science &amp; CTE (STEM) stipends:</strong> High school physics, chemistry,
calculus, computer science and Career &amp; Technical Education endorsements frequently qualify for
recurring annual stipends, extra starting steps—or entirely separate statutory salary schedules such as
Alabama’s <a href="${guidePath("alabama-teacher-salary-guide")}">TEAMS math and science track</a>.</li>
<li><strong>Bilingual &amp; Dual-Language / ESL stipends:</strong> Particularly common across Texas,
California, Arizona, New Mexico, Illinois, New York and Washington—where certified bilingual classroom
teachers often earn recurring annual stipends above general ESL endorsement bonuses.</li>
<li><strong>National Board Certification (NBCT) stipends:</strong> Funded either at the state level
(with prominent programs in <a href="${guidePath("maryland-teacher-salary-guide")}">Maryland’s Blueprint</a>,
<a href="${guidePath("washington-teacher-salary-guide")}">Washington</a>,
<a href="${guidePath("north-carolina-teacher-salary-guide")}">North Carolina</a>,
<a href="${guidePath("mississippi-teacher-salary-guide")}">Mississippi</a>,
<a href="${guidePath("wyoming-teacher-salary-guide")}">Wyoming</a> and
<a href="${guidePath("kentucky-teacher-salary-guide")}">Kentucky’s Rank I pathway</a>) or locally via
district bargaining—frequently paired with an additional bonus for serving in Title I / high-poverty
schools.</li>
</ul>

<h2 id="hidden-rules">Five fine-print rules to check before counting on a stipend</h2>
<ol>
<li><strong>Recurring annual stipend vs. one-time signing bonus:</strong> A one-time signing bonus
(often paid in installments or subject to a multi-year clawback if you leave early) does not repeat
every year, whereas a recurring shortage stipend renews each year you hold the qualifying assignment.</li>
<li><strong>Percentage of base vs. flat dollar amount:</strong> Flat dollar stipends lose purchasing
power to inflation over time, whereas stipends tied to a percentage of BA Step 1—or moving you up a
full column (such as National Board unlocking Rank I in Kentucky or Level 3-A in New Mexico)—grow
automatically whenever the base schedule rises.</li>
<li><strong>Assignment-locked eligibility:</strong> Most SPED, bilingual and STEM stipends attach to
your <em>daily teaching assignment</em>, not merely holding the certificate—if your daily teaching load
splits between a shortage subject and a non-shortage elective, some contracts prorate the stipend by
period.</li>
<li><strong>Grant-funded vs. general-fund sustainability:</strong> Ask whether a recruitment stipend
is written into the ongoing collective bargaining agreement / general operating budget or funded by a
temporary federal/state grant that could expire.</li>
<li><strong>Pensionable earnings rules:</strong> State teacher retirement systems differ on whether
recurring shortage stipends count toward Final Average Salary for pension calculations (one-time
signing bonuses almost never count, while recurring board-approved instructional stipends often do).</li>
</ol>

<h2 id="where-to-check">How to verify stipends on ${SITE_NAME}</h2>
<p>Across our ${count(d.districts)} published school districts${yearNote(d)}, base teacher tables
reflect core salary only—while district-specific notes, master’s/doctorate add-ons and extra-duty
attachments appear in the <strong>Stipends &amp; notes</strong> section of each district page (and in
the linked source PDF). You can also benchmark athletic and activity pay on our
<a href="/coaching-stipends">high school coaching stipends hub</a>, review daily rates on
<a href="/substitute-teacher-pay">substitute teacher pay</a>, or read our companion guide on
<a href="${guidePath("teacher-stipends-longevity-extra-duty-pay")}">coaching, longevity and extra-duty stipends</a>.</p>
${methodologyNote(`Stipend structures reflect statutory and collective bargaining practices across U.S. public school systems; ${count(d.districts)} districts are currently indexed on ${SITE_NAME}.`)}`,
};

export const PILLAR_GUIDES: Guide[] = [
  pensionSocialSecurity,
  highestPayingStates,
  stepNegotiation,
  spedStemStipends,
];
