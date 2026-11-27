/**
 * Đường dẫn gõ sai hay link ngoài viết khác (D-154). Google Analytics ghi nhận người từ Google vào
 * trang 404 với các dạng: dấu "/" cuối (`/california/`), hai dấu "/" (`//about/`), mã bang thay tên
 * bang (`/ca/...`) và tên học khu thêm đuôi (`...-school-district`, `...-teacher-salary-schedule-2024`).
 * Dạng nào đoán chắc được thì chuyển 301 về trang đúng; không chắc thì trang 404 gợi ý tìm kiếm.
 */

/** `/california/` → `/california`, `//about/` → `/about`; trả null nếu đường dẫn đã sạch. */
export function cleanPath(pathname: string): string | null {
  let path = pathname.replace(/\/{2,}/g, "/");
  if (path.length > 1 && path.endsWith("/")) {
    path = path.replace(/\/+$/, "") || "/";
  }
  return path === pathname ? null : path;
}

// Đuôi người ta hay thêm vào tên học khu khi đoán đường dẫn.
const SLUG_SUFFIXES = [
  /-teacher-salary-schedules?(?:-\d{4}(?:-\d{2,4})?)?$/,
  /-salary-schedules?(?:-\d{4}(?:-\d{2,4})?)?$/,
  /-pay-scales?(?:-\d{4}(?:-\d{2,4})?)?$/,
  /-(?:\d{4}-)?\d{4}$/,
  /-public-schools?$/,
  /-school-district$/,
  /-schools?$/,
  /-district$/,
];

/** Các tên học khu có thể đúng, từ dài tới ngắn, sau khi bỏ dần các đuôi thêm vào. */
export function slugCandidates(slug: string): string[] {
  const out: string[] = [];
  let current = slug.toLowerCase();
  for (let changed = true; changed; ) {
    changed = false;
    for (const suffix of SLUG_SUFFIXES) {
      const next = current.replace(suffix, "");
      if (next !== current && next.length >= 3) {
        current = next;
        out.push(next);
        changed = true;
      }
    }
  }
  return out;
}

/** Chữ trong đường dẫn để gợi ý ô tìm kiếm: `/california/strathmore` → "strathmore". */
export function searchHint(pathname: string): string {
  const last = pathname.split("/").filter(Boolean).pop() ?? "";
  const words = last
    .replace(/\.[a-z0-9]+$/i, "")
    .split(/[-_\s]+/)
    .filter(
      (w) =>
        /^[a-z]+$/i.test(w) &&
        !/^(teacher|salary|schedules?|pay|scales?|school|district)$/i.test(w),
    );
  return words.slice(0, 4).join(" ");
}

/**
 * Đường dẫn đúng cho một trang 404, nếu đoán chắc được: mã bang 2 chữ thành tên bang, rồi tên học
 * khu bỏ đuôi hoặc là đầu của đúng một tên học khu trong bang. Chỉ đọc D1.
 */
export async function recoverPath(db: D1Database, pathname: string): Promise<string | null> {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0 || parts.length > 3) {
    return null;
  }
  let [state, district, ...rest] = parts as [string, string | undefined, ...string[]];
  let stateChanged = false;
  let stateRow = await db
    .prepare("SELECT code, slug FROM states WHERE slug = ?")
    .bind(state.toLowerCase())
    .first<{ code: string; slug: string }>();
  if (!stateRow && /^[a-z]{2}$/i.test(state)) {
    stateRow = await db
      .prepare("SELECT code, slug FROM states WHERE code = ?")
      .bind(state.toUpperCase())
      .first<{ code: string; slug: string }>();
    stateChanged = stateRow !== null;
  }
  if (!stateRow) {
    return null;
  }
  state = stateRow.slug;
  const build = (d?: string) => `/${[state, ...(d ? [d] : []), ...rest].join("/")}`;
  if (district === undefined) {
    return stateChanged ? build() : null;
  }
  const exists = async (slug: string) =>
    (await db
      .prepare("SELECT 1 AS ok FROM districts WHERE state = ? AND slug = ? AND active = 1")
      .bind(stateRow.code, slug)
      .first<{ ok: number }>()) !== null;
  const lower = district.toLowerCase();
  if (await exists(lower)) {
    return stateChanged || lower !== district ? build(lower) : null;
  }
  for (const candidate of slugCandidates(lower)) {
    if (await exists(candidate)) {
      return build(candidate);
    }
  }
  // "/california/strathmore" → học khu duy nhất có tên bắt đầu bằng "strathmore-".
  const prefixes = [lower, ...slugCandidates(lower)];
  for (const prefix of prefixes) {
    const { results } = await db
      .prepare(
        "SELECT slug FROM districts WHERE state = ? AND active = 1 AND slug LIKE ? ESCAPE '\\' LIMIT 2",
      )
      .bind(stateRow.code, `${prefix.replace(/[\\%_]/g, "\\$&")}-%`)
      .all<{ slug: string }>();
    if (results.length === 1 && results[0]) {
      return build(results[0].slug);
    }
  }
  return null;
}
