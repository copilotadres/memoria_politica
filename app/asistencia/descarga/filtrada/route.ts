import { attendanceResultFilters, searchAttendance, type AttendanceSearchParams } from "../../attendance-search";
import { attendanceCsvResponse } from "../csv-response";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  // The download includes every match, regardless of the list page.
  const params: AttendanceSearchParams = {};
  for (const filter of attendanceResultFilters) {
    const values = searchParams.getAll(filter);
    if (values.length > 0) params[filter] = values.length === 1 ? values[0] : values;
  }
  const { records, filterError } = searchAttendance(params);
  if (filterError) {
    return Response.json({ error: filterError.message }, { status: 400 });
  }

  return attendanceCsvResponse(records.map(({ record }) => record), "filtrada");
}
