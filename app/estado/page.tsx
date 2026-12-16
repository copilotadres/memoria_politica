import { canonicalMetadata } from "@/app/production-origin";
import type { Metadata } from "next";
import Link from "next/link";
import { attendanceDateBounds, formatAttendanceDate } from "@/app/asistencia/attendance-utils.mjs";
import attendanceSource from "@/data/manifests/48i3-vuny.json";
import divipoleSource from "@/data/manifests/mv2e-prx5.json";
import representativesSource from "@/data/manifests/5pt5-nxdp.json";
import senatorsSource from "@/data/manifests/sjwx-dr6n.json";
import { publishedAttendance } from "@/data/published-attendance.mjs";
import { publishedProfiles } from "@/data/published-profiles.mjs";

const formatCount = new Intl.NumberFormat("es-CO");
const attendanceCount = formatCount.format(publishedAttendance.records.length);
const profileCount = formatCount.format(publishedProfiles.records.length);
const { first: firstAttendanceDate, last: lastAttendanceDate } = attendanceDateBounds(publishedAttendance.records);
const attendanceCheckedDate = publishedAttendance.checkedAt.slice(0, 10);
const profilesCheckedDate = publishedProfiles.checkedAt.slice(0, 10);

export const metadata: Metadata = {
  ...canonicalMetadata("/estado"),
  title: "Estado del proyecto",
  description:
    "Estado público de desarrollo, integración de datos y preparación de despliegue.",
};

export default function StatusPage() {
  return (
    <main
      id="contenido-principal"
      tabIndex={-1}
      className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-16 sm:px-10"
    >
      <Link
        className="mb-10 w-fit font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900"
        href="/"
      >
        Volver al inicio
      </Link>

      <header className="max-w-3xl">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
          Estado público
        </p>
        <h1 className="text-balance text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Estado del MVP
        </h1>
        <p className="mt-6 text-lg leading-8 text-slate-700">
          Consulta qué datos están publicados y qué fuentes siguen en revisión.
        </p>
      </header>

      <div className="mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
        <section
          aria-labelledby="available-title"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
            Disponible
          </p>
          <h2 id="available-title" className="mt-3 text-xl font-semibold text-slate-950">
            Fundación verificable
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
            <li>
              Páginas públicas de inicio, fuentes y metodología, con búsqueda en el
              directorio de fuentes. El buscador solo revisa fichas documentadas.
            </li>
            <li>Manifiestos de procedencia validados localmente.</li>
            <li>
              <Link href="/asistencia" prefetch={false} className="font-semibold text-blue-700 underline underline-offset-4">
                {attendanceCount} registros de asistencia a sesiones plenarias
              </Link>{" "}
              con búsqueda, filtros y detalle por representante y fecha.
              {firstAttendanceDate && lastAttendanceDate && (
                <>
                  {" "}Sesiones del{" "}
                  <time dateTime={firstAttendanceDate}>{formatAttendanceDate(firstAttendanceDate)}</time>
                  {firstAttendanceDate !== lastAttendanceDate && (
                    <> al <time dateTime={lastAttendanceDate}>{formatAttendanceDate(lastAttendanceDate)}</time></>
                  )}
                  .
                </>
              )}
              {" "}Fuente consultada el{" "}
              <Link
                href={{ pathname: "/fuentes", query: { q: attendanceSource.id } }}
                prefetch={false}
                className="font-semibold text-blue-700 underline underline-offset-4"
              >
                <time dateTime={attendanceCheckedDate}>{formatAttendanceDate(attendanceCheckedDate)}</time>
                <span className="sr-only"> (ver ficha de la fuente de asistencia)</span>
              </Link>.
            </li>
            <li>
              <Link href="/perfiles" prefetch={false} className="font-semibold text-blue-700 underline underline-offset-4">
                {profileCount} perfiles minimizados
              </Link>{" "}
              de Representantes a la Cámara con atribución, licencia y límites de la
              adaptación visibles.
              {" "}Fuente consultada el{" "}
              <Link
                href={{ pathname: "/fuentes", query: { q: representativesSource.id } }}
                prefetch={false}
                className="font-semibold text-blue-700 underline underline-offset-4"
              >
                <time dateTime={profilesCheckedDate}>{formatAttendanceDate(profilesCheckedDate)}</time>
                <span className="sr-only"> (ver ficha de la fuente de perfiles)</span>
              </Link>.
            </li>
            <li>Navegación accesible y página 404 personalizada.</li>
          </ul>
        </section>

        <section
          aria-labelledby="pending-title"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-800">
            Pendiente
          </p>
          <h2 id="pending-title" className="mt-3 text-xl font-semibold text-slate-950">
            Integración de datos
          </h2>
          <p className="mt-3 leading-7 text-slate-700">
            Los{" "}
            <Link
              href={{ pathname: "/fuentes", query: { q: divipoleSource.id } }}
              prefetch={false}
              className="font-semibold text-blue-700 underline underline-offset-4"
            >
              puestos de votación de Divipole
            </Link>{" "}
            y el{" "}
            <Link
              href={{ pathname: "/fuentes", query: { q: senatorsSource.id } }}
              prefetch={false}
              className="font-semibold text-blue-700 underline underline-offset-4"
            >
              directorio de senadores
            </Link>{" "}
            siguen en revisión.
            La consulta general permanece pendiente de aprobación de registros. El
            directorio de perfiles ya publica una adaptación estática minimizada de
            representantes a la Cámara, con fuente, licencia y límites visibles.
          </p>
        </section>
      </div>

      <section
        aria-labelledby="deployment-title"
        className="mt-8 max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm"
      >
        <p className="text-sm font-semibold uppercase tracking-wide text-amber-900">
          Alojamiento
        </p>
        <h2 id="deployment-title" className="mt-3 text-2xl font-semibold text-slate-950">
          Sitio público y API opcional
        </h2>
        <p className="mt-3 leading-7 text-slate-700">
          Las páginas públicas funcionan en Vercel sin credenciales. La API
          de asistencia requiere una conexión a Neon y la tabla de asistencia
          configurada.
        </p>
      </section>

      <nav aria-label="Páginas relacionadas" className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
        <Link
          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900"
          href="/fuentes"
          prefetch={false}
        >
          Consultar fuentes oficiales
        </Link>
        <Link
          className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900"
          href="/metodo"
        >
          Consultar la metodología
        </Link>
      </nav>
    </main>
  );
}
