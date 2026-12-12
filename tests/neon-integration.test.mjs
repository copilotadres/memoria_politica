import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ATTENDANCE_SELECT, listAttendanceRecords } from "../app/db/attendance.mjs";
import { getDatabaseUrl } from "../app/db/database-url.mjs";
import { loadDatabaseUrl } from "../scripts/database-environment.mjs";

test("Neon configuration is optional and ignores blank values", () => {
  assert.equal(getDatabaseUrl({}), null);
  assert.equal(getDatabaseUrl({ DATABASE_URL: "" }), null);
  assert.equal(getDatabaseUrl({ DATABASE_URL: "   " }), null);
});

test("Neon configuration trims the URL without logging or rewriting it", () => {
  assert.equal(getDatabaseUrl({ DATABASE_URL: "  postgres://example  " }), "postgres://example");
});

test("seed environment loads DATABASE_URL from a local env file", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "memoria-politica-neon-"));
  const originalDatabaseUrl = process.env.DATABASE_URL;

  try {
    delete process.env.DATABASE_URL;
    await writeFile(
      path.join(directory, ".env.local"),
      "DATABASE_URL=postgres://test.invalid/example\n",
    );
    assert.equal(loadDatabaseUrl(directory), "postgres://test.invalid/example");
  } finally {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    await rm(directory, { recursive: true, force: true });
  }
});

test("attendance queries return explicit unavailable states without connecting", async () => {
  assert.deepEqual(await listAttendanceRecords(50, { DATABASE_URL: "" }), {
    status: "not_configured",
  });
  assert.deepEqual(await listAttendanceRecords(101, { DATABASE_URL: "" }), {
    status: "invalid_limit",
  });
});

test("the attendance read sends a single parameterized query", async (t) => {
  const signal = new AbortController().signal;
  const fetch = t.mock.method(globalThis, "fetch", async (_url, options) => {
    const { query, params } = JSON.parse(options.body);
    assert.equal(query, ATTENDANCE_SELECT);
    assert.deepEqual(params.map(Number), [2]);
    assert.equal(options.signal, signal);
    return Response.json({ fields: [], rows: [] });
  });
  assert.deepEqual(await listAttendanceRecords(2, {
    DATABASE_URL: "postgres://user:example@neon.invalid/database",
  }, signal), { status: "ok", records: [] });
  assert.equal(fetch.mock.callCount(), 1);
});

for (const [indexStatus, usable, usesOrderIndex] of [
  ["missing", null, false],
  ["unusable", false, false],
  ["available", true, false],
  ["available", true, true],
]) {
  test(`the attendance diagnostic reports ${indexStatus} with index use ${usesOrderIndex}`, () => {
    const moduleUrl = new URL("../scripts/explain-attendance-database.mjs", import.meta.url);
    const runtimeUrl = new URL("../app/db/attendance.mjs", import.meta.url);
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", `
      import assert from "node:assert/strict";
      import { ATTENDANCE_SELECT } from ${JSON.stringify(runtimeUrl.href)};
      let calls = 0;
      globalThis.fetch = async (_url, { body, headers, signal }) => {
        calls++;
        const { queries: [catalog, { query, params }] } = JSON.parse(body);
        assert.match(catalog.query, /FROM pg_catalog\\.pg_index/);
        assert.deepEqual(catalog.params, ["public.attendance_records_session_date_representative_idx"]);
        assert.equal(query, "EXPLAIN (ANALYZE FALSE, FORMAT JSON) " + ATTENDANCE_SELECT);
        assert.deepEqual(params.map(Number), [50]);
        assert.ok(signal instanceof AbortSignal);
        assert.equal(new Headers(headers).get("Neon-Batch-Read-Only"), "true");
        return Response.json({ results: [{
          fields: [{ name: "usable", dataTypeID: 16 }],
          rows: ${usable === null ? "[]" : JSON.stringify([[usable ? "t" : "f"]])},
        }, {
          fields: [{ name: "QUERY PLAN", dataTypeID: 114 }],
          rows: [[JSON.stringify([{ Plan: { Plans: [${usesOrderIndex
            ? '{ "Index Name": "attendance_records_session_date_representative_idx" }'
            : '{ "Node Type": "Seq Scan" }'}] } }])]],
        }] });
      };
      await import(${JSON.stringify(moduleUrl.href)});
      assert.equal(calls, 1);
    `], {
      env: { ...process.env, DATABASE_URL: "postgres://user:example@neon.invalid/database" },
      encoding: "utf8",
      timeout: 5000,
    });
    assert.equal(result.status, 0, result.error?.message ?? result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { status: "ok", limit: 50, orderIndexStatus: indexStatus, usesOrderIndex });
  });
}

test("attendance database access stays request-time and schema creation is additive", async () => {
  const route = await readFile("app/api/asistencia/route.ts", "utf8");
  const migration = await readFile("db/migrations/0001_attendance_records.sql", "utf8");
  const seed = await readFile("scripts/seed-published-attendance.mjs", "utf8");

  assert.match(seed, /loadDatabaseUrl\(\)/);
  assert.match(route, /export async function GET/);
  assert.doesNotMatch(route, /export const (dynamic|runtime)/);
  assert.ok(route.indexOf("listAttendanceRecords(limit, process.env, signal)") > route.indexOf("export async function GET"));
  assert.match(route, /database_not_configured/);
  assert.match(route, /database_unavailable/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS/);
  assert.match(migration, /CREATE INDEX IF NOT EXISTS/);
  assert.match(seed, /ON CONFLICT \(representative, session_date\) DO NOTHING/);
  assert.doesNotMatch(seed, /\bDELETE\b|\bTRUNCATE\b|\bDROP\b/i);
});
