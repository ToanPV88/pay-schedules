/** Dữ liệu giả lập có nhãn rõ (AGENTS.md §2.6) cho employer ngoài học khu. Chỉ dùng trong test. */
import { ensureTestState } from "./insert";

async function insertId(db: D1Database, sql: string, ...params: unknown[]): Promise<number> {
  const result = await db
    .prepare(sql)
    .bind(...params)
    .run();
  return Number(result.meta.last_row_id);
}

export interface EmployerFixture {
  employerId: number;
  documentId: number;
  scheduleId: number;
  policeClassificationId: number;
  fireClassificationId: number;
}

/**
 * Một thành phố giả với MỘT tài liệu chứa cả police và fire (hai chức danh, mỗi chức danh hai bậc).
 * `published`: ngành nào đã publish; mặc định cả hai ngành còn draft.
 */
export async function insertCityFixture(
  db: D1Database,
  opts: {
    slug?: string;
    scheduleStatus?: "draft" | "validated";
    publish?: ("police" | "firefighters")[];
    confirm?: ("police" | "firefighters")[];
  } = {},
): Promise<EmployerFixture> {
  await ensureTestState(db);
  const slug = opts.slug ?? "test-city";
  const employerId = await insertId(
    db,
    `INSERT INTO employers (uid, kind, state, slug, name, external_scheme, external_id)
     VALUES (?, 'city', 'ZZ', ?, ?, 'other', ?)`,
    `emp-city-${slug}`,
    slug,
    `Test City ${slug}`,
    slug,
  );
  const documentId = await insertId(
    db,
    "INSERT INTO source_documents (url, fetched_at, sha256, mime) VALUES (?, ?, ?, 'application/pdf')",
    `https://example.invalid/${slug}/pay-plan.pdf`,
    "2026-12-01T00:00:00Z",
    "b".repeat(64),
  );
  const scheduleId = await insertId(
    db,
    `INSERT INTO rate_schedules (employer_id, source_document_id, source_page, title, period_label,
                                 effective_from, pay_basis, status)
     VALUES (?, ?, 4, 'Test pay plan', 'FY2026-27', '2026-07-01', 'hourly', ?)`,
    employerId,
    documentId,
    opts.scheduleStatus ?? "validated",
  );
  const police = await insertId(
    db,
    "INSERT INTO job_classifications (employer_id, title_raw, title_key, grade_raw) VALUES (?, 'Police Officer', 'police officer', 'P3')",
    employerId,
  );
  const fire = await insertId(
    db,
    "INSERT INTO job_classifications (employer_id, title_raw, title_key, grade_raw) VALUES (?, 'Firefighter', 'firefighter', 'F2')",
    employerId,
  );
  const rate = db.prepare(
    `INSERT INTO pay_rates (schedule_id, employer_id, classification_id, step_pos, step_label,
                            pay_basis, amount_cents, conversion_hours_per_year, conversion_note)
     VALUES (?, ?, ?, ?, ?, 'hourly', ?, ?, ?)`,
  );
  await db.batch([
    rate.bind(scheduleId, employerId, police, 1, "Step 1", 3500, 2080, "Based on 2,080 hours"),
    rate.bind(scheduleId, employerId, police, 2, "Step 2", 3700, 2080, "Based on 2,080 hours"),
    rate.bind(scheduleId, employerId, fire, 1, "Step 1", 2400, 2912, "Based on 2,912 hours"),
    rate.bind(scheduleId, employerId, fire, 2, "Step 2", 2500, 2912, "Based on 2,912 hours"),
  ]);
  const occ = async (slugName: string) =>
    (
      await db
        .prepare("SELECT id FROM occupations WHERE slug = ?")
        .bind(slugName)
        .first<{ id: number }>()
    )?.id as number;
  const policeOcc = await occ("police");
  const fireOcc = await occ("firefighters");
  const confirm = opts.confirm ?? ["police", "firefighters"];
  const map = db.prepare(
    `INSERT INTO classification_occupations (classification_id, occupation_id, method, rule, confidence,
                                             review_state, reviewed_at)
     VALUES (?, ?, 'rule', 'exact-title', 1, ?, '2026-12-01T00:00:00Z')`,
  );
  await db.batch([
    map.bind(police, policeOcc, confirm.includes("police") ? "confirmed" : "proposed"),
    map.bind(fire, fireOcc, confirm.includes("firefighters") ? "confirmed" : "proposed"),
  ]);
  const so = db.prepare(
    `INSERT INTO schedule_occupations (schedule_id, occupation_id, status, rate_count, validation, published_at)
     VALUES (?, ?, ?, 2, ?, ?)`,
  );
  const publish = opts.publish ?? [];
  await db.batch(
    (
      [
        ["police", policeOcc],
        ["firefighters", fireOcc],
      ] as const
    ).map(([name, id]) =>
      publish.includes(name)
        ? so.bind(scheduleId, id, "published", '{"checks":"ok"}', "2026-12-01T01:00:00Z")
        : db
            .prepare(
              "INSERT INTO schedule_occupations (schedule_id, occupation_id, status) VALUES (?, ?, 'draft')",
            )
            .bind(scheduleId, id),
    ),
  );
  return {
    employerId,
    documentId,
    scheduleId,
    policeClassificationId: police,
    fireClassificationId: fire,
  };
}

/** Xóa dữ liệu employer của test (theo thứ tự khóa ngoại). */
export async function resetEmployerData(db: D1Database): Promise<void> {
  await db.batch(
    [
      "pay_rates",
      "schedule_occupations",
      "rate_schedules",
      "classification_occupations",
      "job_classifications",
      "source_document_employers",
      "employer_document_candidates",
      "employer_pipeline",
    ].map((t) => db.prepare(`DELETE FROM ${t}`)),
  );
  await db.prepare("DELETE FROM source_documents WHERE url LIKE 'https://example.invalid/%'").run();
  await db.prepare("DELETE FROM employers WHERE district_id IS NULL").run();
}
