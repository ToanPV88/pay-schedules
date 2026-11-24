/**
 * Lấy tin tuyển dụng từ USAJOBS Search API (D-135), chạy trong việc định kỳ của Worker.
 *
 * - Cần hai bí mật USAJOBS_API_KEY và USAJOBS_EMAIL (chủ dự án xin key và đặt bằng
 *   `wrangler secret put`); thiếu thì bỏ qua, không gọi gì.
 * - Chỉ giữ tóm tắt: tiêu đề, nơi tuyển, địa điểm, khoảng lương, ngày đăng, hạn nộp, link gốc.
 * - Chỉ tin ở 50 bang và D.C. (có mã bang trong bảng states).
 */
import {
  deleteClosedJobPostings,
  type JobOccupation,
  type JobPosting,
  type PayPeriod,
  upsertJobPostings,
} from "@pay-schedules/db";
import type { Env } from "./env";

export const USAJOBS_SEARCH = "https://data.usajobs.gov/api/search";
export const USAJOBS_PAGE_SIZE = 500;
/** Tối đa số trang mỗi nghề mỗi lần lấy (500 tin một trang). */
export const USAJOBS_MAX_PAGES = 4;

/** Mã ngạch (occupational series) của OPM cho từng nghề. */
export const USAJOBS_SERIES: Record<JobOccupation, string> = {
  // 1701 General Education and Training, 1710 Education and Vocational Training (giáo viên DoDEA…).
  teacher: "1701;1710",
  // 0030 Sports Specialist.
  coach: "0030",
  // 0610 Nurse.
  nurse: "0610",
};

export function jobsConfigured(env: Env): boolean {
  return Boolean(env.USAJOBS_API_KEY) && Boolean(env.USAJOBS_EMAIL);
}

interface UsajobsLocation {
  CountryCode?: string;
  CountrySubDivisionCode?: string;
}
interface UsajobsPay {
  MinimumRange?: string | number;
  MaximumRange?: string | number;
  RateIntervalCode?: string;
}
interface UsajobsDescriptor {
  PositionID?: string;
  PositionTitle?: string;
  PositionURI?: string;
  OrganizationName?: string;
  DepartmentName?: string;
  PositionLocationDisplay?: string;
  PositionLocation?: UsajobsLocation[];
  PositionRemuneration?: UsajobsPay[];
  PublicationStartDate?: string;
  ApplicationCloseDate?: string;
}
export interface UsajobsResponse {
  SearchResult?: {
    SearchResultItems?: { MatchedObjectId?: string; MatchedObjectDescriptor?: UsajobsDescriptor }[];
    UserArea?: { NumberOfPages?: string | number };
  };
}

function day(value: string | undefined): string | null {
  const d = value?.slice(0, 10) ?? "";
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

function cents(value: string | number | undefined): number | null {
  const n = typeof value === "number" ? value : Number.parseFloat(value ?? "");
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

function payPeriod(code: string | undefined): PayPeriod {
  if (code === "PA") {
    return "year";
  }
  return code === "PH" ? "hour" : "other";
}

/** Chỉ nhận link https về usajobs.gov; bỏ cổng :443 mà API hay ghi kèm. */
export function usajobsUrl(value: string | undefined): string | null {
  try {
    const u = new URL(value ?? "");
    if (
      u.protocol !== "https:" ||
      !(u.hostname === "usajobs.gov" || u.hostname.endsWith(".usajobs.gov"))
    ) {
      return null;
    }
    u.port = "";
    return u.href;
  } catch {
    return null;
  }
}

/**
 * Đổi một trang kết quả USAJOBS thành tin để lưu. `stateCode` nhận tên bang (vd. "Virginia") hoặc
 * mã hai chữ và trả mã bang, hoặc null khi không phải bang của site.
 */
export function parseUsajobs(
  body: UsajobsResponse,
  occupation: JobOccupation,
  stateCode: (subdivision: string) => string | null,
): JobPosting[] {
  const out: JobPosting[] = [];
  for (const item of body.SearchResult?.SearchResultItems ?? []) {
    const d = item.MatchedObjectDescriptor;
    const id = item.MatchedObjectId ?? d?.PositionID;
    const title = d?.PositionTitle?.trim();
    const url = usajobsUrl(d?.PositionURI);
    const posted = day(d?.PublicationStartDate);
    if (!d || !id || !title || !url || !posted) {
      continue;
    }
    const us = (d.PositionLocation ?? []).filter((l) => l.CountryCode === "United States");
    const state = us
      .map((l) => (l.CountrySubDivisionCode ? stateCode(l.CountrySubDivisionCode) : null))
      .find((s) => s !== null);
    if (!state) {
      continue;
    }
    const pay = d.PositionRemuneration?.[0];
    const unpaid = pay?.RateIntervalCode === "WC";
    out.push({
      source: "usajobs",
      sourceId: String(id),
      occupation,
      title,
      employer: (d.OrganizationName || d.DepartmentName || "Federal agency").trim(),
      state,
      location: (d.PositionLocationDisplay || "").trim() || "United States",
      payMinCents: unpaid ? null : cents(pay?.MinimumRange),
      payMaxCents: unpaid ? null : cents(pay?.MaximumRange),
      payPeriod: pay && !unpaid ? payPeriod(pay.RateIntervalCode) : null,
      postedOn: posted,
      closesOn: day(d.ApplicationCloseDate),
      url,
    });
  }
  return out;
}

function pages(body: UsajobsResponse): number {
  const n = Number(body.SearchResult?.UserArea?.NumberOfPages ?? 1);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

async function stateLookup(db: D1Database): Promise<(s: string) => string | null> {
  const { results } = await db
    .prepare("SELECT code, name FROM states")
    .all<{ code: string; name: string }>();
  const byKey = new Map<string, string>();
  for (const r of results) {
    byKey.set(r.code.toUpperCase(), r.code);
    byKey.set(r.name.toLowerCase(), r.code);
  }
  return (s) => byKey.get(s.trim().toUpperCase()) ?? byKey.get(s.trim().toLowerCase()) ?? null;
}

export interface RefreshResult {
  saved: number;
  deleted: number;
  complete: boolean;
}

/**
 * Lấy tin của cả ba nghề rồi ghi vào D1. Chỉ xóa tin không còn thấy khi mọi lượt gọi đều thành công;
 * lỗi giữa chừng thì giữ tin cũ (vẫn xóa tin đã quá hạn nộp).
 */
export async function refreshUsajobs(
  env: Env,
  now: Date,
  fetcher: typeof fetch = fetch,
): Promise<RefreshResult | null> {
  if (!jobsConfigured(env)) {
    return null;
  }
  const startedAt = now.toISOString();
  const stateCode = await stateLookup(env.DB);
  const seen = new Map<string, JobPosting>();
  let complete = true;
  for (const occupation of Object.keys(USAJOBS_SERIES) as JobOccupation[]) {
    for (let page = 1; page <= USAJOBS_MAX_PAGES; page++) {
      const url = new URL(USAJOBS_SEARCH);
      url.searchParams.set("JobCategoryCode", USAJOBS_SERIES[occupation]);
      url.searchParams.set("ResultsPerPage", String(USAJOBS_PAGE_SIZE));
      url.searchParams.set("Page", String(page));
      let body: UsajobsResponse;
      try {
        const res = await fetcher(url.href, {
          headers: {
            Host: "data.usajobs.gov",
            "User-Agent": env.USAJOBS_EMAIL ?? "",
            "Authorization-Key": env.USAJOBS_API_KEY ?? "",
          },
        });
        if (!res.ok) {
          throw new Error(`USAJOBS ${res.status}`);
        }
        body = await res.json();
      } catch (err) {
        console.error(`usajobs ${occupation} page ${page}: ${String(err)}`);
        complete = false;
        break;
      }
      for (const p of parseUsajobs(body, occupation, stateCode)) {
        // Một tin có thể thuộc hai ngạch; giữ nghề gặp trước.
        if (!seen.has(p.sourceId)) {
          seen.set(p.sourceId, p);
        }
      }
      if (page >= pages(body)) {
        break;
      }
    }
  }
  const postings = [...seen.values()];
  await upsertJobPostings(env.DB, postings, startedAt);
  const deleted = await deleteClosedJobPostings(
    env.DB,
    startedAt.slice(0, 10),
    complete ? { source: "usajobs", staleBefore: startedAt } : undefined,
  );
  return { saved: postings.length, deleted, complete };
}
