/**
 * Trang điều khoản hợp đồng giáo viên của một học khu (D-145): `/{state}/{district}/contract`.
 * Mỗi điều khoản đi kèm câu trích nguyên văn và số trang trong hợp đồng. Ô bộ đọc không chắc thì
 * không hiện. Học khu không có dòng `contract_terms` thì 404.
 */
import type {
  ContractField,
  ContractTerms,
  District,
  Evidence,
  StateContractStats,
} from "@pay-schedules/db";
import { html, raw } from "hono/html";
import { formatDate, hostOf, plural, safeHttpUrl } from "../format";
import { jsonForScript } from "./faq";
import { adSlot, breadcrumbs, type Html, type Site } from "./layout";
import { districtPath, placeLine } from "./parts";

export const CONTRACT_SLUG = "contract";

export function contractPath(stateSlug: string, districtSlug: string): string {
  return `${districtPath(stateSlug, districtSlug)}/${CONTRACT_SLUG}`;
}

/** Số điều khoản so sánh được (ngày làm việc, trần nghỉ bệnh, nghỉ việc riêng). */
export function comparableCount(t: ContractTerms): number {
  return [
    t.workDays !== null,
    t.sickDaysMax !== null || t.sickUnlimited,
    t.personalDays !== null,
  ].filter(Boolean).length;
}

/** Trang ít hơn hai điều khoản so sánh được thì mỏng: noindex và không vào sitemap. */
export const MIN_COMPARABLE = 2;

export function contractTitle(district: District): string {
  return `${district.name} Teacher Contract: Work Days, Sick Leave and Personal Days`;
}

function days(n: number): string {
  return plural(n, "day", "days");
}

function sickCap(t: ContractTerms): string | null {
  if (t.sickUnlimited) {
    return "No limit";
  }
  return t.sickDaysMax === null ? null : days(t.sickDaysMax);
}

export function contractDescription(district: District, t: ContractTerms): string {
  const parts: string[] = [];
  if (t.workDays !== null) {
    parts.push(`${t.workDays}-day work year`);
  }
  const cap = sickCap(t);
  if (cap !== null) {
    parts.push(t.sickUnlimited ? "unlimited sick leave accumulation" : `sick leave cap of ${cap}`);
  }
  if (t.personalDays !== null) {
    parts.push(`${days(t.personalDays)} of personal leave`);
  }
  const what = parts.length > 0 ? `: ${parts.join(", ")}` : "";
  return `${district.name} (${district.state.code}) teachers' contract${what}. Each term quoted from the agreement with its page number.`;
}

function termLabel(t: ContractTerms): string | null {
  if (t.termStart && t.termEnd) {
    return `${formatDate(t.termStart)} to ${formatDate(t.termEnd)}`;
  }
  if (t.termEnd) {
    return `Through ${formatDate(t.termEnd)}`;
  }
  return null;
}

/** Hai ô: số của học khu kèm chênh lệch so với trung vị, rồi trung vị của bang. */
function compareCells(median: number, district: number): Html {
  const diff = district - median;
  const note =
    diff === 0 ? "same as median" : diff > 0 ? `${diff} more than median` : `${-diff} fewer`;
  return html`<td>${district} <span class="muted">(${note})</span></td><td>${median}</td>`;
}

function comparison(
  t: ContractTerms,
  stats: StateContractStats,
  stateName: string,
  stateSlug: string,
): Html {
  if (stats.districts < 5) {
    return html``;
  }
  const rows: Html[] = [];
  if (t.workDays !== null && stats.workDays.value !== null) {
    rows.push(
      html`<tr><th scope="row">Work days per year</th>${compareCells(stats.workDays.value, t.workDays)}</tr>`,
    );
  }
  if ((t.sickDaysMax !== null || t.sickUnlimited) && stats.sickDaysMax.value !== null) {
    const mine = t.sickUnlimited ? "No limit" : String(t.sickDaysMax);
    rows.push(
      html`<tr><th scope="row">Sick leave accumulation cap (days)</th>${t.sickUnlimited || t.sickDaysMax === null ? html`<td>${mine}</td><td>${stats.sickDaysMax.value}</td>` : compareCells(stats.sickDaysMax.value, t.sickDaysMax)}</tr>`,
    );
  }
  if (t.personalDays !== null && stats.personalDays.value !== null) {
    rows.push(
      html`<tr><th scope="row">Personal days per year</th>${compareCells(stats.personalDays.value, t.personalDays)}</tr>`,
    );
  }
  if (rows.length === 0) {
    return html``;
  }
  const unlimited =
    stats.sickUnlimited > 0
      ? html` ${plural(stats.sickUnlimited, "district allows", "districts allow")} unlimited sick leave accumulation and ${stats.sickUnlimited === 1 ? "is" : "are"} left out of the cap median.`
      : html``;
  return html`<section aria-labelledby="compare-heading">
<h2 id="compare-heading">Compared with other ${stateName} districts</h2>
<div class="table-scroll" role="region" aria-label="Contract terms compared with the state median" tabindex="0">
<table>
<thead><tr><th scope="col">Term</th><th scope="col">This district</th><th scope="col">${stateName} median</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
<p class="muted">Medians of the ${plural(stats.districts, "district", "districts")} whose contract we have read.${unlimited} <a href="/teacher-contracts/${stateSlug}">All ${stateName} districts</a>.</p>
</section>`;
}

const LABELS: [ContractField, string][] = [
  ["term_end", "Contract term"],
  ["work_days", "Work days per year"],
  ["sick_days_per_year", "Sick leave earned per year"],
  ["sick_days_max", "Sick leave accumulation cap"],
  ["personal_days", "Personal leave per year"],
];

function value(t: ContractTerms, field: ContractField): string | null {
  switch (field) {
    case "term_start":
    case "term_end":
      return termLabel(t);
    case "work_days":
      return t.workDays === null ? null : days(t.workDays);
    case "sick_days_per_year":
      return t.sickDaysPerYear === null ? null : days(t.sickDaysPerYear);
    case "sick_days_max":
      return sickCap(t);
    case "personal_days":
      return t.personalDays === null ? null : days(t.personalDays);
  }
}

function quote(e: Evidence | undefined): Html {
  if (!e) {
    return html``;
  }
  return html`<blockquote class="contract-quote"><p>“${e.quote}”</p><footer>Page ${e.page}</footer></blockquote>`;
}

/**
 * Ghi chú luật bang khi hợp đồng không ghi trần tích lũy. Chỉ ghi điều luật đã đối chiếu văn bản
 * (D-148); đây là luật, không phải số đọc từ hợp đồng.
 */
const STATE_SICK_LAW: Record<string, string> = {
  NJ: "New Jersey law (N.J.S.A. 18A:30-3) makes a teacher’s unused statutory sick days accumulate from year to year for later use.",
};

export function stateNote(stateCode: string, t: ContractTerms): Html {
  const note = STATE_SICK_LAW[stateCode];
  if (!note || t.sickDaysMax !== null || t.sickUnlimited) {
    return html``;
  }
  return html`<p class="muted">The agreement does not state a sick leave cap that we could read. ${note}</p>`;
}

/** Câu hỏi và trả lời chỉ dựng từ điều khoản đọc được, kèm số trang của hợp đồng. */
export function contractFaqs(
  district: District,
  t: ContractTerms,
): { question: string; answer: string }[] {
  const name = district.name;
  const page = (f: ContractField) => {
    const e = t.evidence[f];
    return e ? ` (page ${e.page} of the agreement)` : "";
  };
  const out: { question: string; answer: string }[] = [];
  if (t.workDays !== null) {
    out.push({
      question: `How many days do teachers work at ${name}?`,
      answer: `The teachers’ contract sets a work year of ${t.workDays} days${page("work_days")}.`,
    });
  }
  if (t.sickDaysPerYear !== null || t.sickDaysMax !== null || t.sickUnlimited) {
    const parts: string[] = [];
    if (t.sickDaysPerYear !== null) {
      parts.push(
        `Teachers earn ${t.sickDaysPerYear} sick days a year${page("sick_days_per_year")}.`,
      );
    }
    if (t.sickUnlimited) {
      parts.push(`Unused sick leave accumulates without a limit${page("sick_days_max")}.`);
    } else if (t.sickDaysMax !== null) {
      parts.push(
        `Unused sick leave can be banked up to ${t.sickDaysMax} days${page("sick_days_max")}.`,
      );
    }
    out.push({
      question: `How much sick leave do teachers get at ${name}?`,
      answer: parts.join(" "),
    });
  }
  if (t.personalDays !== null) {
    out.push({
      question: `How many personal days do teachers get at ${name}?`,
      answer: `The contract grants ${t.personalDays} personal ${t.personalDays === 1 ? "day" : "days"} a year${page("personal_days")}.`,
    });
  }
  return out;
}

function structuredData(site: Site, district: District, t: ContractTerms): Html {
  const base = `${site.origin}${districtPath(district.state.slug, district.slug)}`;
  const faqs = contractFaqs(district, t);
  const graph: unknown[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${site.origin}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: district.state.name,
          item: `${site.origin}/${district.state.slug}`,
        },
        { "@type": "ListItem", position: 3, name: district.name, item: base },
        {
          "@type": "ListItem",
          position: 4,
          name: "Teacher contract",
          item: `${base}/${CONTRACT_SLUG}`,
        },
      ],
    },
  ];
  if (faqs.length > 0) {
    graph.unshift({
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  const ld = jsonForScript({ "@context": "https://schema.org", "@graph": graph });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

function faqSection(district: District, t: ContractTerms): Html {
  const faqs = contractFaqs(district, t);
  if (faqs.length === 0) {
    return html``;
  }
  const items = faqs.map(
    (f, i) =>
      html`<details class="faq"${i === 0 ? raw(" open") : ""}><summary><h3>${f.question}</h3></summary><p>${f.answer}</p></details>
`,
  );
  return html`<section aria-labelledby="faq-heading">
<h2 id="faq-heading">Questions people ask</h2>
${items}</section>`;
}

export function contractPage(
  site: Site,
  district: District,
  t: ContractTerms,
  stats: StateContractStats,
): Html {
  const base = districtPath(district.state.slug, district.slug);
  const crumbs = breadcrumbs([
    { label: "Home", href: "/" },
    { label: district.state.name, href: `/${district.state.slug}` },
    { label: district.name, href: base },
    { label: "Teacher contract" },
  ]);
  const shown = LABELS.map(([field, label]) => ({ field, label, text: value(t, field) })).filter(
    (r): r is { field: ContractField; label: string; text: string } => r.text !== null,
  );
  const facts = shown.map((r) => html`<div><dt>${r.label}</dt><dd>${r.text}</dd></div>`);
  const quotes = shown.map((r) => {
    const e =
      r.field === "term_end" ? (t.evidence.term_end ?? t.evidence.term_start) : t.evidence[r.field];
    return html`<h3>${r.label}: ${r.text}</h3>
${quote(e)}`;
  });
  const url = safeHttpUrl(t.sourceUrl);
  const link = url
    ? html`<a href="${url}" rel="nofollow noopener">${hostOf(url)}</a> (original document)`
    : html`${t.sourceUrl}`;
  return html`${crumbs}
<h1>${contractTitle(district)}</h1>
<p class="lede">${placeLine(district.city, district.county, district.state.name)}</p>
<p>Terms from the collective bargaining agreement between the district and its teachers’ union, read from the published agreement. Each figure is quoted below with its page number.</p>
<dl class="facts">
${facts}
</dl>
${stateNote(district.state.code, t)}
<p><a href="${base}">Teacher salary schedule for ${district.name}</a></p>
${adSlot(site, "below-summary")}
${comparison(t, stats, district.state.name, district.state.slug)}
<section aria-labelledby="quotes-heading">
<h2 id="quotes-heading">What the contract says</h2>
${quotes}
</section>
${faqSection(district, t)}
<section aria-labelledby="source-heading">
<h2 id="source-heading">Source</h2>
<dl class="facts source">
<div><dt>Source document</dt><dd>${link}</dd></div>
<div><dt>Read on</dt><dd>${formatDate(t.readAt)}</dd></div>
<div><dt>Document fingerprint</dt><dd><code>${t.sha256.slice(0, 12)}</code></dd></div>
</dl>
<p class="muted">Terms are read automatically from the agreement and only shown when the reading is unambiguous; a term we could not read with confidence is left out. The agreement itself governs, and side letters or later amendments may change these terms. See the <a href="/methodology">methodology</a>.</p>
</section>
${adSlot(site, "page-end")}
${structuredData(site, district, t)}`;
}
