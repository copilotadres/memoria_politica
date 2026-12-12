import { neon } from "@neondatabase/serverless";
import { getDatabaseUrl } from "./database-url.mjs";

export const MAX_ATTENDANCE_LIMIT = 100;
export const DEFAULT_ATTENDANCE_LIMIT = 50;
export const ATTENDANCE_QUERY_TIMEOUT_MS = 15_000;

export const ATTENDANCE_SELECT = `
  SELECT representative, party, department, session_date::text AS date, status, source_id
  FROM public.attendance_records
  ORDER BY session_date DESC, representative ASC
  LIMIT $1
`;

/**
 * @typedef {{
 *   representative: string;
 *   party: string;
 *   department: string;
 *   date: string;
 *   status: string;
 *   source_id: string;
 * }} AttendanceRecord
 */

/**
 * @typedef {{ status: "invalid_limit" } | { status: "not_configured" } | {
 *   status: "ok";
 *   records: AttendanceRecord[];
 * }} AttendanceResult
 */

/**
 * @param {number} limit
 * @param {Record<string, string | undefined>} environment
 * @param {AbortSignal} [signal]
 * @returns {Promise<AttendanceResult>}
 */
export async function listAttendanceRecords(limit = DEFAULT_ATTENDANCE_LIMIT, environment = process.env, signal) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_ATTENDANCE_LIMIT) {
    return { status: "invalid_limit" };
  }

  const databaseUrl = getDatabaseUrl(environment);
  if (!databaseUrl) {
    return { status: "not_configured" };
  }

  const sql = neon(databaseUrl, { fetchOptions: { signal } });
  const records = await sql.query(ATTENDANCE_SELECT, [limit]);

  return { status: "ok", records };
}
