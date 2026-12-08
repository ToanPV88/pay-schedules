/**
 * Trang tin cậy và pháp lý. Đây là bản đầu của Công đoạn 6; Công đoạn 8 rà lại privacy và terms
 * trước khi gắn quảng cáo (cookie, nền tảng quản lý đồng ý).
 */
import { type Coverage, REPORT_RETENTION_DAYS } from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatDate, plural } from "../format";
import { jsonForScript } from "./faq";
import type { Html } from "./layout";
import { studentsLabel } from "./overview";

export interface ContentContext {
  contactEmail: string | null;
  origin?: string;
  coverage?: Coverage | null;
  lastUpdatedAt?: string | null;
}

export interface ContentPage {
  title: string;
  description: string;
  /** Không gắn mã AdSense ở trang pháp lý và liên hệ (D-189). */
  noAds?: boolean;
  /** Trang có hiển thị số liệu độ phủ thực tế từ D1 (D-191). */
  liveStats?: boolean;
  body: (ctx: ContentContext) => Html;
}

function coverageSnapshot(
  heading: string,
  coverage: Coverage | null | undefined,
  lastUpdatedAt: string | null | undefined,
): Html {
  if (!coverage || coverage.districts === 0) {
    return html``;
  }
  const updated = lastUpdatedAt
    ? html`<div><dt>Latest schedule update</dt><dd><time datetime="${lastUpdatedAt.slice(0, 10)}">${formatDate(lastUpdatedAt)}</time></dd></div>`
    : html``;
  return html`<section aria-labelledby="coverage-snapshot-heading">
<h2 id="coverage-snapshot-heading">${heading}</h2>
<dl class="facts">
<div><dt>Published school districts</dt><dd>${coverage.districts.toLocaleString("en-US")}</dd></div>
<div><dt>States represented</dt><dd>${coverage.states.toLocaleString("en-US")}</dd></div>
<div><dt>Published teacher schedules</dt><dd>${coverage.schedules.toLocaleString("en-US")}</dd></div>
<div><dt>Students covered</dt><dd>${studentsLabel(coverage.students)}</dd></div>
${updated}</dl>
<p class="muted">Counts update directly from our published database. See the <a href="/recently-updated">recently updated schedule log</a> for the latest additions and revisions.</p>
</section>`;
}

function aboutJsonLd(origin: string | undefined, contactEmail: string | null): Html {
  if (!origin) {
    return html``;
  }
  const org: Record<string, unknown> = {
    "@type": "Organization",
    name: SITE_NAME,
    url: `${origin}/`,
    publishingPrinciples: `${origin}/editorial-policy`,
    correctionsPolicy: `${origin}/editorial-policy#corrections`,
  };
  if (contactEmail) {
    org.email = contactEmail;
    org.contactPoint = {
      "@type": "ContactPoint",
      contactType: "editorial and data corrections",
      email: contactEmail,
      url: `${origin}/contact`,
    };
  }
  const ld = jsonForScript({
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About ${SITE_NAME}`,
    url: `${origin}/about`,
    mainEntity: org,
  });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

const about: ContentPage = {
  title: "About",
  description: `What ${SITE_NAME} is, who it is for, what it covers and how it is run.`,
  liveStats: true,
  body: ({ contactEmail, origin, coverage, lastUpdatedAt }) => html`<h1>About ${SITE_NAME}</h1>
<p class="lede">${SITE_NAME} collects the salary schedules that public employers in the United States publish, starting with school districts, and shows each one as a searchable table with a link to its source document.</p>
<p>Public pay is public information, but it is scattered across thousands of district websites, board meeting packets and union contracts, often as scanned PDFs. Finding and comparing two districts can take an afternoon. This site puts the schedules in one place, in the same format, so that anyone can look up, compare and check them in a minute.</p>
${coverageSnapshot("Current coverage", coverage, lastUpdatedAt)}

<h2>Who it is for</h2>
<ul>
<li>Teachers comparing districts, negotiating a step placement or planning graduate credits.</li>
<li>People entering the profession and people moving between states.</li>
<li>Coaches, substitute teachers and nurses looking for what public employers pay for their work.</li>
<li>Reporters, researchers, union members and school board members who need a sourced figure quickly.</li>
</ul>

<h2>What it covers</h2>
<ul>
<li><strong>Teacher salary schedules</strong> for public school districts in all 50 states and the District of Columbia, with earlier school years where available. Browse <a href="/#states-heading">by state</a> or see the <a href="/rankings">rankings</a>.</li>
<li><strong>Other school pay:</strong> <a href="/coaching-stipends">coaching and activity stipends</a>, <a href="/substitute-teacher-pay">substitute teacher pay</a> and <a href="/teacher-contracts">contract terms</a> such as days and hours.</li>
<li><strong>Nurse pay</strong> from union contracts and state government pay plans, and <strong>federal pay</strong> (General Schedule with locality pay, and VA nurse pay). See <a href="/nurse-pay">nurse pay</a> and <a href="/federal-pay">federal pay</a>.</li>
<li><strong>Guides and analysis</strong> written for this site: <a href="/guides">guides</a> to how teacher pay works, and trends computed from the schedules.</li>
</ul>
<p>Each district page adds what a PDF alone does not: a salary calculator, key facts, a comparison with nearby districts and the state, and earlier school years.</p>

<h2>Editorial standards and data governance</h2>
<ul>
<li><strong>Primary public sources only:</strong> Every table links back to the board-approved PDF, union contract or state education agency file it came from, along with the exact retrieval date.</li>
<li><strong>No invented or LLM-generated numbers:</strong> Tables are parsed deterministically and checked against strict validation rules before publication. Missing cells stay blank—nothing is guessed or interpolated.</li>
<li><strong>Immutable history and transparent corrections:</strong> Published tables are never silently overwritten; corrections create a new record while preserving earlier years for verification.</li>
<li><strong>Editorial independence:</strong> ${SITE_NAME} is an independent reference project with no affiliation to any school district, union, employer or government agency. Advertising supports hosting and maintenance, and advertisers have zero say over coverage or editorial content.</li>
</ul>
<p>Read the full <a href="/methodology">methodology</a> and <a href="/editorial-policy">editorial policy</a>, or reach us on the <a href="/contact">contact page</a> for corrections, updates or data requests.</p>
${aboutJsonLd(origin, contactEmail)}`,
};

const editorial: ContentPage = {
  title: "Editorial policy",
  description: `How ${SITE_NAME} sources, writes, checks, corrects and updates its content.`,
  body: () => html`<h1>Editorial policy</h1>
<p class="lede">This page explains the standards behind everything on ${SITE_NAME}: the salary tables, the figures computed from them and the guides that explain them.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>Every pay table comes from a document an employer or a state agency publishes: a salary schedule, a board-approved pay plan or a collective bargaining agreement. Every table links to that document, with the date we retrieved it.</li>
<li>We only use documents that are publicly available without logging in, and we respect each website’s robots.txt.</li>
<li>We do not use figures from job boards, salary surveys or self-reported data, and we never estimate a figure that a document does not state.</li>
</ul>

<h2 id="automation">Automation and its limits</h2>
<p>Tables are read from documents by software and must pass automated checks before they are published. The checks are described in the <a href="/methodology#checks">methodology</a>, along with a measured accuracy rate. Passing the checks does not mean a person has verified the table, and every page says so. Figures are never generated, rounded or filled in by a language model.</p>

<h2 id="analysis">Figures, rankings and guides</h2>
<ul>
<li>Medians, rankings, key facts and comparisons are computed by code from the published tables each time a page is generated, so they always match the tables on the site.</li>
<li>Guide text is written for this site to explain how pay works; the numbers in guides are computed in the same way and are not typed in by hand.</li>
<li>We say what a figure covers. A median of the districts on this site is not an official state average, and base pay from a schedule does not include stipends or benefits.</li>
<li>Each guide shows when its text was published and last updated.</li>
</ul>

<h2 id="corrections">Corrections</h2>
<p>If a figure is wrong, use “Report an error” on the district page, or the <a href="/contact">contact page</a>. A published table is never edited in place: a corrected table replaces it as a new record, and the earlier version is kept for reference. Requests from districts, agencies and rights holders to correct, update or remove a table are handled before any other work.</p>

<h2 id="updates">Updates</h2>
<p>We regularly look for newer schedules. When a district publishes a new school year, the new table is added and the earlier one stays available. Pages list the school year of each table and when the document was retrieved, and a <a href="/recently-updated">list of recent updates</a> is on the site.</p>

<h2 id="privacy">Individuals</h2>
<p>We do not publish the names or pay of individual employees, even when a source document includes them. Only the employer’s schedule is shown.</p>

<h2 id="independence">Independence and advertising</h2>
<p>${SITE_NAME} is not affiliated with any school district, union, employer or government agency. The site is supported by advertising. Ads are kept separate from content, and advertisers have no influence over which employers are covered, how tables are presented or what guides say.</p>`,
};

const methodology: ContentPage = {
  title: "Methodology",
  description: "How salary schedules are collected, extracted and checked.",
  liveStats: true,
  body: ({ coverage, lastUpdatedAt }) => html`<h1>Methodology</h1>
<p class="lede">Every table on this site comes from a document that a school district or a state education agency publishes. Each table links to that document.</p>
${coverageSnapshot("Live database snapshot", coverage, lastUpdatedAt)}
<h2 id="sources">Sources</h2>
<p>The list of districts comes from the National Center for Education Statistics (Common Core of Data). Schedules come from district websites and, where available, from data that state education agencies publish. Documents are downloaded only from public pages, respecting each site’s robots.txt and a minimum delay between requests.</p>
<h2 id="document-types">Document types and school years</h2>
<p>Schedules come from three kinds of public documents: board-approved salary schedules posted by the district, collective bargaining agreements between the district and its teachers’ union (where the schedule is usually an appendix), and state data files in which districts report their schedules (for example California’s Form J-90). Every table names its document and links to it.</p>
<p>Each table is labeled with the school year it applies to, for example 2025–26 or 2026–27, read from the document itself. When a multi-year contract lists schedules for several years, the site shows the year currently in force and keeps earlier years on their own pages. If a district has not yet published the current year, its latest schedule is shown with its year, and the page says that a newer schedule may exist.</p>
<h2 id="extraction">Extraction</h2>
<p>Tables are read from the documents automatically. The original labels for steps and lanes are kept as written; lanes are also mapped to common levels (BA, MA and so on) when the mapping is unambiguous, so that districts can be compared. Amounts are stored exactly as printed. Nothing is rounded, interpolated or estimated.</p>
<h2 id="checks">Checks</h2>
<p>Before a table is published automatically it must pass a battery of validation rules: salaries do not fall as steps or lanes rise (unless the document carries an explicit note); every step-by-lane cell is accounted for; every annual salary falls within a plausible range ($15,000 to $250,000) and the top-to-bottom spread stays within 4× so OCR digit errors or non-teacher columns cannot slip through; two independent readers agree cell by cell on district PDFs; and the school year can be read from the document. A table that fails any check is held in a review queue for human inspection and is not published automatically.</p>
<p>Tables taken from a state's own data file (for example California's Form J-90) are an exception: they are what each district reported to the state. If the only problem is a value that looks unusual — pay that goes down from one step to the next, a lane with more education that pays less, or a large change from the previous year — the table is shown as reported, and the district page says which check flagged it. We do not change reported values.</p>
<p>The same applies to tables read from a district's website when the only flag is that the table starts above step 1 (both of our readers agree on it) or that it is from an earlier school year (up to three years old; we show the year and say a newer schedule may exist). Older tables are not shown.</p>
<p><strong>“Passed automated checks” does not mean a person has verified the table.</strong> Extraction can still be wrong. The source document always governs, and you can report an error from the district page.</p>
<h2 id="accuracy">Known accuracy</h2>
<p>We measure extraction against a reference set of 30 schedules from districts in several states, each entered by hand from the source document and checked against it cell by cell. In the latest measurement (November 12, 2026):</p>
<ul>
<li>23 of the 30 tables passed every check and would be published; every one of their 2,435 cells matched the source.</li>
<li>7 tables failed a check and were held for review instead of being published.</li>
<li>No table with a wrong value passed the checks.</li>
</ul>
<p>A reference set this size cannot prove that every table is right. Known weak spots are scanned documents (read with optical character recognition), pages with two schedules side by side, and long contracts where the salary table is one appendix among many; these are more often held for review. If you find a mistake, please use “Report an error” on the district page.</p>
<h2 id="state-medians">State and site medians</h2>
<p>Median figures on the home page, state pages and district pages use each district’s latest published teacher schedule that is stated as annual pay. Daily or hourly schedules are left out because they do not compare with annual salaries. A median says that half of the districts counted pay more and half pay less; it is not a state average and not a ranking.</p>
<h2 id="comparisons">Comparisons</h2>
<p>Nearby-district comparisons use three cells from each district’s latest published schedule: bachelor’s degree at step 1, master’s degree at step 10, and the highest amount on the schedule. When a schedule has no such cell, the comparison shows a dash. Districts define steps and lanes differently, so a comparison is a starting point, not an equivalence.</p>
<h2 id="history">Earlier years</h2>
<p>When a district publishes a new schedule, the earlier one stays available on its own page. A published table is never edited in place: a corrected table replaces it as a new record.${coverage && coverage.districts > 0 ? html` Across the site today, ${plural(coverage.schedules, "published schedule", "published schedules")} cover ${plural(coverage.districts, "district", "districts")}.` : ""}</p>`,
};

const privacy: ContentPage = {
  title: "Privacy",
  description: `What ${SITE_NAME} collects from visitors.`,
  noAds: true,
  body: () => html`<h1>Privacy</h1>
<p class="lede">This site does not use accounts. It uses Google Analytics to count visits and Google AdSense to show ads; both set cookies in your browser.</p>
<h2>Analytics</h2>
<p>We load Google Analytics through Google Tag Manager to learn which pages are visited and how people find the site. Google Analytics sets first-party cookies (such as <code>_ga</code>) and receives your IP address, browser details and the pages you view; we only see aggregated reports. Google processes this data as described in <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses information from sites that use its services</a>. You can block these cookies in your browser settings or install the <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Google Analytics opt-out browser add-on</a>; the site works the same without them.</p>
<p>Our hosting provider’s analytics, Cloudflare Web Analytics, also counts page views. It does not set cookies or identify visitors.</p>
<h2>Approximate location</h2>
<p>On the calculator and compare pages, the site may suggest districts near you. It uses the approximate location (city and state) that our hosting provider, Cloudflare, derives from your connection for each request. This location is not stored and is not linked to you. Suggestions are only shown for visitors in the United States.</p>
<h2>Error reports</h2>
<p>If you send an error report, we store the text you write and the page it refers to. We do not store your name, email address or IP address with the report. Please do not include personal information in the message. Reports are deleted ${REPORT_RETENTION_DAYS} days after they are sent.</p>
<p>The report form uses Cloudflare Turnstile to block spam. Turnstile runs a check in your browser and is covered by <a href="https://www.cloudflare.com/turnstile-privacy-policy/" rel="noopener">Cloudflare’s Turnstile privacy addendum</a>.</p>
<h2>District requests</h2>
<p>If you select “Request this district” on a district without a schedule, we add one to that district’s request count for the day. Nothing about you is stored with it.</p>
<h2>Server logs</h2>
<p>The site runs on Cloudflare, which processes requests and keeps operational logs as described in <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">Cloudflare’s privacy policy</a>.</p>
<p>To limit automated bulk downloading, the site counts requests from each IP address for one minute at a time. The count is kept in memory only and is not stored.</p>
<h2>Advertising</h2>
<p>The site uses Google AdSense to show ads. Google and its partners use cookies and similar technologies to serve ads based on your visits to this site and other sites, to limit how often you see an ad and to measure ads. Google’s use of advertising cookies is described in <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses cookies in advertising</a>.</p>
<p>You can turn off personalized ads from Google in <a href="https://adssettings.google.com/" rel="noopener">My Ad Center</a>, and opt out of personalized ads from many other companies at <a href="https://optout.aboutads.info/" rel="noopener">aboutads.info</a>. Visitors from the European Economic Area, the United Kingdom and Switzerland are asked for consent before personalized ads are shown, and can change their choice at any time.</p>`,
};

/** Điều khoản sử dụng (DECISIONS.md D-112). */
export const TERMS_UPDATED = "2026-11-16";

const terms: ContentPage = {
  title: "Terms of use",
  description: `Terms for using and reusing ${SITE_NAME}.`,
  noAds: true,
  body: () => html`<h1>Terms of use</h1>
<p class="lede">${SITE_NAME} is free to use. These terms explain what the site is, what you can do with what you find here, and what is not allowed. By using the site you agree to them.</p>
<p>Last updated: <time datetime="${TERMS_UPDATED}">November 16, 2026</time>.</p>

<h2>Reference only</h2>
<ul>
<li>Figures are extracted automatically from public documents and may contain errors or be out of date. The district’s own document governs. Actual pay, placement on a schedule and credit for experience are decided by each district.</li>
<li>Nothing on this site is legal, financial or employment advice.</li>
<li>The site is provided as is, without warranty of any kind. We are not liable for decisions made using it.</li>
</ul>

<h2>Source documents</h2>
<p>Salary schedules are published by school districts and state agencies, and the documents belong to their publishers. We link to every source so that each figure can be checked against it.</p>

<h2>What you can do</h2>
<ul>
<li>Look up, compare and print schedules for your own use, including job searches, negotiations, reporting and research.</li>
<li>Quote or share individual figures, a district’s table or a comparison, with a link to the page you took it from.</li>
<li>Download the CSV or Excel file of a schedule and use it in your own work, keeping the source lines at the bottom of the file.</li>
<li>Link to any page on the site.</li>
</ul>
<p>When you reuse our figures, please credit “${SITE_NAME}” with a link to the page, and the district’s own document where you can.</p>

<h2>What is not allowed</h2>
<ul>
<li>Using scrapers or other automated tools that ignore our robots.txt or rate limits to copy or download large parts of the site. Search engines, AI assistants and other crawlers that follow robots.txt are welcome.</li>
<li>Republishing all or a substantial part of the site’s tables, for example as another website, app, dataset or product, without our written permission.</li>
<li>Removing or changing the source and attribution lines in downloaded files when you share them.</li>
<li>Getting around rate limits or other measures that protect the site, or using it in a way that degrades it for others.</li>
</ul>
<p>If you need data in bulk, for example for research or for a union or district, <a href="/contact">contact us</a> and describe what you need.</p>

<h2>Corrections and removal</h2>
<p>Districts, agencies and rights holders that want a table corrected, updated or removed can use the <a href="/contact">contact page</a>. Please include the district name and a link to the page or document. We handle these requests before any other work. To report a wrong figure, use “Report an error” on the district page.</p>

<h2>Changes</h2>
<p>We may update these terms. The date at the top shows the latest version.</p>`,
};

const contact: ContentPage = {
  title: "Contact",
  description: `How to report a data error, request a schedule update or removal, or reach the ${SITE_NAME} editorial team.`,
  noAds: true,
  body: ({ contactEmail }) => {
    const email = contactEmail
      ? html`<p>Direct email: <a href="mailto:${contactEmail}">${contactEmail}</a></p>`
      : html`<p>A direct contact address will be listed here soon.</p>`;
    return html`<h1>Contact ${SITE_NAME}</h1>
<p class="lede">Questions, schedule corrections, district update requests and editorial feedback are welcome. Here is the fastest way to reach the right place.</p>
<h2>Reporting a mistake in a salary table</h2>
<p>If a number, lane label or school year on a district page looks different from the linked source document, use the <strong>“Report an error”</strong> button under the Source section of that district’s page. That links your note directly to the exact table so we can compare it with the source PDF and publish a corrected version without editing history in place.</p>
<h2>School districts, unions and public agencies</h2>
<p>If you represent a school district, teachers’ association, hospital bargaining unit or government agency and want a schedule updated, corrected or removed, email us with the employer name, state and a link to the current public document. We handle requests from employers, agencies and rights holders ahead of all other work.</p>
<h2>Missing districts and new schedules</h2>
<p>If a school district does not have a published schedule on this site yet, search for it and select <strong>“Request this district”</strong> on its page. We use those counts to prioritize which districts to collect next. If you already have a direct link to the public board-approved PDF, feel free to send it by email.</p>
<h2>Research, reporting and editorial questions</h2>
<p>Reporters, researchers and readers with questions about our <a href="/guides">guides</a>, <a href="/methodology">methodology</a> or <a href="/terms">reuse terms</a> can reach us directly by email.</p>
${email}`;
  },
};

export const CONTENT_PAGES: Record<string, ContentPage> = {
  about,
  "editorial-policy": editorial,
  methodology,
  privacy,
  terms,
  contact,
};
