/**
 * Hai bài hướng dẫn chuyên sâu cho mảng công chức liên bang GS và lương y tá công lập/công đoàn
 * (D-192): tận dụng trực tiếp dữ liệu OPM General Schedule, VA Title 38 và hợp đồng bệnh viện đã
 * có trên D1 để mở rộng độ phủ nội dung biên tập quanh năm.
 */
import { html } from "hono/html";
import { SITE_NAME } from "../env";
import { about, count, dollars, type Guide, methodologyNote, rateDollars } from "./guide-helpers";

const federalGsGuide: Guide = {
  slug: "federal-gs-locality-pay-guide",
  category: "career",
  title: "Federal GS pay scale and locality pay explained: grades, steps and caps",
  description:
    "How the U.S. General Schedule works: GS-1 through GS-15 grades, the 18-year step ladder, OPM locality pay areas, the Executive Schedule cap, promotions and federal benefits.",
  summary:
    "How GS grades, the 1-2-3 year step calendar, OPM locality areas and statutory pay caps work.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-vs-nurse-and-federal-pay",
    "nurse-pay-scales-union-and-va-guide",
    "how-to-read-a-teacher-salary-schedule",
    "comparing-teacher-job-offers",
  ],
  body: (d) => {
    const ex = d.extra;
    const gsSnapshot =
      ex && ex.gsYear && ex.gsBaseLowCents && ex.gsBaseHighCents
        ? html`<dl class="stats">
<div><dt>Latest GS table year</dt><dd>${ex.gsYear}</dd></div>
<div><dt>GS base table range</dt><dd>${dollars(ex.gsBaseLowCents)} – ${dollars(ex.gsBaseHighCents)}</dd></div>
<div><dt>OPM locality pay areas</dt><dd>${count(ex.gsLocalityCount)}</dd></div>
</dl>
<p>In the ${ex.gsYear} Office of Personnel Management (OPM) tables published on ${SITE_NAME},
General Schedule <strong>base pay</strong> (before locality adjustments) runs from
<strong>${dollars(ex.gsBaseLowCents)}</strong> at GS-1, step 1 to
<strong>${dollars(ex.gsBaseHighCents)}</strong> at GS-15, step 10, across
${count(ex.gsLocalityCount)} locality pay areas. Because virtually every duty station in the
continental United States receives at least the “Rest of U.S.” locality adjustment, actual take-home
salaries are higher than the base grid—browse your exact metro on the
<a href="/federal-pay">federal pay tables page</a>.</p>`
        : html`<p>Browse every official General Schedule base and locality table published by the
U.S. Office of Personnel Management on our <a href="/federal-pay">federal pay tables page</a>.</p>`;

    return html`<p class="lede">The General Schedule (GS) is the primary pay grid for white-collar
civilian federal employees across the United States. At first glance it looks like a school district
salary schedule—rows for classification levels and columns for steps—but its rules for step timing,
promotions, regional locality adjustments and pay caps operate very differently from K–12 teaching
contracts.</p>

<h2 id="live-tables">Current General Schedule tables on ${SITE_NAME}</h2>
${gsSnapshot}

<h2 id="grades-and-steps">Grades (GS-1 to GS-15) and how jobs are classified</h2>
<p>Unlike teacher schedules, where every classroom teacher sits on the same grid and moves across
columns by earning graduate credits, the General Schedule assigns each federal job a specific
<strong>grade</strong> (or a multi-grade “career ladder,” such as GS-7/9/11) based on the duties,
supervision and qualification standards written into the position description:</p>
<ul>
<li><strong>GS-1 through GS-4:</strong> Entry-level clerical, seasonal, administrative support and
student-trainee positions.</li>
<li><strong>GS-5 through GS-7:</strong> Typical entry grades for bachelor’s-degree graduates and
early-career specialists, administrative staff and technicians.</li>
<li><strong>GS-9 through GS-11:</strong> Common entry points for master’s-degree holders (GS-9) and
doctoral or experienced professional staff (GS-11), as well as full-performance analyst and
specialist roles.</li>
<li><strong>GS-12 through GS-13:</strong> Experienced technical experts, program managers, senior
analysts and first-line supervisors—the core mid-to-senior career band for many federal agencies.</li>
<li><strong>GS-14 through GS-15:</strong> Senior technical authorities, branch chiefs, division
directors and policy leaders—the top two grades of the General Schedule.</li>
</ul>
<p>Crucially, earning a graduate degree on your own does <em>not</em> automatically move you to a
higher GS grade the way a master’s lane move raises a teacher’s salary. To move up a grade, you
either advance along a position’s built-in career ladder (after meeting time-in-grade and performance
requirements) or compete for a higher-graded job opening.</p>

<h2 id="step-calendar">The 1–2–3 year step waiting calendar</h2>
<p>Each GS grade contains 10 steps (Step 1 through Step 10). Within-grade step increases (WGIs) are
governed by federal statute and require an acceptable level of competence plus fixed waiting periods:</p>
<ul>
<li><strong>Steps 1 → 2, 2 → 3, and 3 → 4:</strong> 1 year (52 weeks) per step.</li>
<li><strong>Steps 4 → 5, 5 → 6, and 6 → 7:</strong> 2 years (104 weeks) per step.</li>
<li><strong>Steps 7 → 8, 8 → 9, and 9 → 10:</strong> 3 years (156 weeks) per step.</li>
</ul>
<p>Adding those intervals together, progressing strictly by regular step increases from Step 1 to
Step 10 inside a single grade takes <strong>18 years</strong>. High-performing employees can shorten
that timeline through a <strong>Quality Step Increase (QSI)</strong>—an extra permanent step awarded
for outstanding performance—or by earning a grade promotion.</p>

<h2 id="two-step-rule">How GS promotions use the “two-step promotion rule”</h2>
<p>When a federal employee is promoted to a higher grade (for example, from GS-11 to GS-12), federal
law guarantees a raise at least equal to two steps at the <em>old</em> grade. HR finds your current
GS-11 step, adds two step increments of GS-11 base pay, and places you on the lowest step of GS-12
that equals or exceeds that figure (then applies your locality percentage). That prevents a
mid-step veteran from taking a pay cut or negligible bump when moving up a grade.</p>

<h2 id="locality-pay">How OPM locality pay areas work</h2>
<p>The base GS table is uniform nationwide, but federal law adjusts pay geographically through
<strong>locality pay</strong> based on Bureau of Labor Statistics surveys comparing federal and
non-federal salaries in each labor market. High-wage metropolitan areas—such as San Francisco–San
Jose, New York–Newark, Seattle–Tacoma, Washington–Baltimore and Boston—receive substantially larger
locality percentages than the “Rest of U.S.” (RUS) baseline that applies outside named metros.</p>
<p>Two practical rules catch many job seekers off guard:</p>
<ol>
<li><strong>Duty station—not home address—sets locality pay.</strong> For in-office and hybrid
employees, your agency office’s county determines your locality table. For full-time remote
employees, your approved home worksite sets the table—meaning moving from a high-locality metro to
a Rest-of-U.S. county lowers your annual salary immediately.</li>
<li><strong>Locality pay counts toward your pension.</strong> Unlike one-time bonuses or some
teacher stipends, GS locality pay is part of “basic pay” for FERS retirement calculations, Thrift
Savings Plan (TSP) percentage matching and federal life insurance.</li>
</ol>

<h2 id="pay-cap">Statutory pay caps at GS-15</h2>
<p>Federal statute caps total GS base-plus-locality pay at <strong>Level IV of the Executive
Schedule (EX-IV)</strong>. In high-locality areas, senior GS-15 steps hit that ceiling before
reaching Step 10—which is why several consecutive GS-15 steps print the exact same capped dollar
amount marked with an asterisk (<code>*</code>) on OPM locality tables. Agencies also publish
separate <strong>Special Salary Rate (SSR)</strong> tables for hard-to-fill STEM, cybersecurity and
medical occupations that can exceed standard locality pay.</p>

<h2 id="overtime-and-benefits">Overtime, benefits and comparing GS offers</h2>
<p>When weighing a federal GS offer against a school district teaching schedule or private-sector
job, factor in three items outside the headline grid:</p>
<ul>
<li><strong>Year-round schedule (2,087-hour federal pay year):</strong> GS salaries cover full-time
year-round work (generally 40 hours per week, plus paid federal holidays, 13–26 days of annual leave
depending on federal tenure and 13 days of sick leave per year), whereas teacher contracts typically
cover roughly 180 to 195 work days.</li>
<li><strong>FLSA status and overtime:</strong> Lower-graded and technical GS jobs classified as
FLSA <em>non-exempt</em> earn true time-and-a-half overtime—and may qualify for the federal overtime
deduction (estimate yours with our <a href="/no-tax-on-overtime-calculator">no tax on overtime
calculator</a>). Most higher-graded GS-11+ administrative and professional roles are FLSA exempt.</li>
<li><strong>Three-part FERS retirement:</strong> Nearly all modern GS hires participate in Social
Security, earn a FERS defined-benefit pension, and receive up to 5% agency contributions/matching in
the Thrift Savings Plan (TSP), alongside Federal Employees Health Benefits (FEHB).</li>
</ul>
<p>Explore every current metro table on <a href="/federal-pay">federal pay tables</a>, or compare
federal pay directly with K–12 teaching and nursing in our
<a href="/guides/teacher-vs-nurse-and-federal-pay">teacher vs. nurse and federal pay guide</a>.</p>
${methodologyNote("General Schedule base pay ranges and locality counts are read directly from official U.S. Office of Personnel Management tables published on this site.")}`;
  },
};

const nursePayGuide: Guide = {
  slug: "nurse-pay-scales-union-and-va-guide",
  category: "career",
  title:
    "Public and union nurse pay scales explained: hospital contracts, VA Title 38 and state plans",
  description:
    "How to read registered nurse wage tables from union hospital contracts, federal VA Title 38 facility schedules and state civil-service plans—steps, differentials, hourly vs. annual pay and overtime.",
  summary:
    "How union hospital hourly steps, VA Title 38 facility tables and state nurse pay bands differ.",
  published: "2026-12-08",
  updated: "2026-12-08",
  related: [
    "teacher-vs-nurse-and-federal-pay",
    "federal-gs-locality-pay-guide",
    "comparing-teacher-job-offers",
    "teacher-raises-explained",
  ],
  body: (d) => {
    const ex = d.extra;
    const liveBlock =
      ex && (ex.hospitalNurseCount > 0 || ex.vaStations > 0 || ex.stateNurseCount > 0)
        ? html`<dl class="stats">
<div><dt>Union hospital RN scales</dt><dd>${count(ex.hospitalNurseCount)} employers</dd></div>
<div><dt>Hospital median hourly range</dt><dd>${ex.hospitalNurseMedianMinCents && ex.hospitalNurseMedianMaxCents ? `${rateDollars(ex.hospitalNurseMedianMinCents)} – ${rateDollars(ex.hospitalNurseMedianMaxCents)}/hr` : "—"}</dd></div>
<div><dt>VA nurse facilities (${ex.vaYear ?? "latest"})</dt><dd>${count(ex.vaStations)} stations</dd></div>
<div><dt>State civil-service plans</dt><dd>${count(ex.stateNurseCount)} states</dd></div>
</dl>
<p>Across the union hospital contracts published on ${SITE_NAME}, the median employer’s registered
nurse wage scale starts at <strong>${rateDollars(ex.hospitalNurseMedianMinCents)}/hour</strong> and
tops out at <strong>${rateDollars(ex.hospitalNurseMedianMaxCents)}/hour</strong> in base hourly pay
before differentials or overtime. On the federal side, ${count(ex.vaStations)} Department of Veterans
Affairs medical centers publish Title 38 annual nurse schedules ranging from
<strong>${about(ex.vaMinCents)}</strong> to <strong>${about(ex.vaMaxCents)}</strong> across nurse
grades and locations. Browse every table on <a href="/nurse-pay">hospital &amp; state nurse pay</a>
and <a href="/va-nurse-pay">VA nurse pay by facility</a>.</p>`
        : html`<p>Browse published registered nurse wage scales on our
<a href="/nurse-pay">hospital &amp; state nurse pay page</a> and
<a href="/va-nurse-pay">VA nurse pay by facility page</a>.</p>`;

    return html`<p class="lede">Unlike K–12 public school teachers—who almost universally work off an
annual salary grid—registered nurses in the public and unionized healthcare sector are paid under
three distinct systems: <strong>hourly step scales</strong> in union hospital contracts,
<strong>facility-specific annual schedules</strong> under federal VA Title 38 rules, and
<strong>civil-service pay bands</strong> set by state governments. Knowing how to translate and
compare all three prevents costly apples-to-oranges mistakes when evaluating offers.</p>

<h2 id="live-data">Published nurse pay schedules on ${SITE_NAME}</h2>
${liveBlock}

<h2 id="union-hospital">1. Union hospital RN wage scales (hourly step grids)</h2>
<p>Collective bargaining agreements between hospitals and nursing unions (such as state nurses’
associations or healthcare bargaining units) typically publish a single hourly wage grid with
<strong>experience steps</strong> down the rows and <strong>contract effective dates</strong> across
the columns. Because union hospital contracts routinely span two to four years, a single PDF table
may show three or four dated columns—for instance, rates effective upon ratification, one year later,
and two years later. On ${SITE_NAME}, we highlight the column currently in force.</p>
<p>Key contract details to check alongside the base hourly rate:</p>
<ul>
<li><strong>Credited experience rules:</strong> Hospitals vary sharply on how they credit prior RN
years from outside facilities, LPN/LVN experience or international nursing experience. Some contracts
credit 1-for-1 for acute-care RN years and 2-for-1 for clinic or long-term-care experience; others
cap initial placement for external hires.</li>
<li><strong>Step progression basis:</strong> Some union contracts advance nurses one step every
anniversary year regardless of FTE status; others require a minimum threshold of paid hours worked
(for example, 1,664 or 1,872 hours) before moving up a step, which slows progression for part-time
0.6 FTE nurses.</li>
<li><strong>Standard full-time hours (0.9 FTE vs. 1.0 FTE):</strong> A bedside nurse working three
12-hour shifts per week works 36 hours per week (1,872 hours/year, or 0.9 FTE)—<em>not</em> 2,080
hours/year. Multiplying an hourly rate by 2,080 overstates annual straight-time earnings by 11% for
a standard 3×12 bedside schedule.</li>
</ul>

<h2 id="differentials">Shift differentials, premiums and overtime</h2>
<p>In hospital nursing, base hourly rates rarely tell the whole compensation story. Most union
contracts layer separate hourly add-ons on top of your step rate:</p>
<ul>
<li><strong>Evening and night shift differentials:</strong> Permanent or rotating night-shift
differentials commonly add several dollars per hour—often 10% to 20% above base day-shift pay.</li>
<li><strong>Weekend, charge nurse and preceptor pay:</strong> Separate hourly premiums for weekend
shifts, acting as charge nurse, precepting new graduates or floating to another unit.</li>
<li><strong>Education and certification premiums:</strong> Many hospital contracts pay a fixed
hourly add-on (rather than a full salary column) for a BSN, MSN or national specialty certification
(such as CCRN or CEN).</li>
<li><strong>FLSA overtime and double time:</strong> Hourly bedside nurses are non-exempt under the
Fair Labor Standards Act. Federal law requires 1.5× pay for hours worked over 40 in a workweek (or
under the special hospital “8-and-80” rule where adopted), and some contracts add daily overtime
after 8 or 12 hours. For tax years 2025–2028, federally required FLSA overtime premiums may qualify
for the federal overtime deduction—estimate your potential savings with our
<a href="/no-tax-on-overtime-calculator">no tax on overtime calculator</a>.</li>
</ul>

<h2 id="va-title-38">2. Federal VA nurse pay (Title 38 locality schedules)</h2>
<p>Registered nurses employed by the U.S. Department of Veterans Affairs are not on the General
Schedule. Instead, they are paid under <strong>38 U.S.C. Chapter 74 (Title 38)</strong> locality pay
schedules set individually by each VA medical center based on local hospital wage surveys. That
means two VA hospitals in the same state can publish completely different annual pay tables.</p>
<p>VA nurse schedules divide nurses into five grades—<strong>Nurse I</strong> (Levels 1–3, entry to
experienced BSN/ADN), <strong>Nurse II</strong> (experienced BSN/MSN with broader unit impact),
<strong>Nurse III</strong> (clinical leadership, managers, advanced practice or specialty leads), and
<strong>Nurse IV–V</strong> (executive nursing leadership)—with steps inside each grade. Unlike many
private hospitals, VA nurses receive federal FERS pension benefits, TSP retirement matching, FEHB
health coverage, generous paid leave accruals and separate Title 38 premium pay (evening/night,
weekend and holiday differentials).</p>

<h2 id="state-plans">3. State government civil-service nurse pay plans</h2>
<p>State-run psychiatric hospitals, veterans’ homes, public health departments and correctional
facilities pay nurses on state civil-service pay plans. Instead of a narrow step-by-year grid, many
state plans publish a <strong>pay range (minimum to maximum)</strong> by job classification (such as
Registered Nurse I, II, III or Nurse Practitioner), printed as either a monthly, biweekly or annual
salary. Check carefully whether the unit on a state plan is monthly or annual before comparing it
with a hospital hourly rate—we label every state plan’s exact unit on <a href="/nurse-pay">our nurse
pay index</a>.</p>

<h2 id="comparing-offers">How to compare a union hospital, VA and state nurse offer</h2>
<ol>
<li><strong>Convert everything to the same annual hours worked:</strong> Compare 3×12 bedside pay
using 1,872 straight-time hours against a 2,080-hour VA or clinic schedule, rather than comparing
raw hourly rates alone.</li>
<li><strong>Add guaranteed differentials—but separate optional overtime:</strong> Include permanent
night, weekend or BSN differentials you know you will work, while keeping voluntary extra shifts
separate so you can compare sustainable baseline pay.</li>
<li><strong>Check step-progression speed and retirement:</strong> A union hospital with a higher
starting hourly rate may have smaller annual steps or a 403(b) match only, while a VA or state
civil-service role pairs a lower starting rate with a defined-benefit pension and lower health-plan
out-of-pocket costs.</li>
</ol>
<p>Explore hospital and state tables on <a href="/nurse-pay">nurse pay scales</a>, browse facility
schedules on <a href="/va-nurse-pay">VA nurse pay</a>, or compare nursing with K–12 teaching and
federal GS roles in our <a href="/guides/teacher-vs-nurse-and-federal-pay">cross-occupation pay
comparison</a>.</p>
${methodologyNote("Hospital nurse medians, state plan counts and VA facility ranges are computed directly from the union contracts, state pay plans and official VA Title 38 schedules published on this site.")}`;
  },
};

export const PUBLIC_SECTOR_GUIDES: Guide[] = [federalGsGuide, nursePayGuide];
