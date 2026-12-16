import { canonicalMetadata } from "@/app/production-origin";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { publishedProfiles } from "@/data/published-profiles.mjs";

export const metadata: Metadata = {
  ...canonicalMetadata("/perfiles"),
  title: "Perfiles públicos",
  description:
    "Directorio estático de representantes a la Cámara con fuente, licencia y adaptación documentadas.",
};

type ProfileFilters = { q: string; party: string; constituency: string };
type SearchParams = Promise<Partial<Record<keyof ProfileFilters | "page", string | string[]>>>;
const PAGE_SIZE = 20;
const MAX_PAGE = Math.floor(5000 / PAGE_SIZE) + 1;

function getSingleValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

const searchableProfiles = publishedProfiles.records.map((profile) => ({
  profile,
  searchText: normalizeSearchText(
    `${profile.name} ${profile.party} ${profile.constituency}`,
  ),
}));

const parties = new Set(publishedProfiles.records.map(({ party }) => party));
const constituencies = new Set(publishedProfiles.records.map(({ constituency }) => constituency));
const compareLabels = new Intl.Collator("es-CO").compare;
const partyOptions = [...parties].sort(compareLabels);
const constituencyOptions = [...constituencies].sort(compareLabels);

function findMatchingProfiles({ q, party, constituency }: ProfileFilters) {
  const searchTerms = normalizeSearchText(q).split(/\s+/).filter(Boolean);
  if (!party && !constituency && searchTerms.length === 0) return publishedProfiles.records;

  return searchableProfiles
    .filter(({ profile, searchText }) =>
      (!party || profile.party === party) &&
      (!constituency || profile.constituency === constituency) &&
      searchTerms.every((term) => searchText.includes(term)),
    )
    .map(({ profile }) => profile);
}

function buildProfilesHref({ q, party, constituency }: ProfileFilters, page: number) {
  const search = new URLSearchParams();
  if (q) search.set("q", q);
  if (party) search.set("party", party);
  if (constituency) search.set("constituency", constituency);
  if (page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return suffix ? `/perfiles?${suffix}` : "/perfiles";
}

export default function ProfilesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main
      id="contenido-principal"
      tabIndex={-1}
      className="site-main"
    >
      <header className="page-intro max-w-3xl">
        <p className="page-eyebrow">
          Directorio público
        </p>
        <h1 className="page-title text-balance">
          Perfiles públicos
        </h1>
        <p className="mt-6 text-lg leading-7 text-slate-700">
          Perfiles minimizados de representantes a la Cámara para el periodo 2026–2027,
          consultables localmente y sin llamadas a la fuente por visita. Busca por
          nombre, partido o circunscripción; este directorio no reemplaza la consulta
          de registros políticos.
        </p>
      </header>

      <section
        aria-labelledby="profile-provenance-title"
        className="mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 p-6"
      >
        <h2 id="profile-provenance-title" className="text-lg font-semibold text-slate-950">
          Fuente, licencia y adaptación
        </h2>
        <p className="mt-3 leading-7 text-slate-700">
          Cámara de Representantes, “REPRESENTANTES PERIODO 2026 - 2027” (
          <a
            className="font-semibold text-blue-700 underline underline-offset-4"
            href="https://www.datos.gov.co/d/5pt5-nxdp"
            target="_blank"
            rel="noreferrer"
          >
            ficha oficial 5pt5-nxdp
          </a>
          ). Consulta de los campos permitidos:{" "}
          <time dateTime={publishedProfiles.checkedAt.slice(0, 10)}>
            {publishedProfiles.checkedAt.slice(0, 10)}
          </time>
          ; actualización de registros reportada por el catálogo:{" "}
          <time dateTime={publishedProfiles.sourceUpdatedAt}>
            {publishedProfiles.sourceUpdatedAt}
          </time>
          . La licencia declarada es{" "}
          <a
            className="font-semibold text-blue-700 underline underline-offset-4"
            href={publishedProfiles.rights.licenseUrl}
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
          .
        </p>
        <p className="mt-3 leading-7 text-slate-700">
          Esta adaptación conserva nombre, partido o movimiento y circunscripción.
          De {publishedProfiles.sourceRowCount} filas originales se eliminaron{" "}
          {publishedProfiles.duplicateRowsRemoved} duplicados exactos. No se
          consultaron ni publicaron campos de contacto; tampoco se incorporó la
          comisión porque su mapeo se confunde con un campo etiquetado como oficina.
          Los valores del campo de partido o movimiento se muestran tal como los
          entrega la fuente; un valor publicado contiene una referencia legal y no se
          interpreta.
          La adaptación se comparte bajo CC BY-SA 4.0 o una licencia compatible.
        </p>
        <p className="mt-3">
          <Link
            href={{ pathname: "/fuentes", query: { q: publishedProfiles.sourceId } }}
            prefetch={false}
            className="font-semibold text-blue-700 underline underline-offset-4"
          >
            Ver la ficha de perfiles en el directorio de fuentes
          </Link>
        </p>
      </section>

      <Suspense
        fallback={
          <p role="status" className="mt-8 text-slate-700">
            Preparando el directorio.
          </p>
        }
      >
        <PublishedProfiles searchParams={searchParams} />
      </Suspense>

      <nav aria-label="Páginas relacionadas" className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
        <Link
          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4"
          href="/asistencia"
        >
          Consultar registros de asistencia
        </Link>
        <Link
          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4"
          href="/consulta"
        >
          Consultar registros
        </Link>
        <Link
          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4"
          href="/fuentes"
        >
          Revisar fuentes
        </Link>
        <Link
          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4"
          href="/metodo#perfiles"
        >
          Cómo leer los perfiles
        </Link>
      </nav>
    </main>
  );
}

async function PublishedProfiles({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawQuery = getSingleValue(params.q).trim();
  const query = rawQuery.slice(0, 120);
  const party = getSingleValue(params.party);
  const constituency = getSingleValue(params.constituency);
  const unavailableParty = party !== "" && !parties.has(party);
  const unavailableConstituency = constituency !== "" && !constituencies.has(constituency);
  const rawPage = getSingleValue(params.page);
  const invalidPage =
    rawPage !== "" &&
    (!/^\d+$/.test(rawPage) ||
      !Number.isSafeInteger(Number(rawPage)) ||
      Number(rawPage) < 1 ||
      Number(rawPage) > MAX_PAGE);
  const page = rawPage === "" || invalidPage ? 1 : Number(rawPage);
  const filterNames = ["q", "party", "constituency", "page"] as const;
  const repeatedFilters = filterNames.filter((name) => Array.isArray(params[name]));
  const filterError = repeatedFilters.length > 0
    ? { message: "Usa un solo valor para cada filtro.", fields: repeatedFilters }
    : rawQuery.length > 120
      ? { message: "La búsqueda admite hasta 120 caracteres.", fields: ["q"] }
      : unavailableParty
        ? { message: "El partido o movimiento seleccionado no está disponible.", fields: ["party"] }
        : unavailableConstituency
          ? { message: "La circunscripción seleccionada no está disponible.", fields: ["constituency"] }
          : invalidPage
            ? { message: `La página debe ser un entero entre 1 y ${MAX_PAGE}.`, fields: ["page"] }
            : undefined;

  function errorAttributes(field: keyof ProfileFilters) {
    return filterError?.fields.includes(field)
      ? { "aria-invalid": true, "aria-describedby": "profile-filter-error" }
      : undefined;
  }

  const filters = { q: query, party, constituency };
  const filterLabels = {
    q: "Palabras clave",
    party: "Partido o movimiento",
    constituency: "Circunscripción",
  } satisfies Record<keyof ProfileFilters, string>;
  const activeFilters = (Object.keys(filters) as (keyof ProfileFilters)[])
    .filter((field) => filters[field] !== "");
  const matchingProfiles = filterError ? [] : findMatchingProfiles(filters);
  const total = matchingProfiles.length;
  const offset = (page - 1) * PAGE_SIZE;
  const items = matchingProfiles.slice(offset, offset + PAGE_SIZE);
  const pageOutOfRange = offset >= total && total > 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const lastAvailablePage = Math.max(1, Math.min(totalPages, MAX_PAGE));
  const countLabel = total === 1 ? "perfil" : "perfiles";
  const publicCountLabel = total === 1 ? "perfil público" : "perfiles públicos";

  return (
    <>
      <form
        key={JSON.stringify(filters)}
        action="/perfiles"
        method="get"
        role="search"
        aria-label="Buscar perfiles públicos"
        className="mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <label htmlFor="profile-query" className="block font-semibold text-slate-950">
          Nombre o palabras clave
        </label>
        <input
          id="profile-query"
          name="q"
          type="search"
          maxLength={120}
          autoComplete="off"
          defaultValue={query}
          {...errorAttributes("q")}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-950"
        />
        <label htmlFor="profile-party" className="mt-4 block font-semibold text-slate-950">
          Partido o movimiento
        </label>
        <select
          id="profile-party"
          name="party"
          defaultValue={unavailableParty ? "" : party}
          {...errorAttributes("party")}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-950"
        >
          <option value="">Todos los partidos y movimientos</option>
          {partyOptions.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <label htmlFor="profile-constituency" className="mt-4 block font-semibold text-slate-950">
          Circunscripción
        </label>
        <select
          id="profile-constituency"
          name="constituency"
          defaultValue={unavailableConstituency ? "" : constituency}
          {...errorAttributes("constituency")}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-950"
        >
          <option value="">Todas las circunscripciones</option>
          {constituencyOptions.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <button
          type="submit"
          className="site-button mt-4"
        >
          Buscar perfiles
        </button>
        {(query || party || constituency || filterError) && (
          <Link
            className="ml-4 font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4"
            href="/perfiles"
          >
            {party || constituency || filterError ? "Limpiar filtros" : "Limpiar búsqueda"}
          </Link>
        )}
      </form>

      {filterError && (
        <p
          id="profile-filter-error"
          role="alert"
          className="mt-6 max-w-3xl rounded-lg border border-red-200 bg-red-50 p-4 text-red-950"
        >
          {filterError.message}
        </p>
      )}

      {!filterError && activeFilters.length > 0 && (
        <section aria-labelledby="profile-active-filters" className="mt-6 max-w-3xl">
          <h2 id="profile-active-filters" className="text-sm font-semibold text-slate-950">
            Filtros aplicados
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {activeFilters.map((field) => (
              <li key={field} className="max-w-full">
                <Link
                  href={buildProfilesHref({ ...filters, [field]: "" }, 1)}
                  prefetch={false}
                  className="inline-flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-blue-700 hover:bg-slate-100"
                >
                  <span className="sr-only">Quitar </span>
                  <span className="min-w-0 break-all">{filterLabels[field]} · {filters[field]}</span>
                  <span aria-hidden="true">×</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!filterError && (
        <p role="status" aria-live="polite" className="mt-6 max-w-3xl text-sm text-slate-700">
          {pageOutOfRange
            ? `No hay perfiles en la página ${page}; hay ${total} ${countLabel} en total.`
            : `${total} ${publicCountLabel}.`}
        </p>
      )}

      {!filterError && (pageOutOfRange ? (
        <p className="mt-4 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">
          Esa página está fuera del rango disponible.
        </p>
      ) : items.length === 0 ? (
        <p className="mt-4 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">
          No hay perfiles que coincidan con esta búsqueda.
        </p>
      ) : (
        <ul className="mt-4 max-w-3xl space-y-4">
          {items.map((profile) => (
            <li
              key={profile.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="mt-2 text-xl font-semibold text-slate-950">
                {profile.name}
              </h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-slate-950">
                    Partido o movimiento (según la fuente)
                  </dt>
                  <dd className="mt-1 leading-6 text-slate-700">{profile.party}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-950">Circunscripción</dt>
                  <dd className="mt-1 leading-6 text-slate-700">
                    {profile.constituency}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      ))}

      {!filterError && (total > PAGE_SIZE || pageOutOfRange) && (
        <nav
          aria-label="Paginación de perfiles"
          className="mt-8 flex flex-wrap gap-6"
        >
          {!pageOutOfRange && page > 2 && (
            <Link
              prefetch={false}
              className="font-semibold text-blue-700 underline underline-offset-4"
              href={buildProfilesHref(filters, 1)}
            >
              Primera página
            </Link>
          )}
          {page > 1 && (
            <Link
              prefetch={false}
              className="font-semibold text-blue-700 underline underline-offset-4"
              href={buildProfilesHref(
                filters,
                pageOutOfRange ? lastAvailablePage : page - 1,
              )}
            >
              {pageOutOfRange ? "Última página disponible" : "Página anterior"}
            </Link>
          )}
          {!pageOutOfRange && (
            <span aria-current="page">
              Página {page} de {totalPages}
            </span>
          )}
          {!pageOutOfRange && page < lastAvailablePage && (
            <Link
              prefetch={false}
              className="font-semibold text-blue-700 underline underline-offset-4"
              href={buildProfilesHref(filters, page + 1)}
            >
              Página siguiente
            </Link>
          )}
          {!pageOutOfRange && page < lastAvailablePage - 1 && (
            <Link
              prefetch={false}
              className="font-semibold text-blue-700 underline underline-offset-4"
              href={buildProfilesHref(filters, lastAvailablePage)}
            >
              Última página
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
