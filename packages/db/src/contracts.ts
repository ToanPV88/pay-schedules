/**
 * Điều khoản hợp đồng giáo viên (bảng `contract_terms`, D-145): đọc cho trang
 * `/{state}/{district}/contract`, trang tổng hợp `/teacher-contracts` và sitemap. Chỉ đọc.
 */
import { displayName, displayNameOrNull } from "./names";

export type ContractField =
  | "term_start"
  | "term_end"
  | "work_days"
  | "sick_days_per_year"
  | "sick_days_max"
  | "personal_days";

export interface Evidence {
  quote: string;
  page: number;
}

export interface ContractTerms {
  districtId: number;
  sourceUrl: string;
  sha256: string;
  termStart: string | null;
  termEnd: string | null;
  workDays: number | null;
  sickDaysPerYear: number | null;
  sickDaysMax: number | null;
  sickUnlimited: boolean;
  personalDays: number | null;
  evidence: Partial<Record<ContractField, Evidence>>;
  readAt: string;
}

interface Row {
  district_id: number;
  source_url: string;
  sha256: string;
  term_start: string | null;
  term_end: string | null;
  work_days: number | null;
  sick_days_per_year: number | null;
  sick_days_max: number | null;
  sick_unlimited: number;
  personal_days: number | null;
  evidence: string;
  read_at: string;
}

function parseEvidence(raw: string): Partial<Record<ContractField, Evidence>> {
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object"
      ? (value as Partial<Record<ContractField, Evidence>>)
      : {};
  } catch {
    return {};
  }
}

export async function getContractTerms(
  db: D1Database,
  districtId: number,
): Promise<ContractTerms | null> {
  const r = await db
    .prepare("SELECT * FROM contract_terms WHERE district_id = ?")
    .bind(districtId)
    .first<Row>();
  if (!r) {
    return null;
  }
  return {
    districtId: r.district_id,
    sourceUrl: r.source_url,
    sha256: r.sha256,
    termStart: r.term_start,
    termEnd: r.term_end,
    workDays: r.work_days,
    sickDaysPerYear: r.sick_days_per_year,
    sickDaysMax: r.sick_days_max,
    sickUnlimited: r.sick_unlimited === 1,
    personalDays: r.personal_days,
    evidence: parseEvidence(r.evidence),
    readAt: r.read_at,
  };
}

/** Một trường so sánh: trung vị trong bang và số học khu có số liệu. */
export interface ContractMedian {
  value: number | null;
  districts: number;
}

export interface StateContractStats {
  districts: number;
  workDays: ContractMedian;
  personalDays: ContractMedian;
  /** Trung vị trần tích lũy, chỉ tính học khu có trần. */
  sickDaysMax: ContractMedian;
  /** Số học khu cho tích lũy không giới hạn. */
  sickUnlimited: number;
}

/** Trung vị số ngày; số chẵn phần tử thì trung bình hai số giữa, làm tròn tới nửa ngày. */
export function medianDays(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] ?? 0;
  if (sorted.length % 2 === 1) {
    return upper;
  }
  return Math.round((sorted[mid - 1] ?? upper) + upper) / 2;
}

function medianOf(values: (number | null)[]): ContractMedian {
  const nums = values.filter((v): v is number => v !== null);
  return { value: medianDays(nums), districts: nums.length };
}

/** Trung vị các điều khoản của học khu đang hoạt động trong một bang. */
export async function stateContractStats(
  db: D1Database,
  stateCode: string,
): Promise<StateContractStats> {
  const { results } = await db
    .prepare(
      `SELECT t.work_days, t.personal_days, t.sick_days_max, t.sick_unlimited
         FROM contract_terms t
         JOIN districts d ON d.id = t.district_id AND d.active = 1
        WHERE d.state = ?`,
    )
    .bind(stateCode)
    .all<Pick<Row, "work_days" | "personal_days" | "sick_days_max" | "sick_unlimited">>();
  return {
    districts: results.length,
    workDays: medianOf(results.map((r) => r.work_days)),
    personalDays: medianOf(results.map((r) => r.personal_days)),
    sickDaysMax: medianOf(results.map((r) => r.sick_days_max)),
    sickUnlimited: results.filter((r) => r.sick_unlimited === 1).length,
  };
}

/** Học khu có trang hợp đồng đủ dày (≥ 2 điều khoản so sánh được), cho sitemap. */
export async function listContractDistricts(
  db: D1Database,
): Promise<{ stateSlug: string; districtSlug: string; readAt: string }[]> {
  const { results } = await db
    .prepare(
      `SELECT st.slug AS stateSlug, d.slug AS districtSlug, t.read_at AS readAt
         FROM contract_terms t
         JOIN districts d ON d.id = t.district_id AND d.active = 1
         JOIN states st ON st.code = d.state
        WHERE (t.work_days IS NOT NULL) + (t.sick_days_max IS NOT NULL OR t.sick_unlimited = 1)
              + (t.personal_days IS NOT NULL) >= 2
        ORDER BY st.slug, d.slug`,
    )
    .all<{ stateSlug: string; districtSlug: string; readAt: string }>();
  return results;
}

/** Một học khu trong bảng tổng hợp hợp đồng của bang. */
export interface StateContractRow {
  name: string;
  slug: string;
  city: string | null;
  termEnd: string | null;
  workDays: number | null;
  sickDaysMax: number | null;
  sickUnlimited: boolean;
  personalDays: number | null;
}

/** Học khu đang hoạt động của một bang có điều khoản hợp đồng, theo tên. */
export async function listStateContracts(
  db: D1Database,
  stateCode: string,
): Promise<StateContractRow[]> {
  const { results } = await db
    .prepare(
      `SELECT d.name, d.slug, d.city, t.term_end, t.work_days, t.sick_days_max, t.sick_unlimited,
              t.personal_days
         FROM contract_terms t
         JOIN districts d ON d.id = t.district_id AND d.active = 1
        WHERE d.state = ?
        ORDER BY d.name`,
    )
    .bind(stateCode)
    .all<{
      name: string;
      slug: string;
      city: string | null;
      term_end: string | null;
      work_days: number | null;
      sick_days_max: number | null;
      sick_unlimited: number;
      personal_days: number | null;
    }>();
  return results.map((r) => ({
    name: displayName(r.name),
    slug: r.slug,
    city: displayNameOrNull(r.city),
    termEnd: r.term_end,
    workDays: r.work_days,
    sickDaysMax: r.sick_days_max,
    sickUnlimited: r.sick_unlimited === 1,
    personalDays: r.personal_days,
  }));
}

/** Bang có điều khoản hợp đồng và số học khu của mỗi bang. */
export async function listContractStates(
  db: D1Database,
): Promise<{ code: string; name: string; slug: string; districts: number }[]> {
  const { results } = await db
    .prepare(
      `SELECT st.code, st.name, st.slug, COUNT(*) AS districts
         FROM contract_terms t
         JOIN districts d ON d.id = t.district_id AND d.active = 1
         JOIN states st ON st.code = d.state
        GROUP BY st.code
        ORDER BY st.name`,
    )
    .all<{ code: string; name: string; slug: string; districts: number }>();
  return results;
}
