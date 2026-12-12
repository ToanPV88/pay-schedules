/**
 * Worker web (Công đoạn 6). Mọi trang render phía server từ D1 (DECISIONS.md D-004); JavaScript
 * phía client chỉ dùng cho máy tính lương và sắp xếp bảng (`public/site.js`).
 */
import {
  countDistrictRequests,
  countDistrictsOfState,
  countJobPostings,
  countJobPostingsByState,
  countSameNameInState,
  DISTRICT_SORTS,
  type District,
  type DistrictSort,
  deleteOldErrorReports,
  findPayTable,
  getContractTerms,
  getCoverage,
  getDistrictById,
  getDistrictBySlug,
  getLatestSummary,
  getNurseEmployer,
  getPayOverview,
  getPayTable,
  getPublishedScheduleDistrict,
  getSchedule,
  getStateBySlug,
  getStateNursePlan,
  insertErrorReport,
  type JobOccupation,
  latestPayYear,
  listAsReportedChecks,
  listContractDistricts,
  listContractStates,
  listDistrictsOfState,
  listExtraDutyDistricts,
  listExtraDutySchedules,
  listJobPostings,
  listLargestDistricts,
  listMenuStates,
  listNeighbors,
  listNurseEmployers,
  listNurseTables,
  listPayTables,
  listPayTablesOfGroup,
  listPublishedSchedules,
  listRecentlyUpdated,
  listSitemapRows,
  listStateContracts,
  listStateNursePlans,
  listStates,
  listStipendLines,
  listSubstituteRates,
  listSummaryChanges,
  listVaStations,
  listYearHistory,
  type PayOverview,
  REPORT_MAX_LENGTH,
  REPORT_MIN_LENGTH,
  REPORT_RETENTION_DAYS,
  recordDistrictRequest,
  type Schedule,
  type SearchHit,
  type SortDirection,
  type SummaryChange,
  type SummaryEntry,
  searchDistricts,
  stateContractStats,
} from "@pay-schedules/db";
import { type Context, Hono } from "hono";
import { html } from "hono/html";
import { districtAliases } from "./aliases";
import {
  cachePurger,
  cacheTags,
  districtTag,
  JOBS_CACHE,
  MAX_PURGE_DISTRICTS,
  NO_STORE,
  PAGE_CACHE,
  purgeTags,
  STATIC_PAGE_CACHE,
  stateTag,
  TAG_COMPARE,
  TAG_HOME,
  TAG_JOBS,
  TAG_SITEMAP,
  tokensMatch,
} from "./cache";
import { laneCount, positionToIndex } from "./calc";
import { canonicalRedirect } from "./canonical";
import {
  type CompareEntry,
  laneOptions,
  MAX_COMPARE,
  maxSteps,
  parseDistrictKey,
  parseDistrictKeys,
} from "./compare";
import { csvFileName, scheduleCsv } from "./csv";
import { DEMO_DISTRICT, DEMO_HISTORY, DEMO_NEIGHBORS, DEMO_SCHEDULE, DEMO_SUMMARY } from "./demo";
import {
  type AppEnv,
  type Env,
  insightsEnabled,
  isIndexable,
  isProduction,
  jobsEnabled,
  reportsEnabled,
  SITE_NAME,
  thinNoindexEnabled,
} from "./env";
import { thinDistrictPage } from "./facts";
import { FEED_PATH, renderAtomFeed } from "./feed";
import { escapeXml, isSchoolYear } from "./format";
import { guard } from "./guard";
import { computeGuideData, type GuideExtraData } from "./guides";
import { computeInsights, median } from "./insights";
import { refreshUsajobs } from "./jobs";
import { renderLlmsTxt, renderSecurityTxt } from "./llms";
import {
  type ApproxLocation,
  type CfLocation,
  locationFromCf,
  locationFromParam,
  nearbyHits,
} from "./nearby";
import { OVERTIME_PARAMS, parseOvertimeQuery } from "./overtime";
import {
  featuredPairs,
  findEntry,
  isCanonicalOrder,
  isFeatured,
  pairPath,
  parsePair,
} from "./pairs";
import { recoverPath, searchHint } from "./paths";
import { latestSummaries, rankOf } from "./ranks";
import { SECURITY_HEADERS } from "./security";
import { configureSharedData, resetSharedData, sharedData } from "./shared-data";
import { verifyTurnstile } from "./turnstile";
import { CONTENT_PAGES } from "./views/content";
import {
  CONTRACT_SLUG,
  comparableCount,
  contractDescription,
  contractPage,
  contractPath,
  contractTitle,
  MIN_COMPARABLE,
} from "./views/contract";
import {
  CONTRACT_SORTS,
  CONTRACTS_PATH,
  type ContractSort,
  contractsHubPage,
  contractsStateDescription,
  contractsStatePage,
  contractsStatePath,
  contractsStateTitle,
  MIN_CONTRACT_DISTRICTS,
} from "./views/contracts-hub";
import {
  type DistrictPageData,
  type DistrictRanks,
  districtDescription,
  districtDocumentTitle,
  districtPage,
  districtTitle,
  missingSchedulePage,
  requestThanksPage,
  type Selection,
} from "./views/district";
import {
  COACHING_SLUG,
  coachingDescription,
  coachingPage,
  coachingPath,
  coachingTitle,
  SUBSTITUTE_SLUG,
  substituteDescription,
  substitutePage,
  substitutePath,
  substituteTitle,
} from "./views/extra";
import {
  byDistrict,
  COACHING_RANKING_PATH,
  coachingHubDescription,
  coachingHubPage,
  coachingStateDescription,
  coachingStatePage,
  groupByState,
  MIN_DISTRICTS,
  SUBSTITUTE_RANKING_PATH,
  substituteHubDescription,
  substituteHubPage,
  substituteStateDescription,
  substituteStatePage,
} from "./views/extra-rankings";
import {
  FEDERAL_PATH,
  federalIndexPage,
  gsLocalityPage,
  gsPath,
  VA_NURSE_PATH,
  vaIndexPage,
  vaStationPage,
  vaStationPath,
} from "./views/federal";
import {
  GUIDES,
  GUIDES_PATH,
  guideBySlug,
  guideNeedsExtraData,
  guidePage,
  guidePath,
  guidesIndexPage,
  stateAnalysis,
} from "./views/guides";
import { INSIGHTS_PATH, insightsPage } from "./views/insights";
import {
  JOBS_PAGE_SIZE,
  jobsPage,
  jobsPath,
  OCCUPATION_INFO,
  occupationBySlug,
} from "./views/jobs";
import { type Html, type PageMeta, pageTitle, renderPage, type Site } from "./views/layout";
import {
  NURSE_PATH,
  nurseDescription,
  nurseEmployerPage,
  nurseEmployerPath,
  nurseIndexPage,
  nurseTitle,
} from "./views/nurses";
import {
  OVERTIME_DESCRIPTION,
  OVERTIME_PATH,
  OVERTIME_TITLE,
  overtimePage,
} from "./views/overtime";
import { RECENT_PAGE_SIZE, recentPage, recentPath } from "./views/overview";
import {
  errorPage,
  HOME_LARGEST,
  HOME_RECENT,
  homePage,
  notFoundPage,
  SEARCH_LIMIT,
  STATE_PAGE_SIZE,
  STATE_RECENT,
  searchPage,
  stateMetaDescription,
  statePage,
  TOP_LIMIT,
} from "./views/pages";
import { headToHead, pairFaqSection, pairSummary } from "./views/pair";
import { districtPath, placeLine } from "./views/parts";
import {
  indexablePagePaths,
  MIN_INDEXED_STATE,
  milestoneBySlug,
  rankingHasRows,
  rankingMeta,
  rankingPage,
  rankingPath,
  rankingsOverviewPage,
} from "./views/rankings";
import {
  STATE_NURSE_PATH,
  stateNurseDescription,
  stateNurseIndexPage,
  stateNurseListing,
  stateNursePage,
  stateNursePath,
  stateNurseTitle,
} from "./views/state-nurses";
import { calculatorPage, comparePage, type ReportError, reportPage } from "./views/tools";
import { scheduleXlsx, XLSX_TYPE, xlsxFileName } from "./xlsx";

export type { Env } from "./env";

/** Số migration đã áp lên CSDL, đọc từ bảng `d1_migrations` do wrangler tạo. */
export async function appliedMigrations(db: D1Database): Promise<number | null> {
  try {
    const row = await db.prepare("SELECT COUNT(*) AS n FROM d1_migrations").first<{ n: number }>();
    return row?.n ?? 0;
  } catch {
    // Bảng chưa tồn tại: chưa áp migration nào. Không lộ chi tiết lỗi ra ngoài.
    return null;
  }
}

const NEIGHBOR_LIMIT = 10;

export const app = new Hono<AppEnv>();

app.use("*", async (c, next) => {
  // Một tên miền chính (canonical.ts, D-113); chạy trước mọi việc khác.
  const target = canonicalRedirect(c.req.url, c.req.method, c.env.CANONICAL_ORIGIN);
  if (target !== null) {
    // `private`: bộ nhớ đệm của Worker không phân biệt tên miền, nên bản 301 của workers.dev hay www
    // mà được lưu sẽ bị trả cho cả payschedules.org thành vòng lặp (sự cố 2026-11-19, D-124).
    c.header("Cache-Control", "private, max-age=86400");
    return c.redirect(target, 301);
  }
  // Lớp Cache API của số liệu tổng hợp (D-187) chỉ bật khi có tên miền chính: test đặt
  // CANONICAL_ORIGIN rỗng nên luôn đọc D1.
  configureSharedData(
    isProduction(c.env) && c.env.CANONICAL_ORIGIN ? c.env.CANONICAL_ORIGIN : null,
  );
  await next();
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    c.header(name, value);
  }
  if (!isIndexable(c.env)) {
    c.header("X-Robots-Tag", "noindex, nofollow");
  }
});

// Giới hạn tần suất và chuẩn hoá tham số (src/guard.ts). Đặt sau middleware header để phản hồi 429
// và 301 cũng có header bảo mật.
app.use("*", guard);

function site(c: Context<AppEnv>): Site {
  return { env: c.env, origin: new URL(c.req.url).origin };
}

interface Caching {
  control: string;
  tags?: string[];
}

/** Số bang trong menu "States" ở header. */
const MENU_STATE_LIMIT = 8;

/**
 * Bang cho menu "States": header có ở mọi trang, nên giữ qua `sharedData` (bộ nhớ isolate và Cache
 * API, D-187) thay vì đọc D1 mỗi lần dựng trang. Lỗi truy vấn thì trả rỗng để dùng danh sách sẵn.
 */
function menuStates(db: D1Database): Promise<{ name: string; slug: string }[]> {
  return sharedData("menu-states", () =>
    listMenuStates(db, MENU_STATE_LIMIT).then((rows) =>
      rows.map((r) => ({ name: r.name, slug: r.slug })),
    ),
  ).catch(() => []);
}

/** Chỉ dùng trong test: bỏ danh sách bang đã nhớ để đọc lại từ D1. */
export function resetMenuCache(): void {
  resetSharedData("menu-states");
}

async function page(
  c: Context<AppEnv>,
  meta: PageMeta,
  body: Html,
  caching: Caching,
  status: 200 | 400 | 404 | 500 = 200,
) {
  c.header("Cache-Control", caching.control);
  if (caching.tags) {
    c.header("Cache-Tag", cacheTags(...caching.tags));
  }
  const states = await menuStates(c.env.DB);
  return c.html(renderPage({ ...site(c), menuStates: states }, meta, body), status);
}

async function notFound(c: Context<AppEnv>) {
  const url = new URL(c.req.url);
  if (c.req.method === "GET" || c.req.method === "HEAD") {
    // Mã bang, tên học khu thêm đuôi (D-154): đoán chắc thì chuyển về trang đúng.
    const target = await recoverPath(c.env.DB, url.pathname);
    if (target !== null && target !== url.pathname) {
      c.header("Cache-Control", "public, max-age=86400");
      return c.redirect(`${target}${url.search}`, 301);
    }
  }
  const meta = { title: pageTitle("Page not found"), noindex: true, script: true };
  return page(c, meta, notFoundPage(searchHint(url.pathname)), { control: NO_STORE }, 404);
}

/** Trang có tham số (máy tính, tìm kiếm) không nên được lập chỉ mục riêng. */
function hasQuery(c: Context<AppEnv>): boolean {
  return new URL(c.req.url).search !== "";
}

// ---------------------------------------------------------------- vận hành

app.get("/healthz", async (c) => {
  const migrations = await appliedMigrations(c.env.DB);
  c.header("Cache-Control", NO_STORE);
  return c.json({ ok: migrations !== null, environment: c.env.ENVIRONMENT, migrations });
});

/** ads.txt (D-141): người bán quảng cáo được phép cho site, theo mã AdSense. */
app.get("/ads.txt", async (c) => {
  const client = c.env.ADSENSE_CLIENT ?? "";
  const m = /^ca-(pub-\d{16})$/.exec(client);
  if (!m) {
    return notFound(c);
  }
  c.header("Cache-Control", "public, max-age=3600");
  return c.text(`google.com, ${m[1]}, DIRECT, f08c47fec0942fa0\n`);
});

app.get("/robots.txt", (c) => {
  c.header("Cache-Control", "public, max-age=300");
  if (!isIndexable(c.env)) {
    return c.text("User-agent: *\nDisallow: /\n");
  }
  const origin = new URL(c.req.url).origin;
  return c.text(
    `User-agent: *\nDisallow: /report\nDisallow: /api/\nAllow: /\nSitemap: ${origin}/sitemap-index.xml\nSitemap: ${origin}/sitemap.xml\nSitemap: ${origin}/sitemap-extra-pay.xml\nSitemap: ${origin}/sitemap-pages.xml\n`,
  );
});

/** Tệp `/llms.txt` cho trình tìm kiếm AI (chuẩn llmstxt.org, D-193). */
app.get("/llms.txt", async (c) => {
  const origin = site(c).origin;
  const coverage = await getCoverage(c.env.DB).catch(() => null);
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(TAG_HOME));
  return c.text(
    renderLlmsTxt({
      origin,
      coverage,
      insightsEnabled: insightsEnabled(c.env),
    }),
  );
});

/** Tệp `/.well-known/security.txt` theo chuẩn RFC 9116 (D-193). */
app.get("/.well-known/security.txt", (c) => {
  const origin = site(c).origin;
  c.header("Cache-Control", "public, max-age=86400");
  return c.text(renderSecurityTxt(origin, c.env.CONTACT_EMAIL || null));
});

app.get("/security.txt", (c) => {
  c.header("Cache-Control", "public, max-age=86400");
  return c.redirect("/.well-known/security.txt", 301);
});

/** Trang bảng lương liên bang cho sitemap (D-065, D-189): trang tổng, và từng lá khi không thu gọn. */
async function federalSitemapPaths(db: D1Database, includeLeaves: boolean): Promise<string[]> {
  const paths: string[] = [];
  const gsYear = await latestPayYear(db, "gs_locality").catch(() => null);
  if (gsYear !== null) {
    paths.push(FEDERAL_PATH);
    if (includeLeaves) {
      paths.push(gsPath("base"));
      for (const t of await listPayTables(db, "gs_locality", gsYear)) {
        paths.push(gsPath(t.slug));
      }
    }
  }
  const vaYear = await latestPayYear(db, "va_nurse").catch(() => null);
  if (vaYear !== null) {
    paths.push(VA_NURSE_PATH);
    if (includeLeaves) {
      for (const s of await listVaStations(db, vaYear)) {
        paths.push(vaStationPath(s.groupSlug));
      }
    }
  }
  return paths;
}

/** Sitemap Index gộp cả 3 sitemap để Google/Bing quét đồng bộ từ một URL (D-208). */
app.get("/sitemap-index.xml", async (c) => {
  const origin = new URL(c.req.url).origin;
  const recent = await listRecentlyUpdated(c.env.DB, { limit: 1 });
  const latestSchedule = recent[0]?.updatedAt?.slice(0, 10) ?? "";
  const latestGuide =
    GUIDES.map((g) => g.updated)
      .sort()
      .at(-1) ?? "";
  const latestPages = latestSchedule >= latestGuide ? latestSchedule : latestGuide;
  const entry = (path: string, lastmod: string) =>
    `<sitemap><loc>${escapeXml(`${origin}${path}`)}</loc>${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ""}</sitemap>`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entry("/sitemap.xml", latestSchedule)}
${entry("/sitemap-pages.xml", latestPages)}
${entry("/sitemap-extra-pay.xml", latestSchedule)}
</sitemapindex>
`;
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(TAG_SITEMAP));
  c.header("Content-Type", "application/xml; charset=utf-8");
  return c.body(body);
});

/** Sitemap chỉ liệt kê trang học khu có bảng published (PLAN Công đoạn 6, nghiệm thu; D-189). */
app.get("/sitemap.xml", async (c) => {
  const origin = new URL(c.req.url).origin;
  const thinNoindex = thinNoindexEnabled(c.env);
  const rows = await listSitemapRows(c.env.DB, {
    excludeThin: thinNoindex,
    latestOnly: thinNoindex,
  });
  const urls: string[] = [];
  let previous = "";
  for (const row of rows) {
    const base = districtPath(row.stateSlug, row.districtSlug);
    // Hàng đầu của mỗi học khu là năm mới nhất: URL không kèm năm.
    const path = base === previous ? `${base}/${row.schoolYear}` : base;
    previous = base;
    const lastmod = row.lastPublished ? `<lastmod>${escapeXml(row.lastPublished)}</lastmod>` : "";
    urls.push(`<url><loc>${escapeXml(`${origin}${path}`)}</loc>${lastmod}</url>`);
  }
  for (const path of await federalSitemapPaths(c.env.DB, !thinNoindex)) {
    urls.push(`<url><loc>${escapeXml(`${origin}${path}`)}</loc></url>`);
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(TAG_SITEMAP));
  c.header("Content-Type", "application/xml; charset=utf-8");
  return c.body(body);
});

/**
 * Sitemap riêng cho trang chủ, công cụ, trang bang, xếp hạng, cặp so sánh nổi bật, bài hướng dẫn
 * và insights có dữ liệu (D-198); /sitemap.xml giữ nguyên cho trang học khu.
 */
app.get("/sitemap-pages.xml", async (c) => {
  const origin = new URL(c.req.url).origin;
  const [entries, recent] = await Promise.all([
    latestSummaries(c.env.DB),
    listRecentlyUpdated(c.env.DB, { limit: 1 }),
  ]);
  const stateLastmod = new Map<string, string>();
  let latestEntryDate = "";
  for (const e of entries) {
    const day = e.publishedAt?.slice(0, 10) ?? "";
    if (!day) {
      continue;
    }
    if (day > latestEntryDate) {
      latestEntryDate = day;
    }
    const prev = stateLastmod.get(e.stateSlug) ?? "";
    if (day > prev) {
      stateLastmod.set(e.stateSlug, day);
    }
  }
  const latestUpdate = recent[0]?.updatedAt?.slice(0, 10) || latestEntryDate || undefined;
  const latestGuideUpdate = GUIDES.map((g) => g.updated)
    .sort()
    .at(-1);
  const pathLastmod = (path: string): string | undefined => {
    const rankState = path.match(/^\/rankings\/[^/]+\/([^/]+)$/);
    if (rankState?.[1]) {
      return stateLastmod.get(rankState[1]);
    }
    if (path === "/rankings" || path.startsWith("/rankings/")) {
      return latestUpdate;
    }
    const stateSlug = path.slice(1);
    return stateLastmod.get(stateSlug);
  };
  const pairLastmod = (a: SummaryEntry, b: SummaryEntry): string | undefined => {
    const da = a.publishedAt?.slice(0, 10) ?? "";
    const dbDate = b.publishedAt?.slice(0, 10) ?? "";
    const max = da >= dbDate ? da : dbDate;
    return max || undefined;
  };
  const urlEntry = (path: string, lastmod?: string) =>
    `<url><loc>${escapeXml(`${origin}${path}`)}</loc>${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ""}</url>`;
  const urls: string[] = [];
  if (entries.length > 0) {
    urls.push(
      urlEntry("/", latestUpdate),
      urlEntry("/compare"),
      urlEntry("/calculator"),
      urlEntry(OVERTIME_PATH),
      ...indexablePagePaths(entries).map((p) => urlEntry(p, pathLastmod(p))),
      urlEntry(GUIDES_PATH, latestGuideUpdate || undefined),
      ...GUIDES.map((g) => urlEntry(guidePath(g.slug), g.updated)),
      ...(insightsEnabled(c.env) ? [urlEntry(INSIGHTS_PATH, latestUpdate)] : []),
      ...featuredPairs(entries).map(([a, b]) => urlEntry(pairPath(a, b), pairLastmod(a, b))),
    );
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(TAG_SITEMAP));
  c.header("Content-Type", "application/xml; charset=utf-8");
  return c.body(body);
});

app.get(FEED_PATH, async (c) => {
  const origin = new URL(c.req.url).origin;
  const recent = await listRecentlyUpdated(c.env.DB, { limit: 25 });
  const body = renderAtomFeed({ origin, recent, guides: GUIDES });
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(TAG_HOME));
  c.header("Content-Type", "application/atom+xml; charset=utf-8");
  return c.body(body);
});

app.get("/sitemap-extra-pay.xml", async (c) => {
  const origin = new URL(c.req.url).origin;
  const thinNoindex = thinNoindexEnabled(c.env);
  const entry =
    (path: (stateSlug: string, districtSlug: string) => string) =>
    (r: { stateSlug: string; districtSlug: string; publishedAt: string | null }) => {
      const lastmod = r.publishedAt ? `<lastmod>${escapeXml(r.publishedAt)}</lastmod>` : "";
      const loc = escapeXml(`${origin}${path(r.stateSlug, r.districtSlug)}`);
      return `<url><loc>${loc}</loc>${lastmod}</url>`;
    };
  const nurses = await listNurseEmployers(c.env.DB);
  const statePlans = await listStateNursePlans(c.env.DB);
  const stipendRows = byDistrict(await listStipendLines(c.env.DB));
  const substituteRows = await listSubstituteRates(c.env.DB);
  const contractStates = (await listContractStates(c.env.DB)).filter(
    (s) => s.districts >= MIN_CONTRACT_DISTRICTS,
  );
  const indexedContractStates = new Set(contractStates.map((s) => s.slug));
  const contractDistricts = (await listContractDistricts(c.env.DB)).filter(
    (r) => !thinNoindex || indexedContractStates.has(r.stateSlug),
  );
  const rankingPaths = [
    ...(stipendRows.length ? [COACHING_RANKING_PATH] : []),
    ...groupByState(stipendRows)
      .filter((g) => g.rows.length >= MIN_DISTRICTS)
      .map((g) => `${COACHING_RANKING_PATH}/${g.state.slug}`),
    ...(substituteRows.length ? [SUBSTITUTE_RANKING_PATH] : []),
    ...groupByState(substituteRows)
      .filter((g) => g.rows.length >= MIN_DISTRICTS)
      .map((g) => `${SUBSTITUTE_RANKING_PATH}/${g.state.slug}`),
  ];
  const urls = [
    ...(thinNoindex
      ? []
      : (await listExtraDutyDistricts(c.env.DB, "extra_duty")).map(entry(coachingPath))),
    ...(thinNoindex
      ? []
      : (await listExtraDutyDistricts(c.env.DB, "substitute")).map(entry(substitutePath))),
    ...contractStates
      .flatMap((s, i) => [...(i === 0 ? [CONTRACTS_PATH] : []), contractsStatePath(s.slug)])
      .map((p) => `<url><loc>${escapeXml(`${origin}${p}`)}</loc></url>`),
    ...contractDistricts.map((r) => entry(contractPath)({ ...r, publishedAt: r.readAt })),
    ...(nurses.length || statePlans.length
      ? [`<url><loc>${escapeXml(`${origin}${NURSE_PATH}`)}</loc></url>`]
      : []),
    ...(statePlans.length
      ? [STATE_NURSE_PATH, ...statePlans.map((p) => stateNursePath(p.stateSlug))].map(
          (p) => `<url><loc>${escapeXml(`${origin}${p}`)}</loc></url>`,
        )
      : []),
    ...rankingPaths.map((p) => `<url><loc>${escapeXml(`${origin}${p}`)}</loc></url>`),
    ...nurses.map(
      (n) =>
        `<url><loc>${escapeXml(`${origin}${nurseEmployerPath(n.stateSlug, n.slug)}`)}</loc><lastmod>${escapeXml(n.updatedAt)}</lastmod></url>`,
    ),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(TAG_SITEMAP));
  c.header("Content-Type", "application/xml; charset=utf-8");
  return c.body(body);
});

/**
 * Pipeline gọi sau khi publish để xóa cache các trang liên quan (DECISIONS.md D-102).
 * Body: `{"districtIds": [1, 2]}`. Header: `Authorization: Bearer <PURGE_TOKEN>`.
 */
/**
 * Lấy tin USAJOBS ngay, không chờ lịch hằng ngày (D-135). Cùng token với /internal/purge; gọi từ
 * workflow "Jobs refresh" (bấm tay).
 */
app.post("/internal/jobs-refresh", async (c) => {
  c.header("Cache-Control", NO_STORE);
  const expected = c.env.PURGE_TOKEN;
  const given = (c.req.header("Authorization") ?? "").replace(/^Bearer /, "");
  if (!expected || !(await tokensMatch(given, expected))) {
    return c.json({ ok: false, error: "unauthorized" }, 401);
  }
  const result = await refreshUsajobs(c.env, new Date());
  if (!result) {
    return c.json({ ok: false, error: "USAJOBS secrets are not set" }, 501);
  }
  let ctx: unknown = null;
  try {
    ctx = c.executionCtx;
  } catch {
    ctx = null;
  }
  const purged = (await cachePurger(ctx)?.purge({ tags: [TAG_JOBS] })) ?? null;
  return c.json({ ok: true, ...result, purged });
});

app.post("/internal/purge", async (c) => {
  c.header("Cache-Control", NO_STORE);
  const expected = c.env.PURGE_TOKEN;
  const given = (c.req.header("Authorization") ?? "").replace(/^Bearer /, "");
  if (!expected || !(await tokensMatch(given, expected))) {
    return c.json({ ok: false, error: "unauthorized" }, 401);
  }
  let ids: number[] = [];
  try {
    const body = (await c.req.json()) as { districtIds?: unknown };
    if (Array.isArray(body.districtIds)) {
      ids = body.districtIds.filter((x): x is number => Number.isInteger(x) && x > 0);
    }
  } catch {
    return c.json({ ok: false, error: "invalid JSON" }, 400);
  }
  if (ids.length === 0 || ids.length > MAX_PURGE_DISTRICTS) {
    return c.json({ ok: false, error: `districtIds: 1 to ${MAX_PURGE_DISTRICTS} ids` }, 400);
  }
  const tags = await purgeTags(c.env.DB, ids);
  let ctx: unknown = null;
  try {
    ctx = c.executionCtx;
  } catch {
    ctx = null;
  }
  const purger = cachePurger(ctx);
  if (!purger) {
    return c.json({ ok: false, error: "cache purge is not available here", tags }, 501);
  }
  const result = await purger.purge({ tags });
  const status = result.success ? 200 : 502;
  return c.json({ ok: result.success, tags, errors: result.errors ?? [] }, status);
});

// ---------------------------------------------------------------- trang chủ, tìm kiếm

app.get("/", async (c) => {
  const db = c.env.DB;
  const [states, coverage, pay, recent, largest] = await Promise.all([
    listStates(db),
    getCoverage(db),
    getPayOverview(db),
    listRecentlyUpdated(db, { limit: HOME_RECENT }),
    listLargestDistricts(db, HOME_LARGEST),
  ]);
  const meta = {
    title: `${SITE_NAME}: public school teacher salary schedules`,
    description:
      "Look up the teacher salary schedule of a US public school district, with a salary calculator, nearby-district comparison and a link to the source document.",
    canonicalPath: "/",
    script: true,
  };
  const body = homePage({
    states,
    coverage,
    pay,
    recent,
    largest,
    insightsEnabled: insightsEnabled(c.env),
    origin: site(c).origin,
    contactEmail: c.env.CONTACT_EMAIL || null,
  });
  return page(c, meta, body, { control: PAGE_CACHE, tags: [TAG_HOME] });
});

app.get("/recently-updated", async (c) => {
  const db = c.env.DB;
  const pageNo = Number(c.req.query("page") ?? "1");
  if (!Number.isInteger(pageNo) || pageNo < 1 || pageNo > 1000) {
    return notFound(c);
  }
  const coverage = await getCoverage(db);
  const pages = Math.max(1, Math.ceil(coverage.districts / RECENT_PAGE_SIZE));
  if (pageNo > pages) {
    return notFound(c);
  }
  const offset = (pageNo - 1) * RECENT_PAGE_SIZE;
  const items = await listRecentlyUpdated(db, { limit: RECENT_PAGE_SIZE, offset });
  const meta = {
    title: pageTitle(pageNo > 1 ? `Recently updated, page ${pageNo}` : "Recently updated"),
    description:
      "School districts whose teacher salary schedule was most recently added or updated, with the school year of each schedule.",
    canonicalPath: recentPath(pageNo),
    noindex: pageNo > 1,
  };
  const body = recentPage({ items, total: coverage.districts, page: pageNo }, site(c).origin);
  // Danh sách đổi mỗi lần publish: dùng thẻ trang chủ để bị xóa cùng lúc (D-102).
  return page(c, meta, body, { control: PAGE_CACHE, tags: [TAG_HOME] });
});

function queryParam(c: Context<AppEnv>, name: string): string {
  return (c.req.query(name) ?? "").trim().slice(0, 80);
}

async function search(c: Context<AppEnv>, query: string): Promise<SearchHit[]> {
  return query === "" ? [] : await searchDistricts(c.env.DB, query, SEARCH_LIMIT);
}

app.get("/search", async (c) => {
  const query = queryParam(c, "q");
  const hits = await search(c, query);
  const meta = { title: pageTitle("Search school districts"), noindex: true, script: true };
  const caching = { control: "public, max-age=300, s-maxage=3600" };
  return page(c, meta, searchPage(query, hits), caching);
});

/** Số gợi ý tối đa khi gõ vào ô tìm kiếm. */
const SUGGEST_LIMIT = 8;

/**
 * Gợi ý học khu khi gõ (site.js). Cùng truy vấn với /search, ít kết quả hơn, trả JSON. Dưới hai ký
 * tự thì trả danh sách rỗng để không quét cả bảng FTS với một chữ cái.
 */
app.get("/api/suggest", async (c) => {
  const query = queryParam(c, "q");
  const hits = query.length < 2 ? [] : await searchDistricts(c.env.DB, query, SUGGEST_LIMIT);
  c.header("Cache-Control", "public, max-age=300, s-maxage=3600");
  c.header("X-Robots-Tag", "noindex");
  return c.json({
    q: query,
    hits: hits.map((hit) => ({
      name: hit.name,
      place: placeLine(hit.city, hit.county, hit.state.name),
      href: districtPath(hit.state.slug, hit.slug),
      key: `${hit.state.slug}/${hit.slug}`,
      hasSchedule: hit.hasSchedule,
    })),
  });
});

// ---------------------------------------------------------------- trang nội dung

for (const [slug, content] of Object.entries(CONTENT_PAGES)) {
  app.get(`/${slug}`, async (c) => {
    const meta = {
      title: pageTitle(content.title),
      description: content.description,
      canonicalPath: `/${slug}`,
      noAds: content.noAds,
    };
    const contactEmail = c.env.CONTACT_EMAIL || null;
    const origin = site(c).origin;
    if (content.liveStats) {
      const [coverage, recent] = await Promise.all([
        getCoverage(c.env.DB).catch(() => null),
        listRecentlyUpdated(c.env.DB, { limit: 1 }).catch(() => []),
      ]);
      const body = content.body({
        contactEmail,
        origin,
        coverage,
        lastUpdatedAt: recent[0]?.updatedAt ?? null,
      });
      return page(c, meta, body, { control: PAGE_CACHE, tags: [TAG_HOME] });
    }
    const body = content.body({ contactEmail, origin });
    return page(c, meta, body, { control: STATIC_PAGE_CACHE });
  });
}

// ---------------------------------------------------------------- dữ liệu của một học khu

/** Bảng published của một năm học, đọc đầy đủ. */
async function schedulesOfYear(
  db: D1Database,
  districtId: number,
  year: string,
): Promise<Schedule[]> {
  const published = await listPublishedSchedules(db, districtId);
  const ids = published.filter((s) => s.schoolYear === year).map((s) => s.id);
  const schedules = await Promise.all(ids.map((id) => getSchedule(db, id)));
  return schedules.filter((s): s is Schedule => s !== null);
}

/** Đọc lựa chọn máy tính từ query: `s` (id bảng), `lane`, `step` (đếm từ 1). */
function selectionOf(c: Context<AppEnv>, schedules: Schedule[]): Selection | null {
  const id = Number(c.req.query("s"));
  const schedule = schedules.find((s) => s.id === id);
  if (!schedule) {
    return null;
  }
  return {
    scheduleId: schedule.id,
    laneIndex: positionToIndex(c.req.query("lane"), laneCount(schedule)),
    stepIndex: positionToIndex(c.req.query("step"), schedule.steps.length),
  };
}

async function latestSchedules(db: D1Database, district: District): Promise<Schedule[]> {
  const published = await listPublishedSchedules(db, district.id);
  const latest = published[0]?.schoolYear;
  return latest ? await schedulesOfYear(db, district.id, latest) : [];
}

// ---------------------------------------------------------------- so sánh, máy tính

/**
 * Học khu gần người xem (site.js gọi sau khi /calculator hoặc /compare tải). Bản production chỉ dùng
 * vị trí gần đúng Cloudflare gắn vào request; bản preview nhận thêm ?near=TX để thử từ ngoài Mỹ.
 * Không lưu IP hay vị trí; phản hồi chỉ cache ở trình duyệt người xem.
 */
app.get("/api/nearby", async (c) => {
  c.header("Cache-Control", "private, max-age=600");
  c.header("X-Robots-Tag", "noindex");
  const near = c.req.query("near");
  let loc: ApproxLocation | null = null;
  if (near && !isProduction(c.env)) {
    loc = await locationFromParam(c.env.DB, near);
  } else {
    loc = locationFromCf(c.req.raw.cf as CfLocation | undefined);
  }
  if (!loc) {
    return c.json({ basis: "none", hits: [] });
  }
  const hits = await nearbyHits(c.env.DB, loc);
  if (hits.length === 0) {
    return c.json({ basis: "none", hits: [] });
  }
  return c.json({ basis: "location", label: loc.label, hits });
});

/** Số học khu gợi ý sẵn ở trang /calculator và /compare khi chưa chọn học khu nào. */
const POPULAR_LIMIT = 8;

app.get("/compare", async (c) => {
  const keys = parseDistrictKeys(c.req.query("d"));
  const entries: CompareEntry[] = [];
  for (const key of keys) {
    const district = await getDistrictBySlug(c.env.DB, key.stateSlug, key.districtSlug);
    if (district) {
      const [schedules, summary] = await Promise.all([
        latestSchedules(c.env.DB, district),
        getLatestSummary(c.env.DB, district.id),
      ]);
      entries.push({ district, schedule: schedules[0] ?? null, summary });
    }
  }
  const lanes = laneOptions(entries);
  const wanted = c.req.query("lane") ?? "";
  const lane = lanes.includes(wanted) ? wanted : (lanes[0] ?? null);
  const steps = Math.max(1, maxSteps(entries));
  const step = positionToIndex(c.req.query("step"), steps) + 1;
  const query = entries.length < MAX_COMPARE ? queryParam(c, "q") : "";
  const hits = await search(c, query);
  const meta = {
    title: pageTitle("Compare salary schedules"),
    description: "Compare teacher salary schedules of up to four school districts side by side.",
    canonicalPath: "/compare",
    noindex: hasQuery(c),
    noAds: entries.length === 0,
    // site.js: gợi ý khi gõ và "Districts near you".
    script: true,
  };
  const tags = [TAG_COMPARE, ...entries.map((e) => districtTag(e.district.id))];
  const popular = entries.length === 0 ? await listLargestDistricts(c.env.DB, POPULAR_LIMIT) : [];
  const featured =
    entries.length === 0
      ? pairLinks(featuredPairs(await latestSummaries(c.env.DB)).slice(0, FEATURED_ON_COMPARE))
      : [];
  const body = comparePage({
    entries,
    lanes,
    lane,
    steps,
    step,
    query,
    hits,
    popular,
    featured,
    origin: site(c).origin,
  });
  return page(c, meta, body, { control: PAGE_CACHE, tags });
});

app.get("/calculator", async (c) => {
  const query = queryParam(c, "q");
  const key = parseDistrictKey(c.req.query("d") ?? "");
  let district: District | null = null;
  let schedules: Schedule[] = [];
  if (key) {
    district = await getDistrictBySlug(c.env.DB, key.stateSlug, key.districtSlug);
    if (district) {
      schedules = await latestSchedules(c.env.DB, district);
    }
  }
  const hits = district ? [] : await search(c, query);
  const selection = selectionOf(c, schedules);
  const title = district ? `Salary calculator: ${district.name}` : "Teacher salary calculator";
  const meta = {
    title: pageTitle(title),
    description: "Read a teacher’s salary from a district’s published schedule by lane and step.",
    canonicalPath: "/calculator",
    noindex: hasQuery(c),
    noAds: !district,
    script: true,
  };
  const tags = district ? [districtTag(district.id)] : [];
  const popular = district ? [] : await listLargestDistricts(c.env.DB, POPULAR_LIMIT);
  const body = calculatorPage({
    query,
    hits,
    district,
    schedules,
    selection,
    popular,
    origin: site(c).origin,
  });
  return page(c, meta, body, { control: PAGE_CACHE, tags });
});

// Khấu trừ "No tax on overtime" (D-144): tính ở server từ tham số GET, không đọc D1.
app.get(OVERTIME_PATH, (c) => {
  const raw: Record<string, string | undefined> = {};
  for (const name of OVERTIME_PARAMS) {
    raw[name] = c.req.query(name);
  }
  const meta = {
    title: pageTitle(OVERTIME_TITLE),
    description: OVERTIME_DESCRIPTION,
    canonicalPath: OVERTIME_PATH,
    noindex: hasQuery(c),
  };
  const body = overtimePage({ input: parseOvertimeQuery(raw), raw, origin: site(c).origin });
  return page(c, meta, body, { control: STATIC_PAGE_CACHE });
});

// ---------------------------------------------------------------- báo lỗi

async function reportDistrict(c: Context<AppEnv>, rawKey: string): Promise<District | null> {
  const key = parseDistrictKey(rawKey);
  if (!key) {
    return null;
  }
  return await getDistrictBySlug(c.env.DB, key.stateSlug, key.districtSlug);
}

function reportScheduleId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Form tắt cho tới khi chủ dự án tạo khóa Turnstile (DECISIONS.md D-104). */
app.get("/report", async (c) => {
  if (!reportsEnabled(c.env)) {
    return notFound(c);
  }
  const district = await reportDistrict(c, c.req.query("d") ?? "");
  if (!district) {
    return notFound(c);
  }
  const body = reportPage({
    district,
    scheduleId: reportScheduleId(c.req.query("s")),
    siteKey: c.env.TURNSTILE_SITE_KEY ?? "",
    message: "",
    error: null,
    sent: false,
  });
  const meta = { title: pageTitle("Report an error"), noindex: true, turnstile: true };
  return page(c, meta, body, { control: NO_STORE });
});

app.post("/report", async (c) => {
  if (!reportsEnabled(c.env)) {
    return notFound(c);
  }
  const form = await c.req.parseBody();
  const field = (name: string) => (typeof form[name] === "string" ? (form[name] as string) : "");
  const district = await reportDistrict(c, field("d"));
  if (!district) {
    return notFound(c);
  }
  const scheduleId = reportScheduleId(field("s"));
  const message = field("message").trim();
  const meta = { title: pageTitle("Report an error"), noindex: true, turnstile: true };
  const render = (error: ReportError | null, sent: boolean, status: 200 | 400) =>
    page(
      c,
      meta,
      reportPage({
        district,
        scheduleId,
        siteKey: c.env.TURNSTILE_SITE_KEY ?? "",
        message: sent ? "" : message,
        error,
        sent,
      }),
      { control: NO_STORE },
      status,
    );
  // Trường bẫy: người thật không thấy nên để trống. Bot điền vào thì báo "đã nhận" mà không lưu.
  if (field("website") !== "") {
    return render(null, true, 200);
  }
  if (message.length < REPORT_MIN_LENGTH || message.length > REPORT_MAX_LENGTH) {
    return render("length", false, 400);
  }
  if (scheduleId !== null) {
    const owner = await getPublishedScheduleDistrict(c.env.DB, scheduleId);
    if (owner !== district.id) {
      return render("schedule", false, 400);
    }
  }
  const token = field("cf-turnstile-response");
  const ip = c.req.header("CF-Connecting-IP") ?? null;
  const ok = await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY ?? "", token, ip);
  if (!ok) {
    return render("challenge", false, 400);
  }
  const path = districtPath(district.state.slug, district.slug);
  const report = { districtId: district.id, scheduleId, pagePath: path, message };
  await insertErrorReport(c.env.DB, report);
  return render(null, true, 200);
});

// ---------------------------------------------------------------- trang mẫu

app.get("/demo", (c) => {
  if (isProduction(c.env)) {
    return notFound(c);
  }
  const data: DistrictPageData = {
    district: DEMO_DISTRICT,
    year: DEMO_SCHEDULE.schoolYear,
    latestYear: DEMO_SCHEDULE.schoolYear,
    schedules: [DEMO_SCHEDULE],
    history: DEMO_HISTORY,
    summary: DEMO_SUMMARY,
    neighbors: DEMO_NEIGHBORS,
    selection: selectionOf(c, [DEMO_SCHEDULE]),
    reportsEnabled: false,
    asReported: new Map(),
    path: "/demo",
    demo: true,
  };
  const meta = {
    title: pageTitle(districtTitle(DEMO_DISTRICT, data.year)),
    description: districtDescription(data),
    noindex: true,
    script: true,
  };
  return page(c, meta, districtPage(site(c), data), { control: NO_STORE });
});

// ---------------------------------------------------------------- bang và học khu

function sortOf(value: string | undefined): DistrictSort {
  return DISTRICT_SORTS.find((s) => s === value) ?? "name";
}

function directionOf(value: string | undefined): SortDirection {
  return value === "desc" ? "desc" : "asc";
}

app.get("/schedules/:file", async (c) => {
  const match = /^([0-9]{1,9})\.(csv|xlsx)$/.exec(c.req.param("file"));
  if (!match) {
    return notFound(c);
  }
  const schedule = await getSchedule(c.env.DB, Number(match[1]));
  if (schedule?.status !== "published" || schedule.scheduleType !== "teacher") {
    return notFound(c);
  }
  const district = await getDistrictById(c.env.DB, schedule.districtId);
  if (!district) {
    return notFound(c);
  }
  c.header("Cache-Control", PAGE_CACHE);
  c.header("Cache-Tag", cacheTags(districtTag(district.id)));
  c.header("X-Robots-Tag", "noindex");
  // Trang học khu ghi trong tệp (D-109); theo origin của request nên đổi theo tên miền.
  const pageUrl = new URL(districtPath(district.state.slug, district.slug), c.req.url).href;
  if (match[2] === "xlsx") {
    c.header("Content-Disposition", `attachment; filename="${xlsxFileName(district, schedule)}"`);
    return c.body(scheduleXlsx(district, schedule, pageUrl), 200, { "Content-Type": XLSX_TYPE });
  }
  c.header("Content-Disposition", `attachment; filename="${csvFileName(district, schedule)}"`);
  return c.body(scheduleCsv(district, schedule, pageUrl), 200, {
    "Content-Type": "text/csv; charset=utf-8",
  });
});

// ---------------------------------------------------------------- bảng lương liên bang (D-065)

const TAG_FEDERAL = "federal";

app.get(FEDERAL_PATH, async (c) => {
  const year = await latestPayYear(c.env.DB, "gs_locality");
  if (year === null) {
    return notFound(c);
  }
  const [base, localities, vaYear] = await Promise.all([
    findPayTable(c.env.DB, "gs", "base", year),
    listPayTables(c.env.DB, "gs_locality", year),
    latestPayYear(c.env.DB, "va_nurse"),
  ]);
  const meta = {
    // Bing Webmaster (12/2026): trang có 7,5K lượt hiển thị, CTR 0,19% ở vị trí ~9 cho "gs pay scale
    // 2026" / "opm pay scale 2026". Đưa cụm từ khóa lên đầu, vừa khung 70 ký tự (D-200).
    title: pageTitle(`${year} GS Pay Scale & OPM Salary Tables: All Localities`),
    description: `${year} GS pay scale from OPM: the base table plus ${localities.length} locality pay tables by grade and step. Find your locality and your salary.`,
    canonicalPath: FEDERAL_PATH,
    noindex: hasQuery(c),
  };
  const body = federalIndexPage({ year, base, localities, vaYear, origin: site(c).origin });
  return page(c, meta, body, { control: PAGE_CACHE, tags: [TAG_FEDERAL] });
});

app.get(`${FEDERAL_PATH}/gs/:slug`, async (c) => {
  const year = await latestPayYear(c.env.DB, "gs_locality");
  const slug = c.req.param("slug");
  if (year === null) {
    return notFound(c);
  }
  const table = await findPayTable(c.env.DB, slug === "base" ? "gs" : "gs_locality", slug, year);
  if (!table) {
    return notFound(c);
  }
  const localities = await listPayTables(c.env.DB, "gs_locality", year);
  const name = table.family === "gs" ? "General Schedule base" : table.name;
  const meta = {
    title: pageTitle(`${year} GS pay scale: ${name}`),
    description: `${year} General Schedule annual pay by grade and step for the ${name} locality pay area, from the official OPM salary table.`,
    canonicalPath: gsPath(table.slug),
    noindex: hasQuery(c) || thinNoindexEnabled(c.env),
  };
  return page(c, meta, gsLocalityPage({ table, localities, origin: site(c).origin }), {
    control: PAGE_CACHE,
    tags: [TAG_FEDERAL],
  });
});

app.get(VA_NURSE_PATH, async (c) => {
  const year = await latestPayYear(c.env.DB, "va_nurse");
  if (year === null) {
    return notFound(c);
  }
  const stations = await listVaStations(c.env.DB, year);
  const meta = {
    title: pageTitle(`VA nurse pay ${year}: locality pay schedules by facility`),
    description: `Official ${year} VA registered nurse locality pay schedules for ${stations.length} VA facilities, by grade and step.`,
    canonicalPath: VA_NURSE_PATH,
    noindex: hasQuery(c),
  };
  return page(c, meta, vaIndexPage(year, stations, site(c).origin), {
    control: PAGE_CACHE,
    tags: [TAG_FEDERAL],
  });
});

app.get(`${VA_NURSE_PATH}/:station`, async (c) => {
  const year = await latestPayYear(c.env.DB, "va_nurse");
  if (year === null) {
    return notFound(c);
  }
  const station = c.req.param("station");
  const infos = await listPayTablesOfGroup(c.env.DB, "va_nurse", station, year);
  if (infos.length === 0) {
    return notFound(c);
  }
  const tables = (await Promise.all(infos.map((t) => getPayTable(c.env.DB, t.id)))).filter(
    (t): t is NonNullable<typeof t> => t !== null,
  );
  const name = infos[0]?.name ?? "VA facility";
  const meta = {
    title: pageTitle(`${name} nurse pay ${year}`),
    description: `${year} registered nurse locality pay schedules at ${name}, annual rates by grade and step from the VA.`,
    canonicalPath: vaStationPath(station),
    noindex: hasQuery(c) || thinNoindexEnabled(c.env),
  };
  return page(c, meta, vaStationPage(name, tables, station, site(c).origin), {
    control: PAGE_CACHE,
    tags: [TAG_FEDERAL],
  });
});

// ---------------------------------------------------------------- xếp hạng phụ cấp, dạy thay (PLAN 11)

const TAG_EXTRA_RANKINGS = "extra-rankings";

app.get(COACHING_RANKING_PATH, async (c) => {
  const rows = byDistrict(await listStipendLines(c.env.DB));
  if (rows.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle("High School Coaching Stipends by State and Sport"),
    description: coachingHubDescription(rows),
    canonicalPath: COACHING_RANKING_PATH,
    noindex: hasQuery(c),
  };
  return page(c, meta, coachingHubPage(site(c), rows), {
    control: PAGE_CACHE,
    tags: [TAG_EXTRA_RANKINGS],
  });
});

app.get(`${COACHING_RANKING_PATH}/:state`, async (c) => {
  const state = await getStateBySlug(c.env.DB, c.req.param("state"));
  if (!state) {
    return notFound(c);
  }
  const rows = byDistrict(await listStipendLines(c.env.DB, state.code));
  if (rows.length < MIN_DISTRICTS) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle(`${state.name} Coaching Stipends by District`),
    description: coachingStateDescription(state, rows),
    canonicalPath: `${COACHING_RANKING_PATH}/${state.slug}`,
    noindex: hasQuery(c),
  };
  return page(c, meta, coachingStatePage(site(c), state, rows), {
    control: PAGE_CACHE,
    tags: [TAG_EXTRA_RANKINGS, stateTag(state.code)],
  });
});

// Điều khoản hợp đồng theo bang (D-147).
app.get(CONTRACTS_PATH, async (c) => {
  const states = (await listContractStates(c.env.DB)).filter(
    (s) => s.districts >= MIN_CONTRACT_DISTRICTS,
  );
  if (states.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle("Teacher Contracts by State"),
    description:
      "Teacher work days, sick leave caps and personal days by school district, read from collective bargaining agreements.",
    canonicalPath: CONTRACTS_PATH,
    noindex: hasQuery(c),
  };
  return page(c, meta, contractsHubPage(site(c), states), { control: PAGE_CACHE });
});

app.get(`${CONTRACTS_PATH}/:state`, async (c) => {
  const state = await getStateBySlug(c.env.DB, c.req.param("state"));
  if (!state) {
    return notFound(c);
  }
  const rows = await listStateContracts(c.env.DB, state.code);
  if (rows.length < MIN_CONTRACT_DISTRICTS) {
    return notFound(c);
  }
  const sortParam = c.req.query("sort") ?? "name";
  const sort: ContractSort = CONTRACT_SORTS.includes(sortParam as ContractSort)
    ? (sortParam as ContractSort)
    : "name";
  const dir = c.req.query("dir") === "desc" ? "desc" : "asc";
  const stats = await stateContractStats(c.env.DB, state.code);
  const meta = {
    title: pageTitle(contractsStateTitle(state)),
    description: contractsStateDescription(state, stats),
    canonicalPath: contractsStatePath(state.slug),
    noindex: hasQuery(c),
  };
  return page(c, meta, contractsStatePage(site(c), { state, rows, stats, sort, dir }), {
    control: PAGE_CACHE,
    tags: [stateTag(state.code)],
  });
});

app.get(SUBSTITUTE_RANKING_PATH, async (c) => {
  const rows = await listSubstituteRates(c.env.DB);
  if (rows.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle("Substitute Teacher Pay by State and District"),
    description: substituteHubDescription(rows),
    canonicalPath: SUBSTITUTE_RANKING_PATH,
    noindex: hasQuery(c),
  };
  return page(c, meta, substituteHubPage(site(c), rows), {
    control: PAGE_CACHE,
    tags: [TAG_EXTRA_RANKINGS],
  });
});

app.get(`${SUBSTITUTE_RANKING_PATH}/:state`, async (c) => {
  const state = await getStateBySlug(c.env.DB, c.req.param("state"));
  if (!state) {
    return notFound(c);
  }
  const rows = await listSubstituteRates(c.env.DB, state.code);
  if (rows.length < MIN_DISTRICTS) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle(`${state.name} Substitute Teacher Pay by District`),
    description: substituteStateDescription(state, rows),
    canonicalPath: `${SUBSTITUTE_RANKING_PATH}/${state.slug}`,
    noindex: hasQuery(c),
  };
  return page(c, meta, substituteStatePage(site(c), state, rows), {
    control: PAGE_CACHE,
    tags: [TAG_EXTRA_RANKINGS, stateTag(state.code)],
  });
});

// ---------------------------------------------------------------- y tá bệnh viện (D-128)

const TAG_NURSES = "nurses";

app.get(NURSE_PATH, async (c) => {
  const employers = await listNurseEmployers(c.env.DB);
  const plans = await listStateNursePlans(c.env.DB);
  if (employers.length === 0 && plans.length === 0) {
    return notFound(c);
  }
  const stateSection = plans.length
    ? html`<h2>State government nurses</h2>
<p>Salary ranges for registered nurses employed by state governments
(<a href="${STATE_NURSE_PATH}">all states</a>).</p>
${stateNurseListing(plans)}`
    : null;
  const meta = {
    title: pageTitle("Nurse pay scales by hospital: union contract wage scales"),
    description: `Hourly nurse wage scales by step for ${employers.length} hospitals and employers, from union contracts.`,
    canonicalPath: NURSE_PATH,
    noindex: hasQuery(c),
  };
  return page(c, meta, nurseIndexPage(site(c), employers, stateSection), {
    control: PAGE_CACHE,
    tags: [TAG_NURSES],
  });
});

app.get(STATE_NURSE_PATH, async (c) => {
  const plans = await listStateNursePlans(c.env.DB);
  if (plans.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle("State government nurse pay: RN salary ranges by state"),
    description: `Salary ranges for registered nurses employed by ${plans.length} state governments, from each state's civil-service pay plan.`,
    canonicalPath: STATE_NURSE_PATH,
    noindex: hasQuery(c),
  };
  return page(c, meta, stateNurseIndexPage(site(c), plans), {
    control: PAGE_CACHE,
    tags: [TAG_NURSES],
  });
});

app.get(`${NURSE_PATH}/:state/state-government`, async (c) => {
  const p = await getStateNursePlan(c.env.DB, c.req.param("state"));
  if (!p) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle(stateNurseTitle(p)),
    description: stateNurseDescription(p),
    canonicalPath: stateNursePath(p.stateSlug),
    noindex: hasQuery(c),
  };
  return page(c, meta, stateNursePage(site(c), p), {
    control: PAGE_CACHE,
    tags: [TAG_NURSES],
  });
});

app.get(`${NURSE_PATH}/:state/:employer`, async (c) => {
  const e = await getNurseEmployer(c.env.DB, c.req.param("state"), c.req.param("employer"));
  if (!e) {
    return notFound(c);
  }
  const tables = await listNurseTables(c.env.DB, e.id);
  if (tables.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle(nurseTitle(e, tables)),
    description: nurseDescription(e, tables),
    canonicalPath: nurseEmployerPath(e.stateSlug, e.slug),
    noindex: hasQuery(c),
  };
  return page(c, meta, nurseEmployerPage(site(c), e, tables), {
    control: PAGE_CACHE,
    tags: [TAG_NURSES],
  });
});

// ---------------------------------------------------------------- so sánh hai học khu (D-118)

/** Số cặp nổi bật gợi ý trên /compare khi chưa chọn học khu. */
const FEATURED_ON_COMPARE = 48;

function pairLinks(pairs: [SummaryEntry, SummaryEntry][]): { href: string; label: string }[] {
  return pairs.map(([a, b]) => ({ href: pairPath(a, b), label: `${a.name} vs ${b.name}` }));
}

app.get("/compare/:pair", async (c) => {
  const parsed = parsePair(c.req.param("pair"));
  if (!parsed) {
    return notFound(c);
  }
  const all = await latestSummaries(c.env.DB);
  const a = findEntry(all, parsed[0]);
  const b = findEntry(all, parsed[1]);
  if (!a || !b) {
    return notFound(c);
  }
  if (!isCanonicalOrder(a, b)) {
    c.header("Cache-Control", PAGE_CACHE);
    return c.redirect(`${pairPath(b, a)}${new URL(c.req.url).search}`, 301);
  }
  const entries: CompareEntry[] = [];
  for (const e of [a, b]) {
    const district = await getDistrictBySlug(c.env.DB, e.stateSlug, e.slug);
    if (!district) {
      return notFound(c);
    }
    const [schedules, summary] = await Promise.all([
      latestSchedules(c.env.DB, district),
      getLatestSummary(c.env.DB, district.id),
    ]);
    entries.push({ district, schedule: schedules[0] ?? null, summary });
  }
  const lanes = laneOptions(entries);
  const wanted = c.req.query("lane") ?? "";
  const lane = lanes.includes(wanted) ? wanted : (lanes[0] ?? null);
  const steps = Math.max(1, maxSteps(entries));
  const step = positionToIndex(c.req.query("step"), steps) + 1;
  const pairSchedules: [Schedule | null, Schedule | null] = [
    entries[0]?.schedule ?? null,
    entries[1]?.schedule ?? null,
  ];
  const featured = isFeatured(featuredPairs(all), a, b);
  const heading = `${a.name} vs ${b.name} teacher salary`;
  const summaryText = pairSummary(a, b, pairSchedules);
  const path = pairPath(a, b);
  const labelWithAcronym = (e: SummaryEntry) => {
    const alias = districtAliases({
      name: e.name,
      slug: e.slug,
      state: { code: e.stateCode },
    }).acronym;
    return alias ? `${e.name} (${alias})` : e.name;
  };
  const pairTitle = `${labelWithAcronym(a)} vs ${labelWithAcronym(b)} Teacher Salary`;
  const meta = {
    title: pageTitle(
      pairTitle.length <= 68 ? pairTitle : `${a.name} vs ${b.name}: teacher salary compared`,
    ),
    description:
      summaryText ||
      `Teacher salary schedules of ${labelWithAcronym(a)} and ${labelWithAcronym(b)} side by side: starting pay, master’s step 10 and the top of the scale.`,
    canonicalPath: path,
    noindex: !featured || hasQuery(c),
    script: true,
  };
  const body = comparePage({
    entries,
    lanes,
    lane,
    steps,
    step,
    query: "",
    hits: [],
    heading,
    lede: html`${summaryText} <a href="${districtPath(a.stateSlug, a.slug)}">${a.name}</a> (${a.stateName}) and <a href="${districtPath(b.stateSlug, b.slug)}">${b.name}</a> (${b.stateName}), from each district’s latest published schedule.`,
    before: headToHead(a, b, all, pairSchedules),
    after: pairFaqSection(site(c).origin, a, b, pairSchedules),
  });
  const tags = [TAG_COMPARE, districtTag(a.id), districtTag(b.id)];
  return page(c, meta, body, { control: PAGE_CACHE, tags });
});

// ---------------------------------------------------------------- bài hướng dẫn (D-173, D-190)

async function loadGuideExtra(db: D1Database): Promise<GuideExtraData> {
  const [gsYear, vaYear, nurses, statePlans, subRows, stipendLines, contractStates] =
    await Promise.all([
      latestPayYear(db, "gs_locality").catch(() => null),
      latestPayYear(db, "va_nurse").catch(() => null),
      listNurseEmployers(db).catch(() => []),
      listStateNursePlans(db).catch(() => []),
      listSubstituteRates(db).catch(() => []),
      listStipendLines(db).catch(() => []),
      listContractStates(db).catch(() => []),
    ]);
  let gsBaseLowCents: number | null = null;
  let gsBaseHighCents: number | null = null;
  let gsLocalityCount = 0;
  if (gsYear !== null) {
    const [base, localities] = await Promise.all([
      findPayTable(db, "gs", "base", gsYear).catch(() => null),
      listPayTables(db, "gs_locality", gsYear).catch(() => []),
    ]);
    gsLocalityCount = localities.length;
    if (base) {
      const vals = base.cells.flat().flatMap((cell) => (cell ? [cell.cents] : []));
      if (vals.length > 0) {
        gsBaseLowCents = Math.min(...vals);
        gsBaseHighCents = Math.max(...vals);
      }
    }
  }
  let vaStations = 0;
  let vaMinCents: number | null = null;
  let vaMaxCents: number | null = null;
  if (vaYear !== null) {
    const stations = await listVaStations(db, vaYear).catch(() => []);
    vaStations = stations.length;
    const mins = stations.map((s) => s.minCents).filter((v): v is number => v !== null && v > 0);
    const maxes = stations.map((s) => s.maxCents).filter((v): v is number => v !== null && v > 0);
    if (mins.length > 0) {
      vaMinCents = Math.min(...mins);
    }
    if (maxes.length > 0) {
      vaMaxCents = Math.max(...maxes);
    }
  }
  const stipends = byDistrict(stipendLines);
  const football = stipends
    .map((r) => r.amounts.football)
    .filter((v): v is number => v !== undefined && v > 0);
  const basketball = stipends
    .map((r) => r.amounts.basketball)
    .filter((v): v is number => v !== undefined && v > 0);
  const nurseMins = nurses.map((n) => n.minCents).filter((v): v is number => v !== null && v > 0);
  const nurseMaxes = nurses.map((n) => n.maxCents).filter((v): v is number => v !== null && v > 0);
  return {
    gsYear,
    gsBaseLowCents,
    gsBaseHighCents,
    gsLocalityCount,
    vaYear,
    vaStations,
    vaMinCents,
    vaMaxCents,
    hospitalNurseCount: nurses.length,
    hospitalNurseMedianMinCents: median(nurseMins),
    hospitalNurseMedianMaxCents: median(nurseMaxes),
    stateNurseCount: statePlans.length,
    substituteDistricts: subRows.length,
    substituteMedianLowCents: median(subRows.map((r) => r.minCents)),
    substituteMedianHighCents: median(subRows.map((r) => r.maxCents)),
    coachingDistricts: stipends.length,
    coachingMedianFootballCents: median(football),
    coachingMedianBasketballCents: median(basketball),
    contractStates: contractStates.length,
    contractDistricts: contractStates.reduce((acc, s) => acc + s.districts, 0),
  };
}

function guideExtra(db: D1Database): Promise<GuideExtraData> {
  return sharedData("guide-extra", () => loadGuideExtra(db));
}

app.get(GUIDES_PATH, async (c) => {
  const [entries, changes] = await Promise.all([
    latestSummaries(c.env.DB),
    summaryChanges(c.env.DB),
  ]);
  const data = computeGuideData(entries, changes);
  const meta = {
    title: pageTitle("Teacher pay guides: salary schedules, raises and pay by state explained"),
    description:
      "Plain-language guides to public school teacher pay: how to read a salary schedule, starting pay, pay by state, raises and comparing job offers.",
    canonicalPath: GUIDES_PATH,
    noindex: hasQuery(c) || data.districts === 0,
  };
  return page(c, meta, guidesIndexPage(data, site(c).origin), {
    control: PAGE_CACHE,
    tags: [TAG_HOME],
  });
});

app.get(`${GUIDES_PATH}/:slug`, async (c) => {
  const guide = guideBySlug(c.req.param("slug"));
  if (!guide) {
    return notFound(c);
  }
  const [entries, changes, extra] = await Promise.all([
    latestSummaries(c.env.DB),
    summaryChanges(c.env.DB),
    guideNeedsExtraData(guide.slug) ? guideExtra(c.env.DB) : Promise.resolve(undefined),
  ]);
  const data = computeGuideData(entries, changes, 15, extra);
  const meta = {
    title: pageTitle(guide.title),
    description: guide.description,
    canonicalPath: guidePath(guide.slug),
    noindex: hasQuery(c) || data.districts === 0,
    ogType: "article" as const,
    publishedTime: guide.published,
    modifiedTime: guide.updated,
  };
  return page(c, meta, guidePage(guide, data, site(c).origin), {
    control: PAGE_CACHE,
    tags: [TAG_HOME],
  });
});

// ---------------------------------------------------------------- insights (D-136)

app.get(INSIGHTS_PATH, async (c) => {
  if (!insightsEnabled(c.env)) {
    return notFound(c);
  }
  const [entries, changes] = await Promise.all([
    latestSummaries(c.env.DB),
    summaryChanges(c.env.DB),
  ]);
  const data = computeInsights(entries, changes);
  const meta = {
    title: pageTitle("Teacher pay insights: medians, raises and trends by state"),
    description:
      "Median teacher starting pay, master’s step 10 and top of scale, raises from the previous school year, and medians by state, from published district salary schedules.",
    canonicalPath: INSIGHTS_PATH,
    noindex: hasQuery(c) || data.districts === 0,
    ogType: "article" as const,
  };
  return page(c, meta, insightsPage(data, site(c).origin), {
    control: PAGE_CACHE,
    tags: [TAG_HOME],
  });
});

// ---------------------------------------------------------------- tin tuyển dụng (D-135)

async function jobsRoute(c: Context<AppEnv>, occupation: JobOccupation | null) {
  if (!jobsEnabled(c.env)) {
    return notFound(c);
  }
  const states = await countJobPostingsByState(c.env.DB, occupation ?? undefined);
  const wanted = (c.req.query("state") ?? "").toUpperCase();
  const state = states.find((s) => s.code === wanted) ?? null;
  if (wanted && !state) {
    return c.redirect(jobsPath(occupation), 302);
  }
  const filter = { occupation: occupation ?? undefined, state: state?.code };
  const total = await countJobPostings(c.env.DB, filter);
  const pages = Math.max(1, Math.ceil(total / JOBS_PAGE_SIZE));
  const pageNumber = positionToIndex(c.req.query("p"), pages) + 1;
  const postings = await listJobPostings(c.env.DB, {
    ...filter,
    limit: JOBS_PAGE_SIZE,
    offset: (pageNumber - 1) * JOBS_PAGE_SIZE,
  });
  const info = occupation ? OCCUPATION_INFO[occupation] : null;
  const meta = {
    title: pageTitle(
      `${info ? info.plural : "Teacher, coach and nurse jobs"}${state ? ` in ${state.name}` : ""}`,
    ),
    description:
      "Open teacher, coach and nurse positions from school district job boards and USAJOBS, with advertised pay.",
    canonicalPath: jobsPath(occupation),
    // D-135: chưa cho lập chỉ mục lúc đầu (tin lấy lại từ USAJOBS, chưa có nội dung riêng).
    noindex: true,
  };
  const body = jobsPage({ occupation, state, states, postings, total, page: pageNumber });
  return page(c, meta, body, { control: JOBS_CACHE, tags: [TAG_JOBS] });
}

app.get("/jobs", (c) => jobsRoute(c, null));

app.get("/jobs/:occupation", (c) => {
  const occupation = occupationBySlug(c.req.param("occupation"));
  return occupation ? jobsRoute(c, occupation) : notFound(c);
});

// ---------------------------------------------------------------- xếp hạng (D-116)

app.get("/rankings", async (c) => {
  const entries = await latestSummaries(c.env.DB);
  const meta = {
    title: pageTitle("Teacher salary rankings by school district"),
    description:
      "School districts ranked by teacher starting pay, master’s step 10 and the top of the salary scale, nationally and by state.",
    canonicalPath: "/rankings",
  };
  return page(c, meta, rankingsOverviewPage(entries, site(c).origin), {
    control: PAGE_CACHE,
    tags: [TAG_HOME],
  });
});

app.get("/rankings/:milestone", async (c) => {
  const milestone = milestoneBySlug(c.req.param("milestone"));
  if (!milestone) {
    return notFound(c);
  }
  const entries = await latestSummaries(c.env.DB);
  const rm = rankingMeta(entries, milestone, null);
  const meta = {
    title: pageTitle(rm.title),
    description: rm.description,
    canonicalPath: rankingPath(milestone),
    noindex: !rankingHasRows(entries, milestone),
  };
  const body = rankingPage(entries, milestone, null, site(c).origin);
  return page(c, meta, body, { control: PAGE_CACHE, tags: [TAG_HOME] });
});

app.get("/rankings/:milestone/:state", async (c) => {
  const milestone = milestoneBySlug(c.req.param("milestone"));
  if (!milestone) {
    return notFound(c);
  }
  const entries = await latestSummaries(c.env.DB);
  const stateSlug = c.req.param("state");
  const inState = entries.filter((e) => e.stateSlug === stateSlug);
  const first = inState[0];
  if (!first) {
    return notFound(c);
  }
  const state = { slug: stateSlug, name: first.stateName };
  const rm = rankingMeta(entries, milestone, state);
  const meta = {
    title: pageTitle(rm.title),
    description: rm.description,
    canonicalPath: rankingPath(milestone, stateSlug),
    noindex: inState.length < MIN_INDEXED_STATE || !rankingHasRows(entries, milestone, stateSlug),
  };
  const body = rankingPage(entries, milestone, state, site(c).origin);
  return page(c, meta, body, {
    control: PAGE_CACHE,
    tags: [TAG_HOME, stateTag(first.stateCode)],
  });
});

app.get("/:state", async (c) => {
  const state = await getStateBySlug(c.env.DB, c.req.param("state"));
  if (!state) {
    return notFound(c);
  }
  const sort = sortOf(c.req.query("sort"));
  const dir = directionOf(c.req.query("dir"));
  const totals = await countDistrictsOfState(c.env.DB, state.code);
  const pages = Math.max(1, Math.ceil(totals.withSchedule / STATE_PAGE_SIZE));
  const pageNumber = positionToIndex(c.req.query("p"), pages) + 1;
  const items = await listDistrictsOfState(c.env.DB, state.code, {
    sort,
    dir,
    limit: STATE_PAGE_SIZE,
    offset: (pageNumber - 1) * STATE_PAGE_SIZE,
    onlyWithSchedule: true,
  });
  const top = (sortBy: "start" | "max") =>
    listDistrictsOfState(c.env.DB, state.code, {
      sort: sortBy,
      dir: "desc",
      limit: TOP_LIMIT,
      offset: 0,
      onlyWithSchedule: true,
    });
  const [pay, recent, topStart, topMax, entries, changes] = await Promise.all([
    getPayOverview(c.env.DB, state.code),
    listRecentlyUpdated(c.env.DB, { limit: STATE_RECENT, stateCode: state.code }),
    top("start"),
    top("max"),
    latestSummaries(c.env.DB),
    summaryChanges(c.env.DB).catch(() => []),
  ]);
  const meta = {
    title: pageTitle(`${state.name} teacher salary schedules by district`),
    description: stateMetaDescription(state, pay, totals),
    canonicalPath: `/${state.slug}`,
    noindex: hasQuery(c) || totals.withSchedule === 0,
    script: true,
  };
  const analysis = stateAnalysis(
    state,
    computeGuideData(
      entries.filter((e) => e.stateCode === state.code),
      changes.filter((ch) => ch.stateCode === state.code),
    ),
    computeGuideData(entries, changes),
  );
  const body = statePage({
    state,
    pay,
    recent,
    items,
    totals,
    sort,
    dir,
    page: pageNumber,
    topStart,
    topMax,
    analysis,
    origin: site(c).origin,
  });
  return page(c, meta, body, { control: PAGE_CACHE, tags: [stateTag(state.code)] });
});

/**
 * Trung vị của bang cho câu so sánh trên trang học khu. Truy vấn đọc mọi học khu của bang, nên giữ
 * qua `sharedData` (bộ nhớ isolate và Cache API, D-187): trang học khu nào chưa có trong cache edge
 * cũng không phải đọc lại cả bang.
 */
function statePayOverview(db: D1Database, stateCode: string): Promise<PayOverview> {
  return sharedData(`state-pay-${stateCode}`, () => getPayOverview(db, stateCode));
}

/** Học khu có mốc của hai năm gần nhất (insights, bài hướng dẫn), giữ qua `sharedData` (D-187). */
function summaryChanges(db: D1Database): Promise<SummaryChange[]> {
  return sharedData("summary-changes", () => listSummaryChanges(db));
}

/** Hạng của học khu ở mốc khởi điểm và tối đa, trong bang và toàn quốc (ranks.ts). */
async function districtRanks(
  db: D1Database,
  districtId: number,
  stateCode: string,
): Promise<DistrictRanks | null> {
  const all = await latestSummaries(db);
  if (!all.some((e) => e.id === districtId)) {
    return null;
  }
  const inState = all.filter((e) => e.stateCode === stateCode);
  return {
    start: {
      state: rankOf(inState, districtId, "start"),
      nation: rankOf(all, districtId, "start"),
    },
    max: { state: rankOf(inState, districtId, "max"), nation: rankOf(all, districtId, "max") },
  };
}

/** Số cặp so sánh nổi bật liệt kê trên trang học khu. */
const PAIRS_ON_DISTRICT = 5;

/** Cặp so sánh nổi bật có học khu này (D-118). */
async function districtPairs(
  db: D1Database,
  districtId: number,
): Promise<{ href: string; label: string }[]> {
  const all = await latestSummaries(db);
  const own = featuredPairs(all).filter(([a, b]) => a.id === districtId || b.id === districtId);
  return own.slice(0, PAIRS_ON_DISTRICT).map(([a, b]) => {
    const other = a.id === districtId ? b : a;
    return { href: pairPath(a, b), label: `vs ${other.name}` };
  });
}

async function districtRoute(c: Context<AppEnv>, yearParam: string | null) {
  const district = await getDistrictBySlug(
    c.env.DB,
    c.req.param("state") ?? "",
    c.req.param("district") ?? "",
  );
  if (!district) {
    return notFound(c);
  }
  const base = districtPath(district.state.slug, district.slug);
  const tags = [districtTag(district.id), stateTag(district.state.code)];
  const published = await listPublishedSchedules(c.env.DB, district.id);
  const latestYear = published[0]?.schoolYear;
  if (!latestYear) {
    if (yearParam !== null) {
      return notFound(c);
    }
    const meta = {
      title: pageTitle(`${district.name}: schedule not found`),
      canonicalPath: base,
      noindex: true,
    };
    const requests = await countDistrictRequests(c.env.DB, district.id);
    return page(c, meta, missingSchedulePage(district, requests), { control: PAGE_CACHE, tags });
  }
  if (yearParam === latestYear) {
    c.header("Cache-Control", PAGE_CACHE);
    return c.redirect(base, 301);
  }
  const year = yearParam ?? latestYear;
  const [schedules, history, summary, neighbors, statePay, sameName] = await Promise.all([
    schedulesOfYear(c.env.DB, district.id, year),
    listYearHistory(c.env.DB, district.id),
    getLatestSummary(c.env.DB, district.id),
    listNeighbors(c.env.DB, district.id, NEIGHBOR_LIMIT),
    statePayOverview(c.env.DB, district.state.code),
    countSameNameInState(c.env.DB, district.id),
  ]);
  if (schedules.length === 0) {
    return notFound(c);
  }
  const path = yearParam === null ? base : `${base}/${year}`;
  const ids = schedules.map((s) => s.id);
  const [asReported, ranks] = await Promise.all([
    listAsReportedChecks(c.env.DB, ids),
    summary && summary.schoolYear === year
      ? districtRanks(c.env.DB, district.id, district.state.code)
      : null,
  ]);
  const data: DistrictPageData = {
    district,
    year,
    latestYear,
    schedules,
    history,
    summary,
    neighbors,
    selection: selectionOf(c, schedules),
    reportsEnabled: reportsEnabled(c.env),
    asReported,
    path,
    demo: false,
    statePay,
    ranks,
    pairs: await districtPairs(c.env.DB, district.id),
    morePay: [
      ...((await listExtraDutySchedules(c.env.DB, district.id, "extra_duty")).length
        ? [
            {
              href: coachingPath(district.state.slug, district.slug),
              label: `Coaching and extra-duty stipends at ${district.name}`,
            },
          ]
        : []),
      ...((await listExtraDutySchedules(c.env.DB, district.id, "substitute")).length
        ? [
            {
              href: substitutePath(district.state.slug, district.slug),
              label: `Substitute teacher pay at ${district.name}`,
            },
          ]
        : []),
      ...((await getContractTerms(c.env.DB, district.id))
        ? [
            {
              href: contractPath(district.state.slug, district.slug),
              label: `Teacher contract at ${district.name}: work days, sick leave, personal days`,
            },
          ]
        : []),
    ],
    sameNameInState: sameName > 1,
  };
  const meta = {
    title: pageTitle(districtDocumentTitle(district, year, sameName > 1)),
    description: districtDescription(data),
    canonicalPath: path,
    // PLAN Công đoạn 7, D-178, D-189: chỉ index trang có lân cận; khi bật THIN_NOINDEX thì bỏ trang
    // mỏng và trang năm cũ (giữ URL 200 để người xem tra cứu).
    noindex:
      hasQuery(c) ||
      neighbors.length === 0 ||
      (thinNoindexEnabled(c.env) && (yearParam !== null || thinDistrictPage(schedules))),
    script: true,
  };
  return page(c, meta, districtPage(site(c), data), { control: PAGE_CACHE, tags });
}

app.get("/:state/:district", (c) => districtRoute(c, null));

/**
 * "Request this district" (D-121): đếm một yêu cầu cho học khu chưa có bảng published. Không lưu gì
 * về người gửi; giới hạn 5 lần/phút mỗi IP (guard.ts) và tối đa 20 lần/ngày mỗi học khu.
 */
app.post("/:state/:district/request", async (c) => {
  const district = await getDistrictBySlug(
    c.env.DB,
    c.req.param("state") ?? "",
    c.req.param("district") ?? "",
  );
  if (!district) {
    return notFound(c);
  }
  const base = districtPath(district.state.slug, district.slug);
  c.header("Cache-Control", NO_STORE);
  const published = await listPublishedSchedules(c.env.DB, district.id);
  if (published.length > 0) {
    return c.redirect(base, 303);
  }
  await recordDistrictRequest(c.env.DB, district.id, new Date().toISOString().slice(0, 10));
  const meta = { title: pageTitle(`Request recorded: ${district.name}`), noindex: true };
  return page(c, meta, requestThanksPage(district), { control: NO_STORE });
});

/** Điều khoản hợp đồng giáo viên (D-145); khai báo trước route `:year`. */
app.get(`/:state/:district/${CONTRACT_SLUG}`, async (c) => {
  const district = await getDistrictBySlug(
    c.env.DB,
    c.req.param("state") ?? "",
    c.req.param("district") ?? "",
  );
  if (!district) {
    return notFound(c);
  }
  const terms = await getContractTerms(c.env.DB, district.id);
  if (!terms) {
    return notFound(c);
  }
  const stats = await stateContractStats(c.env.DB, district.state.code);
  const meta = {
    title: pageTitle(contractTitle(district)),
    description: contractDescription(district, terms),
    canonicalPath: contractPath(district.state.slug, district.slug),
    noindex:
      hasQuery(c) ||
      comparableCount(terms) < MIN_COMPARABLE ||
      (thinNoindexEnabled(c.env) && stats.districts < MIN_CONTRACT_DISTRICTS),
  };
  const tags = [districtTag(district.id), stateTag(district.state.code)];
  return page(c, meta, contractPage(site(c), district, terms, stats), {
    control: PAGE_CACHE,
    tags,
  });
});

/** Phụ cấp HLV và việc ngoài giờ (PLAN Công đoạn 11); khai báo trước route `:year`. */
app.get(`/:state/:district/${COACHING_SLUG}`, async (c) => {
  const district = await getDistrictBySlug(
    c.env.DB,
    c.req.param("state") ?? "",
    c.req.param("district") ?? "",
  );
  if (!district) {
    return notFound(c);
  }
  const list = await listExtraDutySchedules(c.env.DB, district.id);
  const schedules = (await Promise.all(list.map((s) => getSchedule(c.env.DB, s.id)))).filter(
    (s): s is Schedule => s !== null,
  );
  if (schedules.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle(coachingTitle(district, schedules[0]?.schoolYear ?? "")),
    description: coachingDescription(district, schedules),
    canonicalPath: coachingPath(district.state.slug, district.slug),
    noindex: hasQuery(c) || thinNoindexEnabled(c.env),
  };
  const tags = [districtTag(district.id), stateTag(district.state.code)];
  return page(c, meta, coachingPage(site(c), district, schedules), { control: PAGE_CACHE, tags });
});

/** Lương dạy thay (PLAN Công đoạn 11, D-127); khai báo trước route `:year`. */
app.get(`/:state/:district/${SUBSTITUTE_SLUG}`, async (c) => {
  const district = await getDistrictBySlug(
    c.env.DB,
    c.req.param("state") ?? "",
    c.req.param("district") ?? "",
  );
  if (!district) {
    return notFound(c);
  }
  const list = await listExtraDutySchedules(c.env.DB, district.id, "substitute");
  const schedules = (await Promise.all(list.map((s) => getSchedule(c.env.DB, s.id)))).filter(
    (s): s is Schedule => s !== null,
  );
  if (schedules.length === 0) {
    return notFound(c);
  }
  const meta = {
    title: pageTitle(substituteTitle(district, schedules[0]?.schoolYear ?? "")),
    description: substituteDescription(district, schedules),
    canonicalPath: substitutePath(district.state.slug, district.slug),
    noindex: hasQuery(c) || thinNoindexEnabled(c.env),
  };
  const tags = [districtTag(district.id), stateTag(district.state.code)];
  return page(c, meta, substitutePage(site(c), district, schedules), {
    control: PAGE_CACHE,
    tags,
  });
});

app.get("/:state/:district/:year", (c) => {
  const year = c.req.param("year");
  return isSchoolYear(year) ? districtRoute(c, year) : notFound(c);
});

// ---------------------------------------------------------------- lỗi

app.notFound((c) => notFound(c));

app.onError((err, c) => {
  console.error(err);
  const meta = { title: pageTitle("Something went wrong"), noindex: true };
  return page(c, meta, errorPage(), { control: NO_STORE }, 500);
});

/**
 * Việc định kỳ (wrangler.jsonc `triggers.crons`): xóa báo lỗi quá hạn lưu (D-109) và lấy tin
 * tuyển dụng USAJOBS khi đã có key (D-135).
 */
async function scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
  ctx.waitUntil(
    deleteOldErrorReports(env.DB).then((n) => {
      console.log(`deleted ${n} error reports older than ${REPORT_RETENTION_DAYS} days`);
    }),
  );
  ctx.waitUntil(
    refreshUsajobs(env, new Date()).then((r) => {
      if (r) {
        console.log(`usajobs: saved ${r.saved}, deleted ${r.deleted}, complete ${r.complete}`);
      }
    }),
  );
}

export default { fetch: app.fetch, scheduled } satisfies ExportedHandler<Env>;
