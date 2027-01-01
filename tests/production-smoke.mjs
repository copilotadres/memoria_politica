import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { attendanceStatusLabels, slugifyRepresentative } from "../app/asistencia/attendance-utils.mjs";
import { formatAttendanceCsv } from "../app/asistencia/attendance-csv.mjs";
import { publishedAttendance } from "../data/published-attendance.mjs";
import { publishedProfiles } from "../data/published-profiles.mjs";

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "0"],
  { stdio: ["ignore", "pipe", "inherit"] },
);

const origin = new Promise((resolve, reject) => {
  let output = "";
  server.stdout.setEncoding("utf8");
  server.stdout.on("data", (chunk) => {
    process.stdout.write(chunk);
    output += chunk;
    const match = output.match(/Local:\s+(http:\/\/127\.0\.0\.1:\d+)\s/);
    if (match) resolve(match[1]);
  });
  server.once("error", reject);
  server.once("exit", (code) => reject(new Error(`El servidor terminó con código ${code}.`)));
});

try {
  const base = await Promise.race([
    origin,
    delay(15_000, null, { ref: false }).then(() => {
      throw new Error("El servidor de producción no inició en 15 segundos.");
    }),
  ]);
  const request = (path) => fetch(new URL(path, base), { signal: AbortSignal.timeout(15_000) });
  const home = await request("/");
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.match(homeHtml, /La política se entiende mejor cuando puedes seguir la fuente/);
  assert.match(homeHtml, /Periodismo e investigación/);
  assert.match(homeHtml, /Estudiantes y docentes/);
  assert.match(homeHtml, /Ciudadanía y veeduría/);
  const mainNavigation = homeHtml.match(/<nav\b[^>]*aria-label="Navegación principal"[^>]*>(.*?)<\/nav>/s)?.[1];
  const homeContent = homeHtml.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1];
  const footer = homeHtml.match(/<footer\b[^>]*>(.*?)<\/footer>/s)?.[1];
  assert.ok(mainNavigation);
  assert.ok(homeContent);
  assert.ok(footer);
  for (const path of ["/consulta", "/perfiles", "/asistencia", "/fuentes"]) {
    assert.ok(mainNavigation.includes(`href="${path}"`), `Falta ${path} en la navegación principal`);
    assert.ok(homeContent.includes(`href="${path}"`), `Falta ${path} en la portada`);
    assert.ok(footer.includes(`href="${path}"`), `Falta ${path} en el pie de página`);
  }
  assert.ok(homeContent.includes(`href="/fuentes?q=${publishedAttendance.sourceId}"`));
  assert.ok(homeHtml.includes("No es un canal oficial"));

  const attendanceDirectory = await request("/asistencia");
  assert.equal(attendanceDirectory.status, 200);
  const attendanceDirectoryHtml = await attendanceDirectory.text();
  assert.ok(attendanceDirectoryHtml.includes('href="/perfiles"'));
  assert.ok(attendanceDirectoryHtml.includes('href="/fuentes?q=48i3-vuny"'));
  assert.ok(attendanceDirectoryHtml.includes('href="/metodo#asistencia"'));
  const methodHtml = await (await request("/metodo")).text();
  for (const anchor of ["perfiles", "asistencia"]) {
    assert.ok(methodHtml.includes(`id="${anchor}"`), `Falta el ancla #${anchor} en /metodo`);
  }
  assert.ok((await (await request("/perfiles")).text()).includes('href="/metodo#perfiles"'));
  assert.ok((await (await request("/consulta")).text()).includes('href="/metodo"'));
  const fullDownloadLink = /href="([^"]+)"[^>]*>Descargar todos los registros \(CSV\)<\/a>/;
  const fullDownloadHref = attendanceDirectoryHtml.match(fullDownloadLink)?.[1];
  assert.equal(fullDownloadHref, "/asistencia/descarga");
  const jsonDownloadLink = /href="([^"]+)"[^>]*>Descargar todos los registros \(JSON\)<\/a>/;
  const jsonPath = attendanceDirectoryHtml.match(jsonDownloadLink)?.[1];
  assert.equal(jsonPath, "/asistencia/datos.json");

  const secondAttendancePage = await request("/asistencia?page=2");
  assert.equal(secondAttendancePage.status, 200);
  const secondAttendanceHtml = (await secondAttendancePage.text()).replace(/<!--.*?-->/g, "");
  assert.match(secondAttendanceHtml, /<span aria-current="page">Página 2 de \d+<\/span>/);
  assert.equal(secondAttendanceHtml.match(fullDownloadLink)?.[1], fullDownloadHref);
  assert.equal(secondAttendanceHtml.match(jsonDownloadLink)?.[1], jsonPath);

  function checkAttendanceStatusCounts(html, records) {
    const summary = html.match(/<section aria-labelledby="attendance-status-counts"[\s\S]*?<\/section>/)?.[0];
    assert.ok(summary);
    const counts = [...summary.matchAll(/<dd[^>]*>(\d+)<\/dd>/g)].map((match) => Number(match[1]));
    assert.deepEqual(counts, Object.keys(attendanceStatusLabels).map(
      (status) => records.filter((record) => record.status === status).length,
    ));
  }

  checkAttendanceStatusCounts(attendanceDirectoryHtml, publishedAttendance.records);
  const newestAttendance = await request("/asistencia?sort=reciente");
  assert.equal(newestAttendance.status, 200);
  const newestAttendanceHtml = await newestAttendance.text();
  checkAttendanceStatusCounts(newestAttendanceHtml, publishedAttendance.records);

  const sourceMatch = await request("/fuentes?q=48i3-vuny");
  assert.equal(sourceMatch.status, 200);
  assert.match(await sourceMatch.text(), /id="asistencia-title"/);

  const statusPage = await request("/estado");
  assert.equal(statusPage.status, 200);
  const statusHtml = (await statusPage.text()).replace(/<!--.*?-->/g, "");
  const availableSources = statusHtml.match(
    /<section aria-labelledby="available-title"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(availableSources);
  const publishedDates = [...new Set(publishedAttendance.records.map(({ date }) => date))].sort();
  const expectedBounds = [...new Set([publishedDates[0], publishedDates.at(-1)])].filter(Boolean);
  const checkedDates = [publishedAttendance.checkedAt, publishedProfiles.checkedAt].map((value) => value.slice(0, 10));
  assert.deepEqual(
    [...availableSources.matchAll(/<time dateTime="([^"]+)"/g)].map(([, date]) => date),
    [...expectedBounds, ...checkedDates],
  );
  assert.deepEqual(
    [...availableSources.matchAll(/Fuente consultada el\s+<a\b[^>]*>\s*<time dateTime="([^"]+)"/g)].map(([, date]) => date),
    checkedDates,
  );
  for (const [sourceId, checkedDate, cardId] of [
    [publishedAttendance.sourceId, checkedDates[0], "asistencia-title"],
    [publishedProfiles.sourceId, checkedDates[1], "representantes-title"],
  ]) {
    const sourceHref = `/fuentes?q=${sourceId}`;
    assert.match(
      availableSources,
      new RegExp(`<a [^>]*href="${sourceHref.replace("?", "\\?")}"[^>]*>\\s*<time dateTime="${checkedDate}">`),
    );
    const sourceResponse = await request(sourceHref);
    assert.equal(sourceResponse.status, 200);
    assert.match(await sourceResponse.text(), new RegExp(`id="${cardId}"`));
  }
  const formatCount = new Intl.NumberFormat("es-CO");
  for (const [path, count, label] of [
    ["/asistencia", publishedAttendance.records.length, "registros de asistencia a sesiones plenarias"],
    ["/perfiles", publishedProfiles.records.length, "perfiles minimizados"],
  ]) {
    assert.ok(availableSources.includes(`href="${path}">${formatCount.format(count)} ${label}</a>`));
  }
  const pendingSources = statusHtml.match(
    /<section aria-labelledby="pending-title"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(pendingSources);

  for (const [id, card, keywords, linkText, reviewReason, statusMessage] of [
    ["mv2e-prx5", "divipole", "registraduria coordenadas", "puestos de votación de Divipole",
      /ocho filas con coordenadas fuera de\s+los rangos geográficos válidos/, /No se han importado ni publicado filas/],
    ["sjwx-dr6n", "senadores", "senado comisiones", "directorio de senadores",
      /La revisión de calidad y privacidad no ha sido aprobada/, /No se han importado ni publicado perfiles/],
  ]) {
    const statusLink = pendingSources.match(new RegExp(`href="([^"]+)">\\s*${linkText}\\s*</a>`))?.[1];
    assert.equal(statusLink, `/fuentes?q=${id}`);
    for (const href of [statusLink, `/fuentes?${new URLSearchParams({ q: keywords })}`]) {
      const response = await request(href);
      assert.equal(response.status, 200);
      const html = (await response.text()).replace(/<!--.*?-->/g, "");
      const sourceCard = html.match(new RegExp(`<section aria-labelledby="${card}-title"[\\s\\S]*?</section>`))?.[0];
      assert.ok(sourceCard, href);
      assert.match(sourceCard, reviewReason);
      assert.match(sourceCard, statusMessage);
      assert.ok(sourceCard.includes(`href="https://www.datos.gov.co/d/${id}"`));
      assert.ok(sourceCard.includes(`href="https://www.datos.gov.co/resource/${id}.json"`));
      assert.match(html, /Se encontraron 1 de 5 fuentes\./);
    }
  }

  for (const [params, error] of [
    [new URLSearchParams([["q", "48i3-vuny"], ["q", "5pt5-nxdp"]]), "Usa un solo valor para la búsqueda."],
    [new URLSearchParams({ q: "48i3-vuny ".repeat(12) + "x" }), "La búsqueda admite hasta 120 caracteres."],
  ]) {
    const response = await request(`/fuentes?${params}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes(error));
    assert.match(html, /aria-describedby="source-query-error"/);
    assert.match(html, /Limpiar búsqueda/);
    assert.doesNotMatch(html, /id="asistencia-title"|No hay fuentes que coincidan/);
  }

  const attendanceSearchToken = publishedAttendance.records[0].representative.split(/\s+/)[0];
  const overlongAttendanceSearch = new URLSearchParams({
    q: Array(150).fill(attendanceSearchToken).join(" "),
  });
  const invalidAttendanceSearch = await request(`/asistencia?${overlongAttendanceSearch}`);
  assert.equal(invalidAttendanceSearch.status, 200);
  const invalidAttendanceSearchHtml = await invalidAttendanceSearch.text();
  assert.match(invalidAttendanceSearchHtml, /La búsqueda admite hasta 120 caracteres/);
  assert.doesNotMatch(invalidAttendanceSearchHtml, /Abrir detalle/);
  assertAttendanceErrors(invalidAttendanceSearchHtml, ["q"]);

  function assertAttendanceErrors(html, invalidFields) {
    assert.match(html, /<p[^>]*id="attendance-filter-error"[^>]*role="alert"/);
    for (const field of ["q", "date", "status", "department", "party", "sort", "from", "to"]) {
      const control = html.match(new RegExp(`<(?:input|select)[^>]*name="${field}"[^>]*>`))?.[0];
      assert.ok(control, field);
      assert.equal(control.includes('aria-invalid="true"'), invalidFields.includes(field), field);
      assert.equal(control.includes('aria-describedby="attendance-filter-error"'), invalidFields.includes(field), field);
    }
  }

  for (const [parameters, invalidFields] of [
    ["from=2026-01-01&from=2026-02-01", ["from"]],
    ["from=2026-12-01&to=2026-01-01", ["from", "to"]],
    ["status=inexistente", ["status"]],
    ["page=0", []],
  ]) {
    const response = await request(`/asistencia?${parameters}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assertAttendanceErrors(html, invalidFields);
    if (invalidFields.includes("from")) assert.match(html, /<details open=""/);
  }

  const noMatchAttendancePage = await request(
    "/asistencia?q=zzzzzzzzzzzzzzzzzzzzzzzzzzzz&page=2",
  );
  assert.equal(noMatchAttendancePage.status, 200);
  const noMatchAttendancePageHtml = await noMatchAttendancePage.text();
  assert.match(noMatchAttendancePageHtml, /No hay registros que coincidan con estos filtros\./);
  assert.doesNotMatch(noMatchAttendancePageHtml, /No hay registros en la página 2/);

  const profiles = await request("/perfiles");
  assert.equal(profiles.status, 200);
  const profilesHtml = await profiles.text();
  assert.match(profilesHtml, /181 perfiles públicos/);
  assert.match(profilesHtml, /Aída Marina Quilcué Vivas/);
  assert.match(profilesHtml, /5pt5-nxdp/);
  assert.match(profilesHtml, /2026-11-11/);
  assert.match(profilesHtml, /CC BY-SA 4\.0/);
  assert.doesNotMatch(profilesHtml, /id="profile-active-filters"/);
  const profileProvenance = profilesHtml.match(
    /<section aria-labelledby="profile-provenance-title"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(profileProvenance);
  const profileSourceHref = profileProvenance.match(
    /href="([^"]+)">Ver la ficha de perfiles en el directorio de fuentes<\/a>/,
  )?.[1];
  assert.equal(profileSourceHref, `/fuentes?q=${publishedProfiles.sourceId}`);

  const profileSource = await request(profileSourceHref);
  assert.equal(profileSource.status, 200);
  const profileSourceCard = (await profileSource.text()).match(
    /<section aria-labelledby="representantes-title"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(profileSourceCard);
  assert.match(profileSourceCard, /href="\/perfiles">Consultar los perfiles<\/a>/);

  const normalizedProfilesHtml = profilesHtml.replace(/<!--.*?-->/g, "");
  assert.match(normalizedProfilesHtml, /<span aria-current="page">\s*Página 1 de 10\s*<\/span>/);
  assert.match(normalizedProfilesHtml, /href="\/perfiles\?page=10">\s*Última página\s*<\/a>/);

  const secondProfilePage = await request("/perfiles?page=2");
  assert.equal(secondProfilePage.status, 200);
  const secondProfilePageHtml = (await secondProfilePage.text()).replace(/<!--.*?-->/g, "");
  assert.match(secondProfilePageHtml, /<span aria-current="page">\s*Página 2 de 10\s*<\/span>/);
  assert.doesNotMatch(secondProfilePageHtml, /Primera página\s*<\/a>/);

  const filteredProfiles = await request("/perfiles?q=pacto");
  assert.equal(filteredProfiles.status, 200);
  const filteredProfilesHtml = (await filteredProfiles.text()).replace(/<!--.*?-->/g, "");
  assert.match(filteredProfilesHtml, /href="\/perfiles\?q=pacto&amp;page=3">\s*Última página\s*<\/a>/);

  const lastFilteredProfiles = await request("/perfiles?q=pacto&page=3");
  assert.equal(lastFilteredProfiles.status, 200);
  const lastFilteredProfilesHtml = (await lastFilteredProfiles.text()).replace(/<!--.*?-->/g, "");
  assert.match(lastFilteredProfilesHtml, /<span aria-current="page">\s*Página 3 de 3\s*<\/span>/);
  assert.match(lastFilteredProfilesHtml, /href="\/perfiles\?q=pacto">\s*Primera página\s*<\/a>/);
  assert.doesNotMatch(lastFilteredProfilesHtml, /(?:Página siguiente|Última página)\s*<\/a>/);

  const partyFilter = new URLSearchParams({ q: "pacto", party: "Partido Pacto Histórico" });
  const partyProfiles = await request(`/perfiles?${partyFilter}`);
  assert.equal(partyProfiles.status, 200);
  const partyProfilesHtml = (await partyProfiles.text()).replace(/<!--.*?-->/g, "");
  assert.match(partyProfilesHtml, /33 perfiles públicos\./);
  assert.match(partyProfilesHtml, /<option[^>]*selected=""[^>]*>Partido Pacto Histórico<\/option>/);
  assert.ok(partyProfilesHtml.includes(`href="/perfiles?${partyFilter.toString().replaceAll("&", "&amp;")}&amp;page=2"`));
  assert.match(partyProfilesHtml, /href="\/perfiles">Limpiar filtros<\/a>/);

  const noPartyMatch = await request(`/perfiles?${new URLSearchParams({ party: "Partido Pacto Histórico", q: "quilcue inexistente" })}`);
  assert.equal(noPartyMatch.status, 200);
  assert.match(await noPartyMatch.text(), /No hay perfiles que coincidan/);

  for (const params of ["party=inexistente", "party=uno&party=dos"]) {
    const invalidParty = await request(`/perfiles?${params}`);
    assert.equal(invalidParty.status, 200);
    const invalidPartyHtml = await invalidParty.text();
    const partyControl = invalidPartyHtml.match(/<select[^>]*id="profile-party"[^>]*>/)?.[0];
    assert.ok(partyControl?.includes('aria-invalid="true"'));
    assert.ok(partyControl?.includes('aria-describedby="profile-filter-error"'));
    assert.doesNotMatch(invalidPartyHtml, /Aída Marina Quilcué Vivas/);
  }

  const profileSearch = new URLSearchParams({ q: "aida marina quilcue vivas" });
  const singleProfileMatch = await request(`/perfiles?${profileSearch}`);
  assert.equal(singleProfileMatch.status, 200);
  assert.match(await singleProfileMatch.text(), /1 perfil público\./);

  const bogotaSearch = new URLSearchParams({ constituency: "BOGOTÁ" });
  const bogotaProfiles = await request(`/perfiles?${bogotaSearch}`);
  assert.equal(bogotaProfiles.status, 200);
  const bogotaHtml = (await bogotaProfiles.text()).replace(/<!--.*?-->/g, "");
  assert.match(bogotaHtml, /18 perfiles públicos\./);
  assert.match(bogotaHtml, /<option[^>]*selected=""[^>]*>BOGOTÁ<\/option>/);
  assert.doesNotMatch(bogotaHtml, /Aída Marina Quilcué Vivas/);

  const combinedFilters = new URLSearchParams(partyFilter);
  combinedFilters.set("constituency", "BOGOTÁ");
  const expectedCombinedCount = publishedProfiles.records.filter(
    ({ party, constituency }) => party === combinedFilters.get("party") && constituency === "BOGOTÁ",
  ).length;
  const combinedProfiles = await request(`/perfiles?${combinedFilters}&page=2`);
  assert.equal(combinedProfiles.status, 200);
  const combinedHtml = await combinedProfiles.text();
  assert.ok(combinedHtml.includes(`hay ${expectedCombinedCount} perfiles en total.`));
  assert.ok(combinedHtml.includes(`href="/perfiles?${combinedFilters.toString().replaceAll("&", "&amp;")}">Última página disponible</a>`));

  const activeProfileFilters = combinedHtml.match(
    /<section aria-labelledby="profile-active-filters"[\s\S]*?<\/section>/,
  )?.[0];
  assert.ok(activeProfileFilters);
  const removalLinks = [...activeProfileFilters.matchAll(/<a[^>]*href="([^"]+)"[^>]*>/g)]
    .map(([, href]) => href.replaceAll("&amp;", "&"));
  assert.deepEqual(removalLinks, ["q", "party", "constituency"].map((field) => {
    const remainingFilters = new URLSearchParams(combinedFilters);
    remainingFilters.delete(field);
    return `/perfiles?${remainingFilters}`;
  }));
  assert.equal([...activeProfileFilters.matchAll(/<span class="sr-only">Quitar <\/span>/g)].length, 3);
  const withoutConstituency = await request(removalLinks[2]);
  assert.equal(withoutConstituency.status, 200);
  const withoutConstituencyHtml = (await withoutConstituency.text()).replace(/<!--.*?-->/g, "");
  assert.match(withoutConstituencyHtml, /<span aria-current="page">\s*Página 1 de 2\s*<\/span>/);
  assert.match(withoutConstituencyHtml, /33 perfiles públicos\./);

  for (const params of ["constituency=inexistente", "constituency=uno&constituency=dos"]) {
    const invalidConstituency = await request(`/perfiles?${params}`);
    assert.equal(invalidConstituency.status, 200);
    const html = await invalidConstituency.text();
    const control = html.match(/<select[^>]*id="profile-constituency"[^>]*>/)?.[0];
    assert.ok(control?.includes('aria-invalid="true"'));
    assert.ok(control?.includes('aria-describedby="profile-filter-error"'));
    assert.doesNotMatch(html, /id="profile-active-filters"/);
    assert.doesNotMatch(html, /Aída Marina Quilcué Vivas/);
  }

  const sampleProfile = publishedProfiles.records[0];
  const reorderedKeywords = new URLSearchParams({
    q: `${sampleProfile.party.split(/\s+/)[0]} ${sampleProfile.name.split(/\s+/).slice(-1)[0]}`,
  });
  const keywordProfileMatch = await request(`/perfiles?${reorderedKeywords}`);
  assert.equal(keywordProfileMatch.status, 200);
  assert.ok((await keywordProfileMatch.text()).includes(sampleProfile.name));

  for (const [invalidPath, errorMessage, invalidSearchField] of [
    ["/perfiles?q=uno&q=dos", /Usa un solo valor para cada filtro\./, true],
    ["/perfiles?page=1&page=2", /Usa un solo valor para cada filtro\./, false],
    [`/perfiles?q=${"a".repeat(121)}`, /La búsqueda admite hasta 120 caracteres\./, true],
  ]) {
    const invalidProfiles = await request(invalidPath);
    assert.equal(invalidProfiles.status, 200, invalidPath);
    const invalidProfilesHtml = await invalidProfiles.text();
    assert.match(invalidProfilesHtml, errorMessage);
    assert.match(invalidProfilesHtml, /<p[^>]*id="profile-filter-error"[^>]*role="alert"/);
    const searchField = invalidProfilesHtml.match(/<input[^>]*id="profile-query"[^>]*>/)?.[0];
    assert.ok(searchField);
    assert.equal(searchField.includes('aria-invalid="true"'), invalidSearchField);
    assert.equal(searchField.includes('aria-describedby="profile-filter-error"'), invalidSearchField);
    assert.match(invalidProfilesHtml, /Limpiar filtros/);
    assert.doesNotMatch(invalidProfilesHtml, /Aída Marina Quilcué Vivas/);
  }

  const outOfRangeProfiles = await request(`/perfiles?${profileSearch}&page=2`);
  assert.equal(outOfRangeProfiles.status, 200);
  const outOfRangeProfilesHtml = await outOfRangeProfiles.text();
  assert.match(outOfRangeProfilesHtml, /hay 1 perfil en total\./);
  assert.match(outOfRangeProfilesHtml, /Última página disponible/);
  assert.ok(outOfRangeProfilesHtml.includes(`href="/perfiles?${profileSearch}"`));
  const outOfRangePagination = outOfRangeProfilesHtml.replace(/<!--.*?-->/g, "").match(
    /<nav aria-label="Paginación de perfiles"[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(outOfRangePagination);
  assert.doesNotMatch(outOfRangePagination, /aria-current="page"/);

  const query = await request("/consulta");
  assert.equal(query.status, 200);
  const queryHtml = await query.text();
  assert.match(queryHtml, /Todavía no hay registros aprobados disponibles para consulta general/);
  assert.ok(queryHtml.includes('href="/perfiles"'));
  assert.ok(queryHtml.includes('href="/asistencia"'));

  const invalidQueryFilters = await request("/consulta?q=uno&q=dos");
  assert.equal(invalidQueryFilters.status, 200);
  const invalidQueryFiltersHtml = await invalidQueryFilters.text();
  assert.match(invalidQueryFiltersHtml, /Usa un solo valor para cada filtro\./);
  assert.match(invalidQueryFiltersHtml, /No se pudieron aplicar los filtros\./);
  assert.ok(invalidQueryFiltersHtml.includes('href="/consulta">Limpiar todos los filtros</a>'));
  assert.doesNotMatch(invalidQueryFiltersHtml, /Sin filtros activos\./);

  for (const [parameters, errorMessage, invalidFields] of [
    ["q=uno&q=dos", "Usa un solo valor", ["record-query"]],
    ["type=no-publicado", "El tipo seleccionado no está disponible", ["record-type"]],
    ["type=uno&type=dos", "Usa un solo valor", ["record-type"]],
    ["fromDate=2026-02-30", "Introduce fechas válidas", ["record-from-date"]],
    ["fromDate=2026-12-31&throughDate=2026-01-01", "La fecha inicial no puede ser posterior", ["record-from-date", "record-through-date"]],
    ["page=0", "La página debe ser un entero", []],
    ["page=1&page=2", "Usa un solo valor", []],
  ]) {
    const response = parameters === "q=uno&q=dos" ? undefined : await request(`/consulta?${parameters}`);
    if (response) assert.equal(response.status, 200);
    const html = response ? await response.text() : invalidQueryFiltersHtml;
    assert.match(html, /<p[^>]*id="record-filter-error"[^>]*role="alert"/);
    assert.ok(html.includes(errorMessage), parameters);
    for (const field of ["record-query", "record-type", "record-from-date", "record-through-date"]) {
      const control = html.match(new RegExp(`<(?:input|select)[^>]*id="${field}"[^>]*>`))?.[0];
      assert.ok(control, field);
      assert.equal(control.includes('aria-describedby="record-filter-error"'), invalidFields.includes(field), parameters);
      assert.equal(control.includes('aria-invalid="true"'), invalidFields.includes(field), parameters);
    }
  }

  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert.match(robotsText, /^User-Agent: \*$/im);
  assert.match(robotsText, /^Allow: \/$/im);

  const sitemap = await request("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  const sitemapXml = await sitemap.text();
  assert.match(sitemapXml, /<urlset\b/);
  const locations = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);

  const hostname = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const productionOrigin = hostname ? `https://${hostname}` : undefined;
  if (productionOrigin) {
    assert.ok(robotsText.includes(`Sitemap: ${productionOrigin}/sitemap.xml`));
    const expectedPaths = ["/", "/asistencia", "/asistencia/sesiones", "/consulta", "/estado", "/fuentes", "/metodo", "/perfiles"];
    assert.deepEqual(locations.map((url) => new URL(url).pathname).sort(), expectedPaths.sort());
    for (const url of locations) {
      const path = new URL(url).pathname;
      assert.equal(url, productionOrigin + path);
      const page = await request(path + "?q=prueba&page=2");
      assert.equal(page.status, 200, path);
      assert.ok((await page.text()).includes(`rel="canonical" href="${url}"`), path);
    }
  } else {
    assert.doesNotMatch(robotsText, /^Sitemap:/im);
    assert.deepEqual(locations, []);
  }

  const summary = await request("/asistencia/sesiones");
  assert.equal(summary.status, 200);
  const summaryHtml = await summary.text();

  async function checkCsv(path, filename, records) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-type"), "text/csv; charset=utf-8");
    assert.equal(response.headers.get("content-disposition"), `attachment; filename="${filename}"`);
    assert.match(response.headers.get("link") ?? "", /rel="via".*rel="license"/);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.ok(bytes.equals(Buffer.from(formatAttendanceCsv(records))), `CSV inesperado en ${path}`);
  }

  const { sourceId, records } = publishedAttendance;
  await checkCsv(fullDownloadHref, `asistencia-${sourceId}.csv`, records);
  const newestPublishedRows = [...records].sort((a, b) => b.date.localeCompare(a.date));
  const newestDetailPaths = [...newestAttendanceHtml.matchAll(/href="(\/asistencia\/[^/?"]+\/\d{4}-\d{2}-\d{2})\?/g)]
    .map(([, path]) => path);
  assert.deepEqual(newestDetailPaths, newestPublishedRows.slice(0, 20).map(({ representative, date }) =>
    `/asistencia/${slugifyRepresentative(representative)}/${date}`,
  ));
  const newestDownloadHref = newestAttendanceHtml.match(
    /href="([^"]+)"[^>]*>Descargar resultados filtrados \(CSV\)<\/a>/,
  )?.[1];
  assert.equal(newestDownloadHref, "/asistencia/descarga/filtrada?sort=reciente");
  await checkCsv(newestDownloadHref, `asistencia-${sourceId}-filtrada.csv`, newestPublishedRows);

  if (records.length > 0) assert.ok(summaryHtml.includes(`href="${jsonPath}"`));
  const json = await request(jsonPath);
  assert.equal(json.status, 200);
  assert.match(json.headers.get("content-type") ?? "", /^application\/json/);
  assert.equal(json.headers.get("content-disposition"), `attachment; filename="asistencia-${sourceId}.json"`);
  const publication = await json.json();
  assert.equal(publication.source.id, sourceId);
  assert.equal(publication.source.publisher, "Cámara de Representantes");
  assert.equal(publication.source.catalogUrl, `https://www.datos.gov.co/d/${sourceId}`);
  assert.deepEqual(publication.license, publishedAttendance.rights);
  assert.equal(publication.checkedAt, publishedAttendance.checkedAt);
  assert.deepEqual(publication.records, records);

  for (const date of new Set(records.map((record) => record.date))) {
    const path = `/asistencia/descarga/${date}`;
    assert.ok(summaryHtml.includes(`href="${path}"`), `Falta el enlace a ${path}`);
    await checkCsv(path, `asistencia-${sourceId}-${date}.csv`, records.filter((record) => record.date === date));
  }

  if (records.length > 0) {
    const { date, status, representative } = records[0];
    const slug = slugifyRepresentative(representative);
    const detail = await request(`/asistencia/${slug}/${date}?regreso=status%3D${status}`);
    assert.equal(detail.status, 200);
    const detailHtml = await detail.text();
    assert.match(detailHtml, /<title>Asistencia de .+ · \d{4}-\d{2}-\d{2} \| Memoria Política<\/title>/);
    assert.ok(detailHtml.includes("Volver a los resultados"));
    assert.ok(detailHtml.includes('href="/metodo#asistencia"'));
    const related = records.filter((record) =>
      record.representative === representative &&
      record.department === records[0].department &&
      record.date !== date,
    );
    for (const { date: relatedDate } of related) {
      assert.ok(detailHtml.includes(`href="/asistencia/${slug}/${relatedDate}?`));
    }
    const canonical = detailHtml.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(canonical, productionOrigin ? `${productionOrigin}/asistencia/${slug}/${date}` : undefined);
    const filtered = new URLSearchParams({ date, status });
    const sessionList = await request(`/asistencia?date=${date}`);
    assert.equal(sessionList.status, 200);
    assert.match(
      await sessionList.text(),
      new RegExp(`href="/asistencia/descarga/${date}"[^>]*>Descargar sesión completa \\(CSV\\)</a>`),
    );
    const sessionPages = Math.ceil(records.filter((record) => record.date === date).length / 20);
    if (sessionPages > 2) {
      const first = await request(`/asistencia?date=${date}&sort=reciente`);
      assert.equal(first.status, 200);
      const firstHtml = (await first.text()).replace(/<!--.*?-->/g, "");
      checkAttendanceStatusCounts(firstHtml, records.filter((record) => record.date === date));
      assert.match(firstHtml, /<span aria-current="page">Página 1 de \d+<\/span>/);
      assert.ok(firstHtml.includes(`href="/asistencia/descarga/${date}"`));
      assert.ok(firstHtml.includes(`href="/asistencia?date=${date}&amp;sort=reciente&amp;page=${sessionPages}"`));
      const last = await request(`/asistencia?date=${date}&sort=reciente&page=${sessionPages}`);
      assert.equal(last.status, 200);
      const lastHtml = (await last.text()).replace(/<!--.*?-->/g, "");
      assert.match(lastHtml, /aria-label="Paginación de asistencia"/);
      assert.match(lastHtml, new RegExp(`<span aria-current="page">Página ${sessionPages} de ${sessionPages}</span>`));
      assert.ok(lastHtml.includes(`href="/asistencia?date=${date}&amp;sort=reciente"`));
      assert.match(lastHtml, /Primera<\/a>/);
      assert.ok(lastHtml.includes(`href="/asistencia/descarga/${date}"`));

      const beyondLastPage = await request(
        `/asistencia?date=${date}&sort=reciente&page=${sessionPages + 1}`,
      );
      assert.equal(beyondLastPage.status, 200);
      const beyondLastPageHtml = (await beyondLastPage.text()).replace(/<!--.*?-->/g, "");
      assert.match(beyondLastPageHtml, /La página solicitada está fuera del rango disponible/);
      assert.match(beyondLastPageHtml, new RegExp(`No hay registros en la página ${sessionPages + 1};`));
      assert.ok(beyondLastPageHtml.includes(
        `href="/asistencia?date=${date}&amp;sort=reciente&amp;page=${sessionPages}">Última página disponible</a>`,
      ));
      assert.doesNotMatch(beyondLastPageHtml, /Abrir detalle/);
    }
    const path = `/asistencia/descarga/filtrada?${filtered}`;
    const listed = await request(`/asistencia?${filtered}`);
    assert.equal(listed.status, 200);
    assert.ok((await listed.text()).includes(`href="${path.replaceAll("&", "&amp;")}"`));
    await checkCsv(
      `${path}&page=2&page=invalida&vista=compacta&vista=detallada&sort=reciente`,
      `asistencia-${sourceId}-filtrada.csv`,
      records.filter((record) => record.date === date && record.status === status),
    );
  }

  const dates = [...new Set(records.map((record) => record.date))].sort();
  if (dates.length >= 2) {
    const [from, to] = dates.slice(-2);
    const range = new URLSearchParams({ from, to });
    const filteredRows = records.filter((record) => record.date >= from && record.date <= to);
    const listed = await request(`/asistencia?${range}`);
    assert.equal(listed.status, 200);
    const listedHtml = await listed.text();
    checkAttendanceStatusCounts(listedHtml, filteredRows);
    assert.ok(listedHtml.includes(`href="/asistencia/descarga/filtrada?${range.toString().replaceAll("&", "&amp;")}"`));
    assert.match(listedHtml, /Descargar resultados filtrados \(CSV\)/);
    assert.doesNotMatch(listedHtml, jsonDownloadLink);
    const recentRange = new URLSearchParams(range);
    recentRange.set("sort", "reciente");
    const newestRows = [...filteredRows].sort((a, b) => b.date.localeCompare(a.date));
    const newestList = await request(`/asistencia?${recentRange}`);
    assert.equal(newestList.status, 200);
    const newestListHtml = await newestList.text();
    checkAttendanceStatusCounts(newestListHtml, newestRows);
    const statusRange = new URLSearchParams(range);
    statusRange.set("status", filteredRows[0].status);
    assert.ok(listedHtml.includes(`href="/asistencia?${statusRange.toString().replaceAll("&", "&amp;")}"`));
    const department = filteredRows[0].department;
    const departmentalRange = new URLSearchParams(range);
    departmentalRange.set("department", department);
    const departmentalList = await request(`/asistencia?${departmentalRange}`);
    assert.equal(departmentalList.status, 200);
    checkAttendanceStatusCounts(
      await departmentalList.text(),
      filteredRows.filter((record) => record.department === department),
    );
    for (const [params, html, expected] of [
      [range, listedHtml, filteredRows],
      [recentRange, newestListHtml, newestRows],
    ]) {
      const detailPaths = [...html.matchAll(/href="(\/asistencia\/[^/?"]+\/\d{4}-\d{2}-\d{2})\?/g)]
        .map(([, path]) => path);
      assert.deepEqual(detailPaths, expected.slice(0, 20).map(({ representative, date }) =>
        `/asistencia/${slugifyRepresentative(representative)}/${date}`,
      ));
      await checkCsv(`/asistencia/descarga/filtrada?${params}`, `asistencia-${sourceId}-filtrada.csv`, expected);
    }
    const lastSessionRows = records.filter((record) => record.date === to);
    const oneSession = await request(`/asistencia?from=${to}&sort=reciente&page=2`);
    assert.equal(oneSession.status, 200);
    const oneSessionHtml = await oneSession.text();
    const sessionHref = oneSessionHtml.match(
      /href="([^"]+)"[^>]*>Descargar sesión completa \(CSV\)<\/a>/,
    )?.[1];
    assert.equal(sessionHref, `/asistencia/descarga/${to}`);
    await checkCsv(sessionHref, `asistencia-${sourceId}-${to}.csv`, lastSessionRows);

    const filteredSession = new URLSearchParams({ from: to, status: lastSessionRows[0].status });
    const filteredSessionList = await request(`/asistencia?${filteredSession}`);
    assert.equal(filteredSessionList.status, 200);
    const filteredSessionHtml = await filteredSessionList.text();
    assert.ok(filteredSessionHtml.includes(`href="/asistencia/descarga/filtrada?${filteredSession.toString().replaceAll("&", "&amp;")}"`));
    assert.doesNotMatch(filteredSessionHtml, /Descargar sesión completa \(CSV\)/);

    await checkCsv(
      `/asistencia/descarga/filtrada?from=${to}`,
      `asistencia-${sourceId}-filtrada.csv`,
      records.filter((record) => record.date >= to),
    );
    const reversed = await request(`/asistencia/descarga/filtrada?from=${to}&to=${from}`);
    assert.equal(reversed.status, 400);
    assert.match((await reversed.json()).error, /posterior/);
    await checkCsv(
      `/asistencia/descarga/filtrada?date=${from}&from=${to}`,
      `asistencia-${sourceId}-filtrada.csv`,
      [],
    );
  }

  const invalid = await request("/asistencia/descarga/filtrada?status=asistio&status=excusa");
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: "Usa un solo valor para cada filtro." });

  const missingDetail = await request("/asistencia/registro-inexistente/2026-07-20");
  const missingDetailHtml = await missingDetail.text();
  assert.equal(missingDetail.status, 404);
  assert.equal(missingDetail.headers.get("x-robots-tag"), "noindex");
  assert.match(missingDetailHtml, /<meta name="robots" content="noindex[^"]*"/);
  assert.match(missingDetailHtml, /<h1[^>]*>Registro de asistencia no encontrado<\/h1>/);
  assert.match(missingDetailHtml, /<nav aria-label="Opciones de asistencia"/);
  assert.ok(missingDetailHtml.includes("Volver al listado de asistencia"));
  assert.ok(missingDetailHtml.includes("Ver resumen de sesiones"));

  const missingPage = await request("/ruta-inexistente");
  assert.equal(missingPage.status, 404);
  const missingPageHtml = await missingPage.text();
  assert.match(missingPageHtml, /<h1[^>]*>Página no encontrada<\/h1>/);
  assert.match(missingPageHtml, /<nav aria-label="Opciones de navegación"/);
  for (const href of ['href="/"', 'href="/fuentes"', 'href="/metodo"']) {
    assert.ok(missingPageHtml.includes(href), `Falta el enlace ${href} en la página 404`);
  }

  const missing = await request("/asistencia/descarga/fecha-invalida");
  assert.equal(missing.status, 404);
  await missing.body?.cancel();
  console.log("Portada, metadatos, resumen y descargas de producción verificados.");
} finally {
  server.kill();
}
