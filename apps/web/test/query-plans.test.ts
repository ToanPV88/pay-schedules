/// <reference types="vite/client" />
/**
 * Chặn truy vấn quét toàn bảng lớn (D-188). Hóa đơn 06/11–05/12/2026 tốn 11,46 USD vì vài truy vấn
 * đọc cả bảng `cells`, `districts`, `district_summary` mỗi lần dựng trang (D-186, D-187).
 *
 * Test đọc mã nguồn của Worker web và `packages/db`, lấy mọi câu SQL viết bằng chuỗi `...`
 * (thay `${HẰNG}` bằng nội dung hằng cùng tên), chạy `EXPLAIN QUERY PLAN` trên D1 cục bộ đã có
 * migration thật, rồi báo lỗi khi kế hoạch có `SCAN` một bảng trong BIG_TABLES mà câu đó chưa có
 * trong ALLOWED kèm lý do. Câu mới quét toàn bảng: thêm chỉ mục hoặc viết lại; nếu buộc phải quét
 * (trang đã cache lâu, kết quả giữ qua sharedData), thêm vào ALLOWED và ghi lý do.
 */
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>(["../src/**/*.ts", "../../../packages/db/src/*.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Bảng có thể lên hàng chục nghìn đến hàng triệu dòng. */
const BIG_TABLES = new Set([
  "cells",
  "steps",
  "lanes",
  "stipends",
  "schedules",
  "district_summary",
  "districts",
  "district_neighbors",
  "source_documents",
  "extraction_runs",
  "review_queue",
  "job_postings",
  "pay_cells",
  "nurse_cells",
  "district_pipeline",
  "document_candidates",
]);

/**
 * Câu được phép quét, khóa là `<tệp>: <80 ký tự đầu của câu, gộp khoảng trắng>`. Sửa câu thì khóa đổi
 * và test đỏ lại: xem lại kế hoạch truy vấn rồi mới cập nhật khóa.
 */
const ALLOWED: Record<string, string> = {
  "apps/web/src/cache.ts: SELECT DISTINCT district_id FROM district_neighbors WHERE neighbor_id IN (?)":
    "Chỉ chạy khi xóa cache sau publish (vài chục lần mỗi ngày), không chạy khi dựng trang.",
  "packages/db/src/contracts.ts: SELECT st.slug AS stateSlug, d.slug AS districtSlug, t.read_at AS readAt FROM co":
    "Sitemap trang hợp đồng: đã cache ở edge 1 ngày.",
  "packages/db/src/contracts.ts: SELECT st.code, st.name, st.slug, COUNT(*) AS districts FROM contract_terms t JO":
    "Trang tổng hợp hợp đồng theo bang: đã cache ở edge 1 ngày.",
  "packages/db/src/insights.ts: WITH pub AS ( SELECT ds.district_id, ds.school_year, ds.start_ba_cents, ds.max_s":
    "listSummaryChanges: giữ qua sharedData (D-187).",
  "packages/db/src/overview.ts: WITH latest AS ( SELECT ds.district_id, ds.start_ba_cents, ds.ma_step10_cents, d":
    "getPayOverview: trang chủ, trang bang (cache 1 ngày) và trung vị bang qua sharedData (D-187).",
  "packages/db/src/overview.ts: WITH latest AS ( SELECT ds.district_id, ds.school_year, ds.start_ba_cents, ds.ma":
    "listLatestSummaries: giữ qua sharedData (D-187).",
  "packages/db/src/site.ts: SELECT s.name, s.slug, COALESCE(SUM(d.enrollment), 0) AS students FROM states s ":
    "Menu bang: giữ qua sharedData (D-187).",
  "packages/db/src/site.ts: SELECT d.id, d.nces_id, d.name, d.slug, d.city, d.county, d.website, d.enrollmen":
    "SQL_DISTRICT chỉ là phần đầu; câu thật nối thêm WHERE theo id hoặc slug.",
  "packages/db/src/site.ts: SELECT d.id, d.name, d.slug, d.city, st.slug AS state_slug, st.code AS state_cod":
    "Học khu lớn nhất ở trang chủ: trang đã cache ở edge 1 ngày.",
  "packages/db/src/site.ts: SELECT d.name, d.slug, d.city, d.lat, d.lng, st.slug AS state_slug, st.code AS s":
    "Học khu gần người xem: nhớ 1 giờ theo ô toạ độ trong isolate (nearby.ts).",
};

interface Finding {
  key: string;
  scans: string[];
}

function normalize(sql: string): string {
  return sql.replace(/\s+/g, " ").trim();
}

function collect(): { checked: number; findings: Finding[]; queries: [string, string][] } {
  const consts = new Map<string, string>();
  for (const src of Object.values(sources)) {
    for (const m of src.matchAll(/const (\w+)\s*=\s*`([^`]*)`/g)) {
      consts.set(m[1] as string, m[2] as string);
    }
  }
  const expand = (s: string, depth = 0): string =>
    depth > 4
      ? s
      : s.replace(/\$\{(\w+)\}/g, (_, name: string) => expand(consts.get(name) ?? "?", depth + 1));
  const queries: [string, string][] = [];
  for (const [path, src] of Object.entries(sources)) {
    const file = path.startsWith("../src/")
      ? `apps/web/${path.slice(3)}`
      : path.replace(/^.*\/packages\//, "packages/");
    const found = [
      ...src.matchAll(/`(\s*(?:WITH|SELECT)\b[^`]*)`/g),
      ...src.matchAll(/"((?:WITH|SELECT)\b[^"\n]*)"/g),
    ];
    for (const m of found) {
      const sql = expand(m[1] as string)
        .replace(/\$\{[^}]*\}/g, "?")
        .replace(/\?\d+/g, "?")
        .replace(/--[^\n]*/g, "");
      queries.push([file, sql]);
    }
  }
  return { checked: queries.length, findings: [], queries };
}

function aliases(sql: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of sql.matchAll(/\b(?:FROM|JOIN)\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?/gi)) {
    const table = (m[1] as string).toLowerCase();
    out.set(table, table);
    const alias = m[2];
    if (alias && !/^(ON|WHERE|JOIN|LEFT|INNER|GROUP|ORDER|LIMIT|USING|CROSS)$/i.test(alias)) {
      out.set(alias.toLowerCase(), table);
    }
  }
  return out;
}

describe("kế hoạch truy vấn (D-188)", () => {
  it("không câu SQL nào quét toàn bảng lớn ngoài danh sách cho phép", async () => {
    const { queries } = collect();
    const findings: Finding[] = [];
    let planned = 0;
    for (const [file, sql] of queries) {
      const params = (sql.match(/\?/g) ?? []).length;
      let plan: { detail: string }[];
      try {
        const stmt = env.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`);
        const bound = params > 0 ? stmt.bind(...Array<null>(params).fill(null)) : stmt;
        plan = (await bound.all<{ detail: string }>()).results;
      } catch {
        // Câu ghép động (mệnh đề WHERE dựng lúc chạy) không chuẩn bị được ở đây.
        continue;
      }
      planned++;
      const map = aliases(sql);
      const scans = plan
        .map((p) => p.detail)
        .filter((d) => {
          const m = /^SCAN (\w+)/.exec(d);
          const table = m ? map.get((m[1] as string).toLowerCase()) : undefined;
          return table !== undefined && BIG_TABLES.has(table);
        });
      if (scans.length > 0) {
        findings.push({ key: `${file}: ${normalize(sql).slice(0, 80)}`, scans });
      }
    }
    // Bộ tách câu hỏng thì test này không được xanh giả.
    expect(planned).toBeGreaterThanOrEqual(50);
    const unexpected = findings.filter((f) => !(f.key in ALLOWED));
    expect(unexpected, JSON.stringify(unexpected, null, 2)).toEqual([]);
    const stale = Object.keys(ALLOWED).filter((k) => !findings.some((f) => f.key === k));
    expect(stale, "Câu trong ALLOWED không còn quét: xóa khỏi danh sách").toEqual([]);
  });
});
