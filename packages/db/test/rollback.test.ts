import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import up from "../migrations/0020_multi_occupation.sql?raw";
import down from "../rollback/0020_down.sql?raw";
import { insertCityFixture } from "./employers-fixture";
import { standard } from "./fixtures";
import { insertFixture } from "./insert";

const db = env.DB;

/** Tách tệp SQL thành câu lệnh (bỏ chú thích); thân trigger BEGIN ... END giữ nguyên một khối. */
function statements(sql: string): string[] {
  const pieces = sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n")
    .split(/;[ \t]*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  let open: string | null = null;
  for (const piece of pieces) {
    const current: string = open === null ? piece : `${open};\n${piece}`;
    if (/^CREATE TRIGGER/i.test(current) && !/\bEND$/i.test(current)) {
      open = current;
    } else {
      open = null;
      out.push(current);
    }
  }
  return out;
}

async function run(sql: string) {
  for (const s of statements(sql)) {
    await db.prepare(s).run();
  }
}

async function tables(): Promise<string[]> {
  const { results } = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '%fts%' ORDER BY name",
    )
    .all<{ name: string }>();
  return results.map((r) => r.name);
}

describe("rollback 0020 (yêu cầu 9)", () => {
  it("gỡ sạch bảng mới, giữ nguyên dữ liệu giáo viên, rồi áp dụng lại được", async () => {
    const before = await tables();
    expect(before).toContain("employers");
    const teacher = await insertFixture(db, standard);
    await insertCityFixture(db, { publish: ["police"] });
    await db
      .prepare(
        "CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY, name TEXT, applied_at TEXT)",
      )
      .run();
    await db
      .prepare("INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0020_multi_occupation.sql')")
      .run();

    await run(down);

    const after = await tables();
    for (const t of [
      "employers",
      "occupations",
      "pay_bases",
      "pay_rates",
      "rate_schedules",
      "job_classifications",
      "schedule_occupations",
    ]) {
      expect(after, t).not.toContain(t);
    }
    // Dữ liệu và bảng cũ nguyên vẹn.
    for (const t of [
      "districts",
      "schedules",
      "lanes",
      "steps",
      "cells",
      "stipends",
      "source_documents",
    ]) {
      expect(after, t).toContain(t);
    }
    const cells = await db
      .prepare("SELECT count(*) AS n FROM cells WHERE schedule_id = ?")
      .bind(teacher.scheduleId)
      .first<{ n: number }>();
    expect(cells?.n).toBe(standard.cells.flat().length);
    const triggers = await db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE '%employers%'")
      .all();
    expect(triggers.results).toEqual([]);
    expect(
      await db
        .prepare("SELECT 1 FROM d1_migrations WHERE name = '0020_multi_occupation.sql'")
        .first(),
    ).toBeNull();
    // Pipeline NCES vẫn ghi districts được khi không còn bảng employers.
    await db
      .prepare("UPDATE districts SET name = name WHERE id = ?")
      .bind(teacher.districtId)
      .run();

    await run(up);
    const again = await db.prepare("SELECT count(*) AS n FROM employers").first<{ n: number }>();
    expect(again?.n).toBeGreaterThanOrEqual(1); // backfill chạy lại từ districts
    expect(await tables()).toEqual(before);
  });
});
