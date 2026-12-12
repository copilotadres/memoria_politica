import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createSourceSearch } from "../app/fuentes/source-search.mjs";

const [attendance, profiles, divipole, senators] = await Promise.all(
  ["48i3-vuny", "5pt5-nxdp", "mv2e-prx5", "sjwx-dr6n"].map(async (id) =>
    JSON.parse(await readFile(new URL(`../data/manifests/${id}.json`, import.meta.url), "utf8")),
  ),
);
const { searchSources } = createSourceSearch({
  asistencia: attendance,
  representantes: profiles,
  divipole,
  senadores: senators,
});

test("an empty source search returns the full directory", () => {
  assert.deepEqual(
    searchSources("").map((source) => source.id),
    ["asistencia", "representantes", "senadores", "divipole", "registraduria"],
  );
});

test("source search ignores accents and matches every query term", () => {
  assert.deepEqual(
    searchSources("registraduria csv").map((source) => source.id),
    ["registraduria"],
  );
  assert.deepEqual(
    searchSources("licencia BY-SA").map((source) => source.id),
    ["asistencia", "representantes", "senadores", "divipole"],
  );
});

test("unmatched terms return no source records", () => {
  assert.deepEqual(searchSources("inexistente xyz"), []);
});

test("finds the published attendance source by institution or dataset ID", () => {
  assert.deepEqual(searchSources("camara plenarias").map(({ id }) => id), ["asistencia"]);
  assert.deepEqual(searchSources(attendance.id).map(({ id }) => id), ["asistencia"]);
});

test("finds the published profiles source by institution, title, keywords or dataset ID", () => {
  assert.deepEqual(searchSources(profiles.id).map(({ id }) => id), ["representantes"]);
  assert.deepEqual(searchSources("camara de representantes").map(({ id }) => id), ["asistencia", "representantes"]);
  assert.deepEqual(searchSources("periodo 2026 2027").map(({ id }) => id), ["representantes"]);
  assert.deepEqual(searchSources("circunscripcion perfiles").map(({ id }) => id), ["representantes"]);
});

test("uses supplied manifest metadata for the searchable identity", () => {
  const { searchSources: searchFixture } = createSourceSearch({
    asistencia: { id: "fuente-ejemplo", source: { publisher: "Entidad de prueba", title: "Sesiones de ejemplo" } },
    representantes: profiles,
  });
  assert.deepEqual(searchFixture("fuente-ejemplo entidad sesiones").map(({ id }) => id), ["asistencia"]);
  assert.deepEqual(searchFixture(attendance.id), []);
});

test("finds pending sources by dataset ID, institution and keywords", () => {
  assert.deepEqual(searchSources(divipole.id).map(({ id }) => id), ["divipole"]);
  assert.deepEqual(searchSources(senators.id).map(({ id }) => id), ["senadores"]);
  assert.deepEqual(searchSources("registraduria coordenadas").map(({ id }) => id), ["divipole"]);
  assert.deepEqual(searchSources("senado comisiones").map(({ id }) => id), ["senadores"]);
});
