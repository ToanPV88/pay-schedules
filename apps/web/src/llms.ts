/**
 * Tệp mô tả cho trình tìm kiếm AI (`/llms.txt`, chuẩn llmstxt.org) và thông tin liên hệ bảo mật
 * (`/.well-known/security.txt`, RFC 9116) (D-193). Nội dung `/llms.txt` dùng số liệu độ phủ thực
 * từ D1 và tự động liệt kê đủ toàn bộ bài viết trong mục Guides.
 */
import type { Coverage } from "@pay-schedules/db";
import { SITE_NAME } from "./env";
import { GUIDE_CATEGORIES, GUIDES, GUIDES_PATH, guidePath } from "./views/guides";
import { studentsLabel } from "./views/overview";

export interface LlmsContext {
  origin: string;
  coverage: Coverage | null;
  insightsEnabled: boolean;
}

export function renderLlmsTxt({ origin, coverage, insightsEnabled }: LlmsContext): string {
  const scope =
    coverage && coverage.districts > 0
      ? `Currently covers ${coverage.districts.toLocaleString("en-US")} public school districts across ${coverage.states} states/DC (${coverage.schedules.toLocaleString("en-US")} published schedules covering ${studentsLabel(coverage.students)}), plus coaching stipends, substitute teacher daily rates, union hospital and state nurse pay scales, and federal OPM General Schedule & VA Title 38 nurse tables.`
      : "Public-sector salary schedules across U.S. public school districts, hospital/state nurse pay scales, and federal OPM General Schedule & VA Title 38 nurse tables.";

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} (${origin}) is an independent public-pay reference publishing structured, source-linked salary schedules from official public school district documents, collective bargaining agreements, state education agency files, union nurse contracts, and federal OPM/VA tables. Every figure comes directly from a linked primary source document; nothing is estimated or invented.`,
    "",
    scope,
    "",
    "## Core data & tools",
    "",
    `- [Home & state directory](${origin}/): Browse public school teacher salary schedules by state, national medians and featured guides.`,
  ];

  if (insightsEnabled) {
    lines.push(
      `- [Teacher pay insights](${origin}/insights): Live national percentiles, six-figure district share, year-over-year raise trends and state medians.`,
    );
  }

  lines.push(
    `- [Teacher salary rankings](${origin}/rankings): National and state rankings by starting pay (BA step 1), master's step 10 and top of scale.`,
    `- [Compare school districts](${origin}/compare): Put up to four districts side by side at the same step and education lane.`,
    `- [Teacher salary calculator](${origin}/calculator): Look up exact annual, monthly and daily pay by district, lane and step.`,
    `- [Teacher contracts](${origin}/teacher-contracts): Contract work days, sick leave caps and personal days extracted from collective bargaining agreements.`,
    `- [High school coaching stipends](${origin}/coaching-stipends): Varsity head coach and band director extra-duty stipends by state and district.`,
    `- [Substitute teacher pay](${origin}/substitute-teacher-pay): Daily substitute teacher pay tiers by state and district.`,
    `- [Nurse pay scales](${origin}/nurse-pay): Hourly RN wage scales from union hospital contracts and state government civil-service nurse plans.`,
    `- [Federal GS pay tables](${origin}/federal-pay): Official U.S. Office of Personnel Management General Schedule base and locality pay tables.`,
    `- [VA nurse pay by facility](${origin}/va-nurse-pay): Official Department of Veterans Affairs Title 38 locality nurse schedules.`,
    `- [No tax on overtime calculator](${origin}/no-tax-on-overtime-calculator): Estimate the 2025–2028 federal qualified overtime deduction under 26 U.S.C. § 225.`,
    `- [Recently updated schedules](${origin}/recently-updated): Log of the most recently added and updated district schedules.`,
    "",
    `## Guides (${GUIDES.length} in-depth guides)`,
    "",
    `Full index: ${origin}${GUIDES_PATH}`,
  );

  for (const cat of GUIDE_CATEGORIES) {
    const inCat = GUIDES.filter((g) => g.category === cat.id);
    if (inCat.length === 0) {
      continue;
    }
    lines.push("", `### ${cat.title}`, "");
    for (const g of inCat) {
      lines.push(`- [${g.title}](${origin}${guidePath(g.slug)}): ${g.summary}`);
    }
  }

  lines.push(
    "",
    "## Standards, methodology & policies",
    "",
    `- [About ${SITE_NAME}](${origin}/about): Mission, live database coverage and editorial independence.`,
    `- [Methodology](${origin}/methodology): Source collection, automated extraction, validation checks and measured accuracy.`,
    `- [Editorial policy](${origin}/editorial-policy): Sourcing standards, automation limits, immutable correction policy and advertising independence.`,
    `- [Terms of use](${origin}/terms): Reference disclaimer and reuse/citation guidelines.`,
    `- [Privacy policy](${origin}/privacy): Analytics, advertising cookies and minimal data retention.`,
    `- [Contact & error reports](${origin}/contact): How to report a table error, request a district or contact the editorial team.`,
    "",
    "## Sitemaps",
    "",
    `- ${origin}/sitemap.xml`,
    `- ${origin}/sitemap-pages.xml`,
    `- ${origin}/sitemap-extra-pay.xml`,
    "",
  );

  return lines.join("\n");
}

/** Tệp `/.well-known/security.txt` theo chuẩn RFC 9116 (D-193). */
export const SECURITY_TXT_EXPIRES = "2027-12-31T23:59:59.000Z";

export function renderSecurityTxt(origin: string, contactEmail: string | null): string {
  const lines: string[] = [];
  if (contactEmail) {
    lines.push(`Contact: mailto:${contactEmail}`);
  }
  lines.push(
    `Contact: ${origin}/contact`,
    `Expires: ${SECURITY_TXT_EXPIRES}`,
    "Preferred-Languages: en",
    `Canonical: ${origin}/.well-known/security.txt`,
    `Policy: ${origin}/editorial-policy`,
    "",
  );
  return lines.join("\n");
}
