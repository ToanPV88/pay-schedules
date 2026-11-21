/**
 * Thang lương y tá theo đơn vị (bệnh viện, sở y tế...) đọc từ hợp đồng công đoàn y tá
 * (PLAN Công đoạn 11, đợt 2, D-128). Bảng `nurse_employers`, `nurse_tables`, `nurse_cells`.
 */

export interface NurseEmployer {
  id: number;
  slug: string;
  name: string;
  stateCode: string;
  stateName: string;
  stateSlug: string;
  unionName: string;
  unitUrl: string;
  updatedAt: string;
}

export interface NurseEmployerSummary extends NurseEmployer {
  minCents: number | null;
  maxCents: number | null;
}

export interface NurseTable {
  id: number;
  title: string;
  rowHeader: string;
  latestEffective: string | null;
  sourceUrl: string;
  sourcePage: number | null;
  fetchedAt: string;
  rows: string[];
  cols: string[];
  /** cells[row][col]: cents, hoặc null khi tài liệu không in. */
  cells: (number | null)[][];
}

interface EmployerRow {
  id: number;
  slug: string;
  name: string;
  state_code: string;
  state_name: string;
  state_slug: string;
  union_name: string;
  unit_url: string;
  updated_at: string;
}

const EMPLOYER = `
  SELECT e.id, e.slug, e.name, e.state AS state_code, st.name AS state_name,
         st.slug AS state_slug, e.union_name, e.unit_url, e.updated_at
    FROM nurse_employers e JOIN states st ON st.code = e.state`;

function employer(r: EmployerRow): NurseEmployer {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    stateCode: r.state_code,
    stateName: r.state_name,
    stateSlug: r.state_slug,
    unionName: r.union_name,
    unitUrl: r.unit_url,
    updatedAt: r.updated_at,
  };
}

/** Đơn vị có ít nhất một bảng, theo bang rồi tên; kèm mức thấp nhất và cao nhất. */
export async function listNurseEmployers(db: D1Database): Promise<NurseEmployerSummary[]> {
  const { results } = await db
    .prepare(
      `${EMPLOYER.replace("e.updated_at", "e.updated_at, MIN(c.amount_cents) AS min_cents, MAX(c.amount_cents) AS max_cents")}
        JOIN nurse_tables t ON t.employer_id = e.id
        JOIN nurse_cells c ON c.table_id = t.id
       GROUP BY e.id
       ORDER BY st.name, e.name`,
    )
    .all<EmployerRow & { min_cents: number | null; max_cents: number | null }>();
  return results.map((r) => ({ ...employer(r), minCents: r.min_cents, maxCents: r.max_cents }));
}

export async function getNurseEmployer(
  db: D1Database,
  stateSlug: string,
  slug: string,
): Promise<NurseEmployer | null> {
  const row = await db
    .prepare(`${EMPLOYER} WHERE st.slug = ? AND e.slug = ?`)
    .bind(stateSlug, slug)
    .first<EmployerRow>();
  return row ? employer(row) : null;
}

export async function listNurseTables(
  db: D1Database,
  employerId: number,
): Promise<NurseTable[]> {
  const { results: heads } = await db
    .prepare(
      `SELECT id, title, row_header, latest_effective, source_url, source_page, fetched_at
         FROM nurse_tables WHERE employer_id = ? ORDER BY position`,
    )
    .bind(employerId)
    .all<{
      id: number;
      title: string;
      row_header: string;
      latest_effective: string | null;
      source_url: string;
      source_page: number | null;
      fetched_at: string;
    }>();
  const tables: NurseTable[] = [];
  for (const h of heads) {
    const { results } = await db
      .prepare(
        `SELECT row_pos, row_label, col_pos, col_label, amount_cents
           FROM nurse_cells WHERE table_id = ? ORDER BY row_pos, col_pos`,
      )
      .bind(h.id)
      .all<{
        row_pos: number;
        row_label: string;
        col_pos: number;
        col_label: string;
        amount_cents: number;
      }>();
    const rows: string[] = [];
    const cols: string[] = [];
    for (const c of results) {
      rows[c.row_pos - 1] = c.row_label;
      cols[c.col_pos - 1] = c.col_label;
    }
    const cells: (number | null)[][] = rows.map(() => cols.map(() => null));
    for (const c of results) {
      const row = cells[c.row_pos - 1];
      if (row) {
        row[c.col_pos - 1] = c.amount_cents;
      }
    }
    tables.push({
      id: h.id,
      title: h.title,
      rowHeader: h.row_header,
      latestEffective: h.latest_effective,
      sourceUrl: h.source_url,
      sourcePage: h.source_page,
      fetchedAt: h.fetched_at,
      rows: rows.map((r, i) => r ?? `Step ${i + 1}`),
      cols: cols.map((c, i) => c ?? `Column ${i + 1}`),
      cells,
    });
  }
  return tables;
}
