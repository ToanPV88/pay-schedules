import { displayName } from "./names";

/**
 * Tin tuyển dụng (D-135, D-137). Mỗi lần lấy tin ghi đè theo (source, source_id); tin không còn trong lần
 * lấy đầy đủ gần nhất hoặc đã quá hạn nộp đơn thì bị xóa, nên bảng chỉ chứa tin đang mở.
 */

export const JOB_OCCUPATIONS = ["teacher", "coach", "nurse"] as const;
export type JobOccupation = (typeof JOB_OCCUPATIONS)[number];
export type JobSource = "usajobs" | "applitrack" | "edjoin";
export type PayPeriod = "year" | "hour" | "other";

export interface JobPosting {
  source: JobSource;
  sourceId: string;
  occupation: JobOccupation;
  title: string;
  employer: string;
  state: string | null;
  location: string;
  payMinCents: number | null;
  payMaxCents: number | null;
  payPeriod: PayPeriod | null;
  postedOn: string;
  closesOn: string | null;
  url: string;
  /** Học khu đăng tin (nguồn applitrack), để dẫn sang trang bảng lương khi học khu đã có bảng. */
  district?: { name: string; path: string; hasSchedule: boolean } | null;
}

/** D1 giới hạn số câu lệnh mỗi batch; chia nhỏ cho chắc. */
const BATCH = 50;

/** Ghi (thêm hoặc cập nhật) các tin, đánh dấu thời điểm lấy `fetchedAt`. */
export async function upsertJobPostings(
  db: D1Database,
  postings: JobPosting[],
  fetchedAt: string,
): Promise<void> {
  const stmt = db.prepare(
    `INSERT INTO job_postings (source, source_id, occupation, title, employer, state, location,
       pay_min_cents, pay_max_cents, pay_period, posted_on, closes_on, url, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (source, source_id) DO UPDATE SET
       occupation = excluded.occupation, title = excluded.title, employer = excluded.employer,
       state = excluded.state, location = excluded.location,
       pay_min_cents = excluded.pay_min_cents, pay_max_cents = excluded.pay_max_cents,
       pay_period = excluded.pay_period, posted_on = excluded.posted_on,
       closes_on = excluded.closes_on, url = excluded.url, fetched_at = excluded.fetched_at`,
  );
  for (let i = 0; i < postings.length; i += BATCH) {
    await db.batch(
      postings
        .slice(i, i + BATCH)
        .map((p) =>
          stmt.bind(
            p.source,
            p.sourceId,
            p.occupation,
            p.title,
            p.employer,
            p.state,
            p.location,
            p.payMinCents,
            p.payMaxCents,
            p.payPeriod,
            p.postedOn,
            p.closesOn,
            p.url,
            fetchedAt,
          ),
        ),
    );
  }
}

/**
 * Xóa tin đã đóng (hạn nộp trước `today`) và, khi `staleBefore` có giá trị, tin của `source` không
 * còn xuất hiện trong lần lấy đầy đủ bắt đầu lúc `staleBefore`. Trả về số tin đã xóa.
 */
export async function deleteClosedJobPostings(
  db: D1Database,
  today: string,
  stale?: { source: JobSource; staleBefore: string },
): Promise<number> {
  const closed = await db
    .prepare("DELETE FROM job_postings WHERE closes_on IS NOT NULL AND closes_on < ?")
    .bind(today)
    .run();
  let n = closed.meta.changes ?? 0;
  if (stale) {
    const gone = await db
      .prepare("DELETE FROM job_postings WHERE source = ? AND fetched_at < ?")
      .bind(stale.source, stale.staleBefore)
      .run();
    n += gone.meta.changes ?? 0;
  }
  return n;
}

export interface JobFilter {
  occupation?: JobOccupation;
  state?: string;
  limit: number;
  offset: number;
}

function where(filter: Omit<JobFilter, "limit" | "offset">): [string, string[]] {
  const parts: string[] = [];
  const args: string[] = [];
  if (filter.occupation) {
    parts.push("occupation = ?");
    args.push(filter.occupation);
  }
  if (filter.state) {
    parts.push("state = ?");
    args.push(filter.state);
  }
  return [parts.length ? `WHERE ${parts.join(" AND ")}` : "", args];
}

interface JobRow extends Omit<JobPosting, "district"> {
  districtName: string | null;
  districtSlug: string | null;
  stateSlug: string | null;
  hasSchedule: number | null;
}

/** Tin mới đăng trước, cùng ngày thì theo tiêu đề. */
export async function listJobPostings(db: D1Database, filter: JobFilter): Promise<JobPosting[]> {
  const [clause, args] = where(filter);
  const { results } = await db
    .prepare(
      `SELECT j.source, j.source_id AS sourceId, j.occupation, j.title, j.employer, j.state,
              j.location, j.pay_min_cents AS payMinCents, j.pay_max_cents AS payMaxCents,
              j.pay_period AS payPeriod, j.posted_on AS postedOn, j.closes_on AS closesOn, j.url,
              d.name AS districtName, d.slug AS districtSlug, st.slug AS stateSlug,
              EXISTS (SELECT 1 FROM schedules s WHERE s.district_id = d.id
                        AND s.status = 'published' AND s.schedule_type = 'teacher') AS hasSchedule
         FROM job_postings j
         LEFT JOIN districts d ON d.id = j.district_id
         LEFT JOIN states st ON st.code = d.state
         ${clause.replace("occupation", "j.occupation").replace("state =", "j.state =")}
        ORDER BY j.posted_on DESC, j.title, j.source_id
        LIMIT ? OFFSET ?`,
    )
    .bind(...args, filter.limit, filter.offset)
    .all<JobRow>();
  return results.map(({ districtName, districtSlug, stateSlug, hasSchedule, ...p }) => ({
    ...p,
    district:
      districtName && districtSlug && stateSlug
        ? {
            name: displayName(districtName),
            path: `/${stateSlug}/${districtSlug}`,
            hasSchedule: hasSchedule === 1,
          }
        : null,
  }));
}

export async function countJobPostings(
  db: D1Database,
  filter: Omit<JobFilter, "limit" | "offset">,
): Promise<number> {
  const [clause, args] = where(filter);
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM job_postings ${clause}`)
    .bind(...args)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export interface JobStateCount {
  code: string;
  name: string;
  jobs: number;
}

/** Số tin theo bang (cho bộ lọc), chỉ bang có tin. */
export async function countJobPostingsByState(
  db: D1Database,
  occupation?: JobOccupation,
): Promise<JobStateCount[]> {
  const [clause, args] = where({ occupation });
  const { results } = await db
    .prepare(
      `SELECT s.code, s.name, COUNT(*) AS jobs
         FROM job_postings j JOIN states s ON s.code = j.state
         ${clause.replace("occupation", "j.occupation")}
        GROUP BY s.code ORDER BY s.name`,
    )
    .bind(...args)
    .all<JobStateCount>();
  return results;
}
