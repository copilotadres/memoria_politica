import { publishedAttendance } from "@/data/published-attendance.mjs";
import { attendanceStatusLabels, formatAttendanceDate, isAttendanceDate } from "./attendance-utils.mjs";

export type AttendanceSearchParams = {
  q?: string | string[];
  status?: string | string[];
  date?: string | string[];
  from?: string | string[];
  to?: string | string[];
  department?: string | string[];
  party?: string | string[];
  page?: string | string[];
  sort?: string | string[];
};

type AttendanceFilter = keyof AttendanceSearchParams;
export const attendanceResultFilters = ["q", "status", "date", "from", "to", "department", "party", "sort"] as const;
const filterNames = [...attendanceResultFilters, "page"] as const;
type AttendanceFilterError = { message: string; fields: AttendanceFilter[] };

function getSingleValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const validStatuses = Object.keys(attendanceStatusLabels);

export const departments = new Set(
  publishedAttendance.records.map(({ department }) => department),
);
const compareLabels = new Intl.Collator("es-CO").compare;
export const departmentOptions = [...departments].sort(compareLabels);
export const parties = new Set(publishedAttendance.records.map(({ party }) => party));
export const partyOptions = [...parties].sort(compareLabels);

const searchableAttendance = publishedAttendance.records.map((record) => ({
  record,
  searchable: normalize(`${record.representative} ${record.party} ${record.department}`),
}));

const attendanceByDate = new Map<string, typeof searchableAttendance>();
for (const entry of searchableAttendance) {
  const { date } = entry.record;
  const group = attendanceByDate.get(date);
  if (group) {
    group.push(entry);
  } else {
    attendanceByDate.set(date, [entry]);
  }
}

export const publishedDates = new Set(attendanceByDate.keys());
const newestDates = [...publishedDates].sort().reverse();
export const dateOptions = newestDates.map((value) => ({
  value,
  label: formatAttendanceDate(value),
}));

const newestAttendance = newestDates.flatMap((date) => attendanceByDate.get(date) ?? []);

const publicationDates = [...publishedDates];
const publicationIsChronological = searchableAttendance.every(({ record }, index) =>
  index === 0 || searchableAttendance[index - 1].record.date <= record.date,
);

function selectCandidates(date: string, from: string, to: string, newestFirst: boolean) {
  const inRange = (value: string) => (!from || value >= from) && (!to || value <= to);

  // Records from the same date keep publication order in either sort mode.
  if (date) return { candidates: inRange(date) ? attendanceByDate.get(date) ?? [] : [] };

  const orderedRecords = newestFirst ? newestAttendance : searchableAttendance;
  if (!from && !to) return { candidates: orderedRecords };

  const dates = newestFirst ? newestDates : publicationDates;
  const matchingDates = dates.filter(inRange);
  if (matchingDates.length === 1) return { candidates: attendanceByDate.get(matchingDates[0]) ?? [] };
  if (matchingDates.length === dates.length) return { candidates: orderedRecords };

  // Older publications may have dates interleaved in their original order.
  const candidates = !newestFirst && !publicationIsChronological
    ? orderedRecords.filter(({ record }) => inRange(record.date))
    : matchingDates.flatMap((value) => attendanceByDate.get(value) ?? []);
  return { candidates, matchingDates };
}

function countStatuses(records: readonly (typeof searchableAttendance)[number][]) {
  const counts = new Map<string, number>();
  for (const { record } of records) {
    counts.set(record.status, (counts.get(record.status) ?? 0) + 1);
  }
  return counts;
}

const publishedStatusCounts = new Map<typeof searchableAttendance, ReadonlyMap<string, number>>();
const statusCountsByDate = new Map<string, ReadonlyMap<string, number>>();
for (const [date, records] of attendanceByDate) {
  const counts = countStatuses(records);
  publishedStatusCounts.set(records, counts);
  statusCountsByDate.set(date, counts);
}

function sumSessionStatusCounts(dates: Iterable<string>) {
  const counts = new Map<string, number>();
  for (const date of dates) {
    for (const [status, count] of statusCountsByDate.get(date) ?? []) {
      counts.set(status, (counts.get(status) ?? 0) + count);
    }
  }
  return counts;
}

const allStatusCounts = sumSessionStatusCounts(publishedDates);
publishedStatusCounts.set(searchableAttendance, allStatusCounts);
publishedStatusCounts.set(newestAttendance, allStatusCounts);

export function attendanceStatusCounts(
  records: typeof searchableAttendance,
  completeSessionDates?: readonly string[],
): ReadonlyMap<string, number> {
  return completeSessionDates
    ? sumSessionStatusCounts(completeSessionDates)
    : publishedStatusCounts.get(records) ?? countStatuses(records);
}

export function searchAttendance(params: AttendanceSearchParams) {
  const rawQuery = getSingleValue(params.q).trim();
  const query = rawQuery.slice(0, 120);
  const status = getSingleValue(params.status);
  const date = getSingleValue(params.date).trim();
  const from = getSingleValue(params.from).trim();
  const to = getSingleValue(params.to).trim();
  const department = getSingleValue(params.department);
  const party = getSingleValue(params.party);
  const sort = getSingleValue(params.sort);
  const pageValue = getSingleValue(params.page);
  const requestedPage = pageValue === "" ? 1 : Number(pageValue);
  const repeatedFilters = filterNames.filter((name) => Array.isArray(params[name]));
  const invalidRangeDates = (["from", "to"] as const).filter((name) => {
    const value = name === "from" ? from : to;
    return value !== "" && !isAttendanceDate(value);
  });

  const validDate = date !== "" && isAttendanceDate(date);
  let filterError: AttendanceFilterError | undefined;
  if (repeatedFilters.length > 0) {
    filterError = { message: "Usa un solo valor para cada filtro.", fields: repeatedFilters };
  } else if (rawQuery.length > 120) {
    filterError = { message: "La búsqueda admite hasta 120 caracteres.", fields: ["q"] };
  } else if (status && !validStatuses.includes(status)) {
    filterError = { message: "El estado seleccionado no está disponible.", fields: ["status"] };
  } else if (department && !departments.has(department)) {
    filterError = { message: "El departamento o circunscripción seleccionado no está disponible.", fields: ["department"] };
  } else if (party && !parties.has(party)) {
    filterError = { message: "El partido seleccionado no está disponible.", fields: ["party"] };
  } else if (sort && sort !== "reciente") {
    filterError = { message: "El orden seleccionado no está disponible.", fields: ["sort"] };
  } else if (date && !validDate) {
    filterError = { message: "Ingresa una fecha válida en el formato AAAA-MM-DD.", fields: ["date"] };
  } else if (invalidRangeDates.length > 0) {
    filterError = { message: "Ingresa fechas válidas para el intervalo.", fields: invalidRangeDates };
  } else if (from && to && from > to) {
    filterError = { message: "La fecha inicial no puede ser posterior a la fecha final.", fields: ["from", "to"] };
  } else if (
    !Number.isSafeInteger(requestedPage) ||
    (pageValue !== "" && !/^[1-9]\d*$/.test(pageValue))
  ) {
    filterError = { message: "Ingresa un número de página válido.", fields: ["page"] };
  }

  const normalizedQuery = normalize(query);
  const terms = normalizedQuery ? normalizedQuery.split(/\s+/) : [];
  const { candidates, matchingDates } = filterError
    ? { candidates: [], matchingDates: undefined }
    : selectCandidates(date, from, to, sort === "reciente");
  const hasAdditionalFilters = status || department || party || terms.length > 0;
  const records = !hasAdditionalFilters ? candidates : candidates.filter(({ record, searchable }) =>
    (!status || record.status === status) &&
    (!department || record.department === department) &&
    (!party || record.party === party) &&
    terms.every((term) => searchable.includes(term)),
  );
  const firstDate = candidates[0]?.record.date;
  const wholeSessionDate = !query && !hasAdditionalFilters && firstDate &&
    candidates === attendanceByDate.get(firstDate) ? firstDate : undefined;
  const completeSessionDates = hasAdditionalFilters ? undefined : matchingDates;
  return { query, status, date, from, to, department, party, sort, pageValue, requestedPage, validDate, filterError, records, wholeSessionDate, completeSessionDates };
}
