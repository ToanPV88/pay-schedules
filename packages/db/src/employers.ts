/**
 * Truy vấn chỉ đọc cho Employer Hub và trang theo ngành (D-166). Dữ liệu chỉ hiện ra khi đủ BA cổng:
 *   1. `schedule_occupations.status = 'published'` cho đúng ngành đó (publish theo từng ngành);
 *   2. bảng lương cha ở trạng thái `validated`;
 *   3. chức danh của dòng lương được xác nhận (`confirmed`) thuộc ngành đó.
 * Chức danh chỉ mới được đề xuất, hay bảng chưa qua Validate, không bao giờ lên trang (AGENTS.md §2.4).
 */

import { OCCUPATIONS } from "./occupations";
import type { RatePayBasis, StipendPeriod } from "./pay-basis";

export interface Employer {
  id: number;
  uid: string;
  kind: string;
  name: string;
  slug: string;
  stateCode: string | null;
  stateSlug: string | null;
  stateName: string | null;
  city: string | null;
  county: string | null;
  website: string | null;
  /** Học khu liên kết (employer loại school_district); trang giáo viên của nó giữ nguyên URL cũ. */
  districtId: number | null;
  active: boolean;
}

interface EmployerRow {
  id: number;
  uid: string;
  kind: string;
  name: string;
  slug: string;
  state_code: string | null;
  state_slug: string | null;
  state_name: string | null;
  city: string | null;
  county: string | null;
  website: string | null;
  district_id: number | null;
  active: number;
}

const SQL_EMPLOYER = `
  SELECT e.id, e.uid, e.kind, e.name, e.slug, e.city, e.county, e.website, e.district_id, e.active,
         s.code AS state_code, s.slug AS state_slug, s.name AS state_name
    FROM employers e LEFT JOIN states s ON s.code = e.state`;

function toEmployer(r: EmployerRow): Employer {
  return {
    id: r.id,
    uid: r.uid,
    kind: r.kind,
    name: r.name,
    slug: r.slug,
    stateCode: r.state_code,
    stateSlug: r.state_slug,
    stateName: r.state_name,
    city: r.city,
    county: r.county,
    website: r.website,
    districtId: r.district_id,
    active: r.active === 1,
  };
}

export async function getEmployer(
  db: D1Database,
  stateSlug: string,
  slug: string,
): Promise<Employer | null> {
  const row = await db
    .prepare(`${SQL_EMPLOYER} WHERE s.slug = ? AND e.slug = ? AND e.active = 1`)
    .bind(stateSlug, slug)
    .first<EmployerRow>();
  return row ? toEmployer(row) : null;
}

export async function getEmployerByUid(db: D1Database, uid: string): Promise<Employer | null> {
  const row = await db.prepare(`${SQL_EMPLOYER} WHERE e.uid = ?`).bind(uid).first<EmployerRow>();
  return row ? toEmployer(row) : null;
}

// ---------------------------------------------------------------- dữ liệu đã đủ cổng publish

/** Dòng (schedule, occupation) đã qua đủ ba cổng; dùng làm CTE cho mọi truy vấn bên dưới. */
const PUBLISHED_PAIRS = `
  SELECT DISTINCT rs.id AS schedule_id, rs.employer_id, so.occupation_id
    FROM schedule_occupations so
    JOIN rate_schedules rs ON rs.id = so.schedule_id AND rs.status = 'validated'
    JOIN pay_rates r ON r.schedule_id = rs.id
    JOIN classification_occupations co
      ON co.classification_id = r.classification_id
     AND co.occupation_id = so.occupation_id AND co.review_state = 'confirmed'
   WHERE so.status = 'published'`;

export interface OccupationAvailability {
  slug: string;
  employers: number;
}

/** Ngành có dữ liệu đủ cổng publish và số employer đang hoạt động; ngành không có dữ liệu vắng mặt. */
export async function listOccupationsWithData(db: D1Database): Promise<OccupationAvailability[]> {
  const { results } = await db
    .prepare(
      `WITH p AS (${PUBLISHED_PAIRS})
       SELECT o.slug AS slug, count(DISTINCT p.employer_id) AS employers
         FROM p JOIN occupations o ON o.id = p.occupation_id
         JOIN employers e ON e.id = p.employer_id AND e.active = 1
        GROUP BY o.slug`,
    )
    .all<{ slug: string; employers: number }>();
  const known = new Set(OCCUPATIONS.map((o) => o.slug));
  return results
    .filter((r) => known.has(r.slug))
    .map((r) => ({ slug: r.slug, employers: r.employers }));
}

export interface OccupationStateCount {
  stateSlug: string;
  stateName: string;
  stateCode: string;
  employers: number;
}

export async function listOccupationStates(
  db: D1Database,
  occupationSlug: string,
): Promise<OccupationStateCount[]> {
  const { results } = await db
    .prepare(
      `WITH p AS (${PUBLISHED_PAIRS})
       SELECT s.slug AS state_slug, s.name AS state_name, s.code AS state_code,
              count(DISTINCT p.employer_id) AS employers
         FROM p JOIN occupations o ON o.id = p.occupation_id AND o.slug = ?
         JOIN employers e ON e.id = p.employer_id AND e.active = 1
         JOIN states s ON s.code = e.state
        GROUP BY s.code ORDER BY s.name`,
    )
    .bind(occupationSlug)
    .all<{ state_slug: string; state_name: string; state_code: string; employers: number }>();
  return results.map((r) => ({
    stateSlug: r.state_slug,
    stateName: r.state_name,
    stateCode: r.state_code,
    employers: r.employers,
  }));
}

export interface OccupationEmployerItem {
  name: string;
  slug: string;
  kind: string;
  latestEffective: string;
  rateCount: number;
}

export async function listOccupationEmployers(
  db: D1Database,
  occupationSlug: string,
  stateSlug: string,
): Promise<OccupationEmployerItem[]> {
  const { results } = await db
    .prepare(
      `WITH p AS (${PUBLISHED_PAIRS})
       SELECT e.name, e.slug, e.kind, max(rs.effective_from) AS latest_effective,
              (SELECT count(*) FROM pay_rates r2 JOIN classification_occupations c2
                 ON c2.classification_id = r2.classification_id AND c2.occupation_id = o.id
                AND c2.review_state = 'confirmed'
                WHERE r2.employer_id = e.id AND r2.schedule_id IN
                  (SELECT schedule_id FROM p WHERE employer_id = e.id AND occupation_id = o.id)
              ) AS rate_count
         FROM p JOIN occupations o ON o.id = p.occupation_id AND o.slug = ?
         JOIN rate_schedules rs ON rs.id = p.schedule_id
         JOIN employers e ON e.id = p.employer_id AND e.active = 1
         JOIN states s ON s.code = e.state AND s.slug = ?
        GROUP BY e.id ORDER BY e.name`,
    )
    .bind(occupationSlug, stateSlug)
    .all<{
      name: string;
      slug: string;
      kind: string;
      latest_effective: string;
      rate_count: number;
    }>();
  return results.map((r) => ({
    name: r.name,
    slug: r.slug,
    kind: r.kind,
    latestEffective: r.latest_effective,
    rateCount: r.rate_count,
  }));
}

export interface EmployerOccupationSummary {
  slug: string;
  latestEffective: string;
}

/** Ngành có dữ liệu đủ cổng ở một employer (cho Employer Hub). */
export async function listEmployerOccupations(
  db: D1Database,
  employerId: number,
): Promise<EmployerOccupationSummary[]> {
  const { results } = await db
    .prepare(
      `WITH p AS (${PUBLISHED_PAIRS})
       SELECT o.slug AS slug, max(rs.effective_from) AS latest_effective, o.position
         FROM p JOIN occupations o ON o.id = p.occupation_id
         JOIN rate_schedules rs ON rs.id = p.schedule_id
        WHERE p.employer_id = ?
        GROUP BY o.id ORDER BY o.position`,
    )
    .bind(employerId)
    .all<{ slug: string; latest_effective: string }>();
  return results.map((r) => ({ slug: r.slug, latestEffective: r.latest_effective }));
}

export interface OccupationRate {
  classificationId: number;
  title: string;
  grade: string | null;
  lane: string | null;
  stepPos: number;
  stepLabel: string;
  payBasis: RatePayBasis;
  amountCents: number | null;
  note: string | null;
  stipendPeriod: StipendPeriod | null;
  conversionHoursPerYear: number | null;
  conversionDaysPerYear: number | null;
  conversionNote: string | null;
  effectiveFrom: string;
}

export interface EmployerSchedule {
  id: number;
  title: string;
  periodLabel: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  payBasis: RatePayBasis;
  source: { url: string; sha256: string; page: number | null; fetchedAt: string };
  rates: OccupationRate[];
}

/**
 * Bảng lương mới nhất (theo ngày hiệu lực) của một ngành tại một employer, kèm các dòng lương có chức
 * danh đã xác nhận cho ngành đó. Bảng cũ hơn chưa hiện (Phase 1: trang lịch sử).
 */
export async function getEmployerSchedules(
  db: D1Database,
  employerId: number,
  occupationSlug: string,
): Promise<EmployerSchedule[]> {
  const { results: heads } = await db
    .prepare(
      `WITH p AS (${PUBLISHED_PAIRS})
       SELECT rs.id, rs.title, rs.period_label, rs.effective_from, rs.effective_to, rs.pay_basis,
              rs.source_page, sd.url, sd.sha256, sd.fetched_at
         FROM p JOIN occupations o ON o.id = p.occupation_id AND o.slug = ?
         JOIN rate_schedules rs ON rs.id = p.schedule_id
         JOIN source_documents sd ON sd.id = rs.source_document_id
        WHERE p.employer_id = ?
          AND rs.effective_from = (
            SELECT max(rs2.effective_from) FROM p p2
              JOIN rate_schedules rs2 ON rs2.id = p2.schedule_id
             WHERE p2.employer_id = p.employer_id AND p2.occupation_id = p.occupation_id)
        ORDER BY rs.id`,
    )
    .bind(occupationSlug, employerId)
    .all<{
      id: number;
      title: string;
      period_label: string;
      effective_from: string;
      effective_to: string | null;
      pay_basis: RatePayBasis;
      source_page: number | null;
      url: string;
      sha256: string;
      fetched_at: string;
    }>();
  const schedules: EmployerSchedule[] = [];
  for (const h of heads) {
    const { results: rows } = await db
      .prepare(
        `SELECT r.classification_id, c.title_raw, c.grade_raw, r.grade_label, r.lane_label,
                r.step_pos, r.step_label, r.pay_basis, r.amount_cents, r.note, r.stipend_period,
                r.conversion_hours_per_year, r.conversion_days_per_year, r.conversion_note,
                COALESCE(r.effective_from, ?) AS effective_from
           FROM pay_rates r
           JOIN job_classifications c ON c.id = r.classification_id
           JOIN classification_occupations co ON co.classification_id = c.id
            AND co.review_state = 'confirmed'
           JOIN occupations o ON o.id = co.occupation_id AND o.slug = ?
          WHERE r.schedule_id = ?
          ORDER BY c.title_key, COALESCE(r.grade_label, c.grade_raw, ''), COALESCE(r.lane_label, ''),
                   r.step_pos, r.pay_basis`,
      )
      .bind(h.effective_from, occupationSlug, h.id)
      .all<{
        classification_id: number;
        title_raw: string;
        grade_raw: string | null;
        grade_label: string | null;
        lane_label: string | null;
        step_pos: number;
        step_label: string;
        pay_basis: RatePayBasis;
        amount_cents: number | null;
        note: string | null;
        stipend_period: StipendPeriod | null;
        conversion_hours_per_year: number | null;
        conversion_days_per_year: number | null;
        conversion_note: string | null;
        effective_from: string;
      }>();
    schedules.push({
      id: h.id,
      title: h.title,
      periodLabel: h.period_label,
      effectiveFrom: h.effective_from,
      effectiveTo: h.effective_to,
      payBasis: h.pay_basis,
      source: { url: h.url, sha256: h.sha256, page: h.source_page, fetchedAt: h.fetched_at },
      rates: rows.map((r) => ({
        classificationId: r.classification_id,
        title: r.title_raw,
        grade: r.grade_label ?? r.grade_raw,
        lane: r.lane_label,
        stepPos: r.step_pos,
        stepLabel: r.step_label,
        payBasis: r.pay_basis,
        amountCents: r.amount_cents,
        note: r.note,
        stipendPeriod: r.stipend_period,
        conversionHoursPerYear: r.conversion_hours_per_year,
        conversionDaysPerYear: r.conversion_days_per_year,
        conversionNote: r.conversion_note,
        effectiveFrom: r.effective_from,
      })),
    });
  }
  return schedules.filter((s) => s.rates.length > 0);
}

export interface OccupationSitemapRow {
  occupationSlug: string;
  stateSlug: string;
  employerSlug: string;
  latestEffective: string;
}

/** Trang employer-ngành đủ cổng publish, cho sitemap theo ngành. */
export async function listOccupationSitemapRows(db: D1Database): Promise<OccupationSitemapRow[]> {
  const { results } = await db
    .prepare(
      `WITH p AS (${PUBLISHED_PAIRS})
       SELECT o.slug AS occupation_slug, s.slug AS state_slug, e.slug AS employer_slug,
              max(rs.effective_from) AS latest_effective
         FROM p JOIN occupations o ON o.id = p.occupation_id
         JOIN rate_schedules rs ON rs.id = p.schedule_id
         JOIN employers e ON e.id = p.employer_id AND e.active = 1
         JOIN states s ON s.code = e.state
        GROUP BY o.slug, s.slug, e.slug ORDER BY o.slug, s.slug, e.slug`,
    )
    .all<{
      occupation_slug: string;
      state_slug: string;
      employer_slug: string;
      latest_effective: string;
    }>();
  const known = new Set(OCCUPATIONS.map((o) => o.slug));
  return results
    .filter((r) => known.has(r.occupation_slug))
    .map((r) => ({
      occupationSlug: r.occupation_slug,
      stateSlug: r.state_slug,
      employerSlug: r.employer_slug,
      latestEffective: r.latest_effective,
    }));
}

/** Học khu có bảng giáo viên published (Employer Hub dẫn tới trang giáo viên cũ). */
export async function districtHasPublishedSchedule(
  db: D1Database,
  districtId: number,
): Promise<boolean> {
  const row = await db
    .prepare("SELECT 1 AS ok FROM schedules WHERE district_id = ? AND status = 'published' LIMIT 1")
    .bind(districtId)
    .first<{ ok: number }>();
  return row !== null;
}

export interface MenuAvailability {
  /** Slug ngành do bộ route chung phục vụ và có dữ liệu đủ cổng publish. */
  occupations: string[];
  nursePay: boolean;
  federalPay: boolean;
}

/** Mục nào của menu mới có dữ liệu thật. Một truy vấn gọn, được Worker nhớ 10 phút. */
export async function getMenuAvailability(db: D1Database): Promise<MenuAvailability> {
  const [occupations, flags] = await Promise.all([
    listOccupationsWithData(db),
    db
      .prepare(
        `SELECT (SELECT count(*) FROM nurse_tables) > 0 AS nurse,
                (SELECT count(*) FROM pay_tables) > 0 AS federal`,
      )
      .first<{ nurse: number; federal: number }>(),
  ]);
  return {
    occupations: occupations.map((o) => o.slug),
    nursePay: flags?.nurse === 1,
    federalPay: flags?.federal === 1,
  };
}
