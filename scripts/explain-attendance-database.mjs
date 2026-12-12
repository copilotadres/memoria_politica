import { neon } from "@neondatabase/serverless";
import {
  ATTENDANCE_QUERY_TIMEOUT_MS,
  ATTENDANCE_SELECT,
  DEFAULT_ATTENDANCE_LIMIT,
} from "../app/db/attendance.mjs";
import { loadDatabaseUrl } from "./database-environment.mjs";

const orderIndex = "attendance_records_session_date_representative_idx";

function usesOrderIndex(node) {
  return node["Index Name"] === orderIndex ||
    (node.Plans ?? []).some(usesOrderIndex);
}

let report;
try {
  const databaseUrl = loadDatabaseUrl();
  if (!databaseUrl) {
    report = { status: "not_configured" };
  } else {
    const sql = neon(databaseUrl, {
      fetchOptions: { signal: AbortSignal.timeout(ATTENDANCE_QUERY_TIMEOUT_MS) },
    });
    const [[index], [row]] = await sql.transaction([
      sql`
        SELECT indisvalid AND indisready AS usable
        FROM pg_catalog.pg_index
        WHERE indexrelid = pg_catalog.to_regclass(${`public.${orderIndex}`})
          AND indrelid = pg_catalog.to_regclass('public.attendance_records')
      `,
      sql.query(
        `EXPLAIN (ANALYZE FALSE, FORMAT JSON) ${ATTENDANCE_SELECT}`,
        [DEFAULT_ATTENDANCE_LIMIT],
      ),
    ], { readOnly: true });
    const plan = row["QUERY PLAN"][0].Plan;
    report = {
      status: "ok",
      limit: DEFAULT_ATTENDANCE_LIMIT,
      orderIndexStatus: index ? (index.usable ? "available" : "unusable") : "missing",
      usesOrderIndex: usesOrderIndex(plan),
    };
  }
} catch (error) {
  report = { status: error?.code === "42P01" ? "migration_required" : "database_unavailable" };
}

process.stdout.write(`${JSON.stringify(report)}\n`);
if (report.status !== "ok") process.exitCode = 1;
