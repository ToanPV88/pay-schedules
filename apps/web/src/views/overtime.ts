/** Trang tính khấu trừ "No tax on overtime" (D-144, D-200). */
import { html, raw } from "hono/html";
import { SITE_NAME } from "../env";
import { formatCents } from "../format";
import {
  BRACKETS,
  computeOvertime,
  FILING_STATUSES,
  FIRST_TAX_YEAR,
  LAST_TAX_YEAR,
  type OvertimeInput,
  type OvertimeResult,
} from "../overtime";
import { jsonForScript } from "./faq";
import { breadcrumbs, type Html } from "./layout";

export const OVERTIME_PATH = "/no-tax-on-overtime-calculator";
export const OVERTIME_TITLE = "No tax on overtime calculator";
export const OVERTIME_DESCRIPTION =
  "Estimate the federal overtime deduction (up to $12,500, or $25,000 filing jointly) for 2025–2028: the qualified premium, the income phase-out and the tax it may save.";

export interface OvertimePageData {
  input: OvertimeInput;
  /** Giá trị người dùng gõ, giữ nguyên để hiện lại trong ô. */
  raw: Record<string, string | undefined>;
  origin?: string;
}

const OVERTIME_FAQS = [
  {
    question: "How much is the federal no tax on overtime deduction?",
    answer: `For tax years ${FIRST_TAX_YEAR} through ${LAST_TAX_YEAR}, eligible workers can deduct up to $12,500 per year ($25,000 if married filing jointly) of qualified FLSA overtime premium pay—the extra half-time portion of time-and-a-half pay.`,
  },
  {
    question: "Do public school teachers qualify for the overtime tax deduction?",
    answer:
      "Most salaried K-12 teachers are exempt from federal Fair Labor Standards Act overtime rules, so coaching stipends, extra-duty pay and extended-day contracts do not count as qualified overtime. Hourly non-exempt public employees—such as many nurses, bus drivers, custodians, paraprofessionals and non-exempt federal GS workers—generally qualify on FLSA overtime over 40 hours a week.",
  },
  {
    question: "What is the income limit for the no tax on overtime deduction?",
    answer:
      "The deduction begins to phase out when modified adjusted gross income (MAGI) exceeds $150,000 ($300,000 for married filing jointly). It is reduced by $100 for each full $1,000 of MAGI above the threshold, and is not available when married filing separately.",
  },
  {
    question: "Does the overtime deduction eliminate Social Security, Medicare or state taxes?",
    answer:
      "No. The deduction lowers federal taxable income on Schedule 1-A whether or not you itemize, but it does not reduce Social Security tax, Medicare tax or state income taxes.",
  },
] as const;

function field(id: string, label: string, rawValue: string | undefined, hint: string): Html {
  return html`<div class="field"><label for="ot-${id}">${label}</label>
<input id="ot-${id}" name="${id}" inputmode="decimal" autocomplete="off" value="${rawValue ?? ""}" aria-describedby="ot-${id}-hint">
<small id="ot-${id}-hint" class="muted">${hint}</small></div>`;
}

function form(data: OvertimePageData): Html {
  const statuses = FILING_STATUSES.map(
    (s) =>
      html`<option value="${s.value}"${s.value === data.input.status ? " selected" : ""}>${s.label}</option>`,
  );
  const brackets = BRACKETS.map(
    (b) => html`<option value="${b}"${b === data.input.bracket ? " selected" : ""}>${b}%</option>`,
  );
  return html`<form class="calc ot-form" method="get" action="${OVERTIME_PATH}#ot-result">
<div class="field"><label for="ot-status">Filing status</label>
<select id="ot-status" name="status">${statuses}</select></div>
${field("rate", "Regular hourly rate ($)", data.raw.rate, "Your straight-time rate, not the overtime rate")}
${field("hours", "Overtime hours per week", data.raw.hours, "Hours over 40 in a workweek")}
${field("weeks", "Weeks with overtime", data.raw.weeks, "In the tax year, up to 52")}
${field("tt", "Or: W-2 box 12, code TT ($)", data.raw.tt, "From 2026 W-2s; used instead of the estimate")}
${field("magi", "Modified AGI ($)", data.raw.magi, "Roughly your adjusted gross income")}
<div class="field"><label for="ot-bracket">Federal tax bracket</label>
<select id="ot-bracket" name="bracket"><option value="">Not sure</option>${brackets}</select></div>
<button type="submit">Calculate</button>
</form>`;
}

function result(r: OvertimeResult | null): Html {
  if (r === null) {
    return html`<p class="muted" id="ot-result">Enter your hourly rate, overtime hours and weeks, or the code TT amount from your W-2, then choose Calculate.</p>`;
  }
  if (!r.eligible) {
    return html`<p class="notice" id="ot-result"><strong>Not available when married filing separately.</strong> Married taxpayers must file a joint return to claim the overtime deduction.</p>`;
  }
  const source =
    r.basis === "w2"
      ? "the amount reported in W-2 box 12, code TT"
      : "half your regular rate for each overtime hour (the premium part of time-and-a-half)";
  const saved =
    r.taxSavedCents === null
      ? html``
      : html`<div><dt>Federal income tax saved (estimate)</dt><dd>${formatCents(r.taxSavedCents)}</dd></div>`;
  const phase =
    r.reductionCents > 0
      ? html`<li>Income phase-out: ${formatCents(r.reductionCents)} less ($100 for each full $1,000 of modified AGI over the threshold).</li>`
      : html``;
  const capped =
    r.qualifiedCents > r.capCents ? html`<li>Capped at ${formatCents(r.capCents)}.</li>` : html``;
  return html`<dl class="facts calc-result" id="ot-result" aria-live="polite">
<div><dt>Overtime deduction</dt><dd>${formatCents(r.deductionCents)}</dd></div>
${saved}<div><dt>Qualified overtime</dt><dd>${formatCents(r.qualifiedCents)}</dd></div>
</dl>
<ul class="ot-steps">
<li>Qualified overtime is ${source}.</li>
${capped}${phase}<li>The deduction lowers taxable income on Schedule 1-A whether or not you itemize. It does not lower Social Security, Medicare or state income tax.</li>
</ul>`;
}

function overtimeLd(origin: string | undefined): Html {
  if (!origin) {
    return html``;
  }
  const url = `${origin}${OVERTIME_PATH}`;
  const ld = jsonForScript({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: OVERTIME_TITLE,
        description: OVERTIME_DESCRIPTION,
        url,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: SITE_NAME, url: `${origin}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: OVERTIME_TITLE, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: OVERTIME_FAQS.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  });
  return html`<script type="application/ld+json">${raw(ld)}</script>`;
}

export function overtimePage(data: OvertimePageData): Html {
  const crumbs = breadcrumbs([{ label: "Home", href: "/" }, { label: OVERTIME_TITLE }]);
  const r = computeOvertime(data.input);
  const faqItems = OVERTIME_FAQS.map((f) => html`<dt>${f.question}</dt><dd>${f.answer}</dd>`);
  return html`${crumbs}
<h1>${OVERTIME_TITLE}</h1>
<p class="lede">For tax years ${FIRST_TAX_YEAR} through ${LAST_TAX_YEAR}, workers can deduct the extra half of time-and-a-half pay that federal law requires, up to $12,500 a year ($25,000 on a joint return). Estimate yours below.</p>
${form(data)}
${result(r)}
<section aria-labelledby="ot-who-heading">
<h2 id="ot-who-heading">Who it applies to in public-sector jobs</h2>
<ul>
<li><strong>Hourly staff paid overtime under federal law:</strong> nurses, bus drivers, custodians, paraprofessionals and many federal General Schedule employees in non-exempt positions. Their overtime premium usually qualifies.</li>
<li><strong>Salaried teachers:</strong> teachers are exempt from federal overtime rules, so extra-duty pay, coaching stipends and extended-day pay are not qualified overtime.</li>
<li><strong>Overtime required only by a union contract or state law</strong>, such as pay after 8 hours in a day when the week stays under 40 hours, does not qualify. Only overtime required by section 7 of the Fair Labor Standards Act counts.</li>
<li><strong>Double time:</strong> only the half-time premium counts. The rest of the extra pay does not.</li>
<li>Police and firefighters on special work periods, and public employees who take compensatory time off instead of pay, follow separate rules. Use the amount your employer reports.</li>
</ul>
</section>
<section aria-labelledby="ot-how-heading">
<h2 id="ot-how-heading">How the estimate is worked out</h2>
<ol>
<li>Qualified overtime: half the regular rate × overtime hours per week × weeks. If you enter a W-2 code TT amount, that amount is used instead. Employers must report it from tax year 2026.</li>
<li>Cap: the smaller of that amount and $12,500 ($25,000 married filing jointly).</li>
<li>Phase-out: modified AGI over $150,000 ($300,000 jointly) is divided by $1,000 and rounded down, and the result × $100 is subtracted. This follows Schedule 1-A.</li>
<li>Tax saved: the deduction × the bracket you choose. If the deduction moves you into a lower bracket, the real saving is a little less.</li>
</ol>
<p class="muted">This is an estimate, not tax advice. The rules come from 26 U.S.C. § 225 and IRS guidance on Schedule 1-A. Check your W-2, the <a href="https://www.irs.gov/newsroom/what-to-know-about-the-no-tax-on-overtime-deduction" rel="noopener">IRS page on the overtime deduction</a> or a tax professional before filing.</p>
</section>
<section aria-labelledby="ot-faq-heading">
<h2 id="ot-faq-heading">Questions people ask</h2>
<dl class="faq">${faqItems}</dl>
</section>
<p>See also: <a href="/federal-pay">federal GS pay tables</a>, <a href="/va-nurse-pay">VA nurse pay</a> and the <a href="/calculator">teacher salary calculator</a>.</p>${overtimeLd(data.origin)}`;
}
