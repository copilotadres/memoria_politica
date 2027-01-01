import type { NextRequest } from "next/server";
import { slugifyRepresentative } from "@/app/asistencia/attendance-utils.mjs";
import { publishedAttendance } from "@/data/published-attendance.mjs";

const publishedAttendanceDetails = new Set(
  publishedAttendance.records.map(
    ({ representative, date }) => `${slugifyRepresentative(representative)}/${date}`,
  ),
);

const attendanceNotFoundPage = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Registro de asistencia no encontrado · Memoria Política</title>
    <style>
      body { margin: 0; color: #0f172a; background: #f5f4ef; font: 16px/1.6 system-ui, sans-serif; }
      main { box-sizing: border-box; display: flex; min-height: 100vh; max-width: 48rem; flex-direction: column; justify-content: center; align-items: flex-start; margin: auto; padding: 4rem 1.5rem; }
      h1 { margin: 0; font-size: clamp(2rem, 6vw, 3rem); line-height: 1.15; }
      p { max-width: 42rem; margin: 1.25rem 0 0; color: #334155; font-size: 1.125rem; }
      nav { display: flex; flex-wrap: wrap; gap: .75rem 1.5rem; margin-top: 2rem; }
      a { color: #1d4ed8; font-weight: 600; text-decoration: underline; text-underline-offset: .25rem; }
      a:focus-visible { outline: 2px solid #fff; box-shadow: 0 0 0 4px #0f172a; }
    </style>
  </head>
  <body>
    <main id="contenido-principal" tabindex="-1">
      <h1>Registro de asistencia no encontrado</h1>
      <p>Puedes buscar por nombre en el listado de asistencia o elegir una fecha en el resumen de sesiones publicadas.</p>
      <nav aria-label="Opciones de asistencia">
        <a href="/asistencia">Volver al listado de asistencia</a>
        <a href="/asistencia/sesiones">Ver resumen de sesiones</a>
      </nav>
    </main>
  </body>
</html>`;

export function proxy(request: NextRequest) {
  const [, , representative, date] = request.nextUrl.pathname.split("/");

  if (representative === "descarga") {
    return;
  }

  if (publishedAttendanceDetails.has(`${representative}/${date}`)) {
    return;
  }

  return new Response(attendanceNotFoundPage, {
    status: 404,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}

export const config = {
  matcher: "/asistencia/:representative/:date",
};
