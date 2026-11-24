/**
 * Số liệu cho trang Insights (D-136): mốc lương của năm mới nhất và năm liền trước của mỗi học khu,
 * chỉ từ bảng lương giáo viên đã published.
 */
import { displayName } from "./names";

export interface SummaryChange {
  id: number;
  name: string;
  slug: string;
  stateCode: string;
  stateSlug: string;
  stateName: string;
  latestYear: string;
  previousYear: string;
  startCents: number | null;
  previousStartCents: number | null;
  maxCents: number | null;
  previousMaxCents: number | null;
}

const SQL_CHANGES = `
  WITH pub AS (
    SELECT ds.district_id, ds.school_year, ds.start_ba_cents, ds.max_salary_cents,
           ROW_NUMBER() OVER (PARTITION BY ds.district_id ORDER BY ds.school_year DESC) AS rn
      FROM district_summary ds JOIN schedules s ON s.id = ds.schedule_id
     WHERE s.status = 'published' AND s.schedule_type = 'teacher')
  SELECT d.id, d.name, d.slug, st.code AS state_code, st.slug AS state_slug, st.name AS state_name,
         a.school_year AS latest_year, b.school_year AS previous_year,
         a.start_ba_cents AS start_cents, b.start_ba_cents AS previous_start_cents,
         a.max_salary_cents AS max_cents, b.max_salary_cents AS previous_max_cents
    FROM pub a
    JOIN pub b ON b.district_id = a.district_id AND b.rn = 2
    JOIN districts d ON d.id = a.district_id
    JOIN states st ON st.code = d.state
   WHERE a.rn = 1`;

interface ChangeRow {
  id: number;
  name: string;
  slug: string;
  state_code: string;
  state_slug: string;
  state_name: string;
  latest_year: string;
  previous_year: string;
  start_cents: number | null;
  previous_start_cents: number | null;
  max_cents: number | null;
  previous_max_cents: number | null;
}

/** Học khu có ít nhất hai năm học: mốc của năm mới nhất và năm ngay trước đó trong dữ liệu. */
export async function listSummaryChanges(db: D1Database): Promise<SummaryChange[]> {
  const { results } = await db.prepare(SQL_CHANGES).all<ChangeRow>();
  return results.map((r) => ({
    id: r.id,
    name: displayName(r.name),
    slug: r.slug,
    stateCode: r.state_code,
    stateSlug: r.state_slug,
    stateName: r.state_name,
    latestYear: r.latest_year,
    previousYear: r.previous_year,
    startCents: r.start_cents,
    previousStartCents: r.previous_start_cents,
    maxCents: r.max_cents,
    previousMaxCents: r.previous_max_cents,
  }));
}
