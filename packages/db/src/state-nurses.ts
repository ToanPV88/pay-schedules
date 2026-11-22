/**
 * Lương y tá công chức của chính quyền bang (D-130): bảng `state_nurse_classes`, mỗi dòng một
 * ngạch y tá đăng ký trong bảng lương công chức của bang, với mức tối thiểu và tối đa.
 */

export type StatePayBasis = "annual" | "monthly" | "hourly";

export interface StateNurseClass {
  title: string;
  basis: StatePayBasis;
  minCents: number;
  maxCents: number;
}

export interface StateNursePlan {
  stateCode: string;
  stateName: string;
  stateSlug: string;
  employer: string;
  basis: StatePayBasis;
  effective: string | null;
  sourceUrl: string;
  fetchedAt: string;
  classes: StateNurseClass[];
}

interface Row {
  state_code: string;
  state_name: string;
  state_slug: string;
  employer: string;
  class_title: string;
  pay_basis: StatePayBasis;
  min_cents: number;
  max_cents: number;
  effective: string | null;
  source_url: string;
  fetched_at: string;
}

const SELECT = `
  SELECT c.state AS state_code, st.name AS state_name, st.slug AS state_slug, c.employer,
         c.class_title, c.pay_basis, c.min_cents, c.max_cents, c.effective, c.source_url,
         c.fetched_at
    FROM state_nurse_classes c JOIN states st ON st.code = c.state`;

function plans(rows: Row[]): StateNursePlan[] {
  const out = new Map<string, StateNursePlan>();
  for (const r of rows) {
    let p = out.get(r.state_code);
    if (!p) {
      p = {
        stateCode: r.state_code,
        stateName: r.state_name,
        stateSlug: r.state_slug,
        employer: r.employer,
        basis: r.pay_basis,
        effective: r.effective,
        sourceUrl: r.source_url,
        fetchedAt: r.fetched_at,
        classes: [],
      };
      out.set(r.state_code, p);
    }
    p.classes.push({
      title: r.class_title,
      basis: r.pay_basis,
      minCents: r.min_cents,
      maxCents: r.max_cents,
    });
  }
  return [...out.values()];
}

/** Mọi bang có ngạch y tá, theo tên bang. */
export async function listStateNursePlans(db: D1Database): Promise<StateNursePlan[]> {
  const { results } = await db
    .prepare(`${SELECT} ORDER BY st.name, c.position`)
    .all<Row>();
  return plans(results);
}

export async function getStateNursePlan(
  db: D1Database,
  stateSlug: string,
): Promise<StateNursePlan | null> {
  const { results } = await db
    .prepare(`${SELECT} WHERE st.slug = ? ORDER BY c.position`)
    .bind(stateSlug)
    .all<Row>();
  return plans(results)[0] ?? null;
}
