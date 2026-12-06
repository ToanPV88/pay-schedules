/**
 * Dữ liệu cho trang xếp hạng (PLAN Công đoạn 11, đợt 3): phụ cấp HLV theo bang và theo môn,
 * lương dạy thay theo bang. Chỉ dùng bảng đang published.
 */

export interface StipendLine {
  districtName: string;
  districtSlug: string;
  stateCode: string;
  stateName: string;
  stateSlug: string;
  schoolYear: string;
  label: string;
  /** Mức cao nhất in trên hàng (bảng nhiều cột theo năm kinh nghiệm lấy cột cao nhất). */
  maxCents: number;
}

/** Hàng có tên môn chính hoặc "band"; lọc vai trò (head coach...) làm ở trang web. */
export async function listStipendLines(
  db: D1Database,
  stateCode: string | null = null,
): Promise<StipendLine[]> {
  const { results } = await db
    .prepare(
      `SELECT d.name AS district_name, d.slug AS district_slug, st.code AS state_code,
              st.name AS state_name, st.slug AS state_slug, s.school_year,
              stp.label_raw AS label, MAX(c.amount_cents) AS max_cents
         FROM schedules s
         JOIN districts d ON d.id = s.district_id AND d.active = 1
         JOIN states st ON st.code = d.state
         JOIN steps stp ON stp.schedule_id = s.id
         -- Nối theo schedule_id trước: cells chỉ có chỉ mục (schedule_id, ...). Nối riêng theo step_id
         -- làm D1 quét toàn bảng cells mỗi lần dựng trang (D-186).
         JOIN cells c ON c.schedule_id = s.id AND c.step_id = stp.id AND c.amount_cents IS NOT NULL
        WHERE s.schedule_type = 'extra_duty' AND s.status = 'published'
          AND (?1 IS NULL OR d.state = ?1)
          AND (lower(stp.label_raw) LIKE '%football%' OR lower(stp.label_raw) LIKE '%basketball%'
               OR lower(stp.label_raw) LIKE '%baseball%' OR lower(stp.label_raw) LIKE '%volleyball%'
               OR lower(stp.label_raw) LIKE '%band%')
        GROUP BY stp.id`,
    )
    .bind(stateCode)
    .all<{
      district_name: string;
      district_slug: string;
      state_code: string;
      state_name: string;
      state_slug: string;
      school_year: string;
      label: string;
      max_cents: number;
    }>();
  return results.map((r) => ({
    districtName: r.district_name,
    districtSlug: r.district_slug,
    stateCode: r.state_code,
    stateName: r.state_name,
    stateSlug: r.state_slug,
    schoolYear: r.school_year,
    label: r.label,
    maxCents: r.max_cents,
  }));
}

export interface SubstituteRate {
  districtName: string;
  districtSlug: string;
  stateCode: string;
  stateName: string;
  stateSlug: string;
  schoolYear: string;
  minCents: number;
  maxCents: number;
}

/** Mức dạy thay theo ngày, thấp nhất và cao nhất, mỗi học khu một dòng. */
export async function listSubstituteRates(
  db: D1Database,
  stateCode: string | null = null,
): Promise<SubstituteRate[]> {
  const { results } = await db
    .prepare(
      `SELECT d.name AS district_name, d.slug AS district_slug, st.code AS state_code,
              st.name AS state_name, st.slug AS state_slug, MAX(s.school_year) AS school_year,
              MIN(c.amount_cents) AS min_cents, MAX(c.amount_cents) AS max_cents
         FROM schedules s
         JOIN districts d ON d.id = s.district_id AND d.active = 1
         JOIN states st ON st.code = d.state
         JOIN cells c ON c.schedule_id = s.id AND c.amount_cents IS NOT NULL
        WHERE s.schedule_type = 'substitute' AND s.status = 'published'
          AND (?1 IS NULL OR d.state = ?1)
        GROUP BY d.id
        ORDER BY max_cents DESC`,
    )
    .bind(stateCode)
    .all<{
      district_name: string;
      district_slug: string;
      state_code: string;
      state_name: string;
      state_slug: string;
      school_year: string;
      min_cents: number;
      max_cents: number;
    }>();
  return results.map((r) => ({
    districtName: r.district_name,
    districtSlug: r.district_slug,
    stateCode: r.state_code,
    stateName: r.state_name,
    stateSlug: r.state_slug,
    schoolYear: r.school_year,
    minCents: r.min_cents,
    maxCents: r.max_cents,
  }));
}
