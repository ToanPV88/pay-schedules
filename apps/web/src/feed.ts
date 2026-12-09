/**
 * Atom 1.0 feed (`/feed.xml`, D-205): combines recently updated school district salary schedules
 * with recently published or updated teacher pay guides so crawlers, journalists and RSS readers
 * can track fresh public pay updates.
 */
import type { RecentDistrict } from "@pay-schedules/db";
import { SITE_NAME } from "./env";
import { escapeXml, schoolYearLabel } from "./format";
import type { Guide } from "./views/guide-helpers";
import { guidePath } from "./views/guide-helpers";
import { districtPath } from "./views/parts";

export const FEED_PATH = "/feed.xml";

interface FeedEntry {
  id: string;
  title: string;
  link: string;
  updated: string;
  summary: string;
  category: string;
}

/** Normalize SQLite timestamps ("YYYY-MM-DD HH:MM:SS" or "YYYY-MM-DD") to RFC 3339 UTC. */
export function toAtomTimestamp(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T00:00:00Z`;
  }
  const iso = trimmed.includes(" ") ? trimmed.replace(" ", "T") : trimmed;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(iso)) {
    return iso;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(iso)) {
    return `${iso}Z`;
  }
  return "2026-01-01T00:00:00Z";
}

export interface AtomFeedInput {
  origin: string;
  recent: RecentDistrict[];
  guides: Guide[];
  /** Maximum number of guide entries included alongside recently updated districts. */
  guideLimit?: number;
}

export function renderAtomFeed(input: AtomFeedInput): string {
  const { origin, recent, guides, guideLimit = 15 } = input;
  const districtEntries: FeedEntry[] = recent.map((item) => {
    const href = `${origin}${districtPath(item.stateSlug, item.slug)}`;
    const where = [item.city, item.stateName].filter(Boolean).join(", ");
    const year = schoolYearLabel(item.schoolYear);
    const schedulesNote =
      item.schedules > 1 ? `${item.schedules} published schedules` : "published schedule";
    return {
      id: `${href}#${item.schoolYear}`,
      title: `${item.name} (${item.stateName}) — ${year} Teacher Salary Schedule`,
      link: href,
      updated: toAtomTimestamp(item.updatedAt),
      summary: `${item.name}${where ? ` (${where})` : ""} ${year} teacher salary schedule (${schedulesNote}), extracted from the district's official document.`,
      category: "Salary Schedule",
    };
  });

  const sortedGuides = [...guides]
    .sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug))
    .slice(0, guideLimit);

  const guideEntries: FeedEntry[] = sortedGuides.map((g) => {
    const href = `${origin}${guidePath(g.slug)}`;
    return {
      id: href,
      title: g.title,
      link: href,
      updated: toAtomTimestamp(g.updated),
      summary: g.description,
      category: "Guide",
    };
  });

  const entries = [...districtEntries, ...guideEntries].sort((a, b) =>
    b.updated.localeCompare(a.updated),
  );
  const feedUpdated = entries[0]?.updated ?? "2026-01-01T00:00:00Z";

  const entryXml = entries
    .map(
      (e) => `  <entry>
    <id>${escapeXml(e.id)}</id>
    <title>${escapeXml(e.title)}</title>
    <link href="${escapeXml(e.link)}" rel="alternate" type="text/html"/>
    <updated>${escapeXml(e.updated)}</updated>
    <category term="${escapeXml(e.category)}"/>
    <summary>${escapeXml(e.summary)}</summary>
  </entry>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${escapeXml(`${origin}${FEED_PATH}`)}</id>
  <title>${escapeXml(`${SITE_NAME} — Public Pay Schedules & Guides`)}</title>
  <subtitle>${escapeXml("Recently added and updated public school teacher salary schedules and pay guides.")}</subtitle>
  <link href="${escapeXml(`${origin}${FEED_PATH}`)}" rel="self" type="application/atom+xml"/>
  <link href="${escapeXml(`${origin}/`)}" rel="alternate" type="text/html"/>
  <updated>${escapeXml(feedUpdated)}</updated>
  <author>
    <name>${escapeXml(SITE_NAME)}</name>
    <uri>${escapeXml(`${origin}/about`)}</uri>
  </author>
${entryXml}
</feed>
`;
}
