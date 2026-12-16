# Progreso

## Estado actual

La web publica 1.440 registros minimizados de asistencia y 181 perfiles de representantes desde archivos estáticos del repositorio. La consulta política general sigue vacía; Neon es opcional para la API de asistencia y Gemini se usa solo desde la herramienta editorial local. Divipole y el directorio de senadores siguen bloqueados por revisión.

## Completado

- **Enlaces contextuales a la metodología (2026-12-16).** `/perfiles` enlaza a `/metodo#perfiles`, `/asistencia` a `/metodo#asistencia` y `/consulta` a `/metodo`; las secciones de `/metodo` tienen esos `id` (con `scroll-mt-6`). Antes solo se llegaba por el pie de página, la portada, `/fuentes` y `/estado`. Se añadió una prueba en `tests/project-guardrails.test.mjs` y aserciones HTTP en `tests/production-smoke.mjs`. Validación realmente ejecutada (con `NODE_OPTIONS=--use-system-ca` para `npm ci`, que antes fallaba por `SELF_SIGNED_CERT_IN_CHAIN`): `npm ci` OK (0 vulnerabilidades), `npm test` 118/118, `npm run lint`, `npm run typecheck` y `npm run build` (con `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`) OK. **NO ejecutado:** `npm run test:production` fue bloqueado por el runtime, así que las aserciones nuevas del smoke y el smoke de `fe48714` (enlaces de fechas de consulta en `/estado`) siguen sin pasar en HTTP; `fe48714` sí pasó ya test, lint, typecheck y build. `git pull --ff-only` también fue bloqueado; el árbol estaba limpio y no se sincronizó con el remoto. Sin cambios en datos, Neon ni revisiones pendientes.

- **Trazabilidad desde las fechas de consulta en `/estado` (2026-12-16).** Cada fecha de consulta de asistencia y perfiles enlaza a su ficha interna en `/fuentes`, identificada mediante el manifiesto local de la publicación; el nombre accesible explica el destino. Se añadió una comprobación HTTP para seguir ambos enlaces y encontrar las fichas correctas, pero no se pudo ejecutar localmente. Pasó la prueba focalizada `node --test tests/project-guardrails.test.mjs` (25/25), `node --check tests/production-smoke.mjs` y `git diff --check`. La suite `npm test` terminó 107/108; la prueba de Neon no pudo cargar `@neondatabase/serverless`. Lint, typecheck y build tampoco pudieron iniciar porque faltan `eslint`, `tsc` y `next`. `npm ci --offline --ignore-scripts` no pudo restaurar dependencias: el caché local no contiene `zod-validation-error@4.0.2`. No se hicieron llamadas de red. La validación del build y del smoke HTTP de esta mejora queda pendiente para que la ejecute otra sesión en un entorno con dependencias instaladas. No cambian los registros publicados, sus fechas ni el estado de revisión de Divipole, senadores o la consulta general.

- **Verificación de las fechas de consulta.** La prueba HTTP distinguió el período de sesiones de las fechas de consulta del 2 de diciembre de 2026 para asistencia y del 7 de diciembre de 2026 para perfiles. El build confirmó que `/estado` sigue siendo estática. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Fechas de consulta en `/estado`.** Base `4e19b64` de `main`, con el PR [#138](https://github.com/copilotadres/memoria_politica/pull/138) integrado. El resumen de publicaciones muestra cuándo se consultaron las fuentes de asistencia (`48i3-vuny`) y perfiles (`5pt5-nxdp`). Lee `checkedAt` de los archivos locales, etiqueta cada fecha y la distingue del período de sesiones. Se calcula durante el build sin consultas externas.

- **Verificación de la cobertura temporal.** La prueba HTTP comprobó que los elementos `time` de `/estado` coinciden con las sesiones del 20 de julio y el 25 de agosto de 2026. El build confirmó que la ruta sigue siendo estática. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Cobertura temporal de asistencia en `/estado`.** Base `395422a` de `main`, con el PR [#137](https://github.com/copilotadres/memoria_politica/pull/137) integrado. El resumen muestra la primera y la última fecha de sesión de la publicación local `48i3-vuny`. `/estado` y `/fuentes` comparten el cálculo de los límites en un solo recorrido por página, sin ordenar fechas ni consultar Neon.

- **Verificación de la exportación JSON desde el listado.** La prueba HTTP siguió el enlace, comparó los 1.440 registros y comprobó la atribución, licencia y fecha de consulta. También verificó el destino en la página 2 y que un intervalo conserva el CSV filtrado. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Exportación JSON desde el listado de asistencia.** Base `b7dedc7` de `main`, con el PR [#136](https://github.com/copilotadres/memoria_politica/pull/136) integrado. El listado sin filtros enlaza el CSV y el JSON completos de la publicación local `48i3-vuny`, incluso al paginar. El JSON reutiliza `/asistencia/datos.json`, generado durante el build, con la fuente, licencia y fecha de consulta. Los resultados filtrados conservan su enlace CSV.

- **Verificación del resumen global.** La prueba HTTP comparó contra los archivos publicados los conteos del listado general en ambos órdenes, los de una sesión y los de un intervalo. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Resumen global de asistencia a partir de las sesiones.** Base `2fae759` de `main`, con el PR [#135](https://github.com/copilotadres/memoria_politica/pull/135) integrado. El módulo reutiliza la suma por sesión que ya usaban los intervalos para obtener el total global. En la publicación `48i3-vuny`, la suma combina 16 conteos de sesión y estado en lugar de hacer un segundo recorrido de los 1.440 registros. Ambos órdenes comparten el resumen.

- **Verificación del orden reciente.** La prueba HTTP comparó los primeros 20 detalles del listado y el CSV completo en orden reciente con la publicación de referencia. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Orden reciente de asistencia por grupos de sesión.** Base `d3e2447` de `main`, con el PR [#134](https://github.com/copilotadres/memoria_politica/pull/134) integrado. El listado y el CSV concatenan los grupos locales en el orden descendente de las ocho fechas del índice. Una comprobación con la publicación `48i3-vuny` confirmó el mismo orden para los 1.440 registros y contó 1.608 comparaciones del ordenamiento anterior que ya no se ejecutan al cargar el módulo.

- **Verificación de los conteos por intervalo.** La prueba HTTP comparó los totales por estado en ambos órdenes, verificó que un enlace por estado conserva las fechas y contrastó el recuento con un filtro adicional de circunscripción. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Conteos por estado en intervalos de asistencia.** Base `683617e` de `main`, con el PR [#133](https://github.com/copilotadres/memoria_politica/pull/133) integrado. Si el intervalo devuelve sesiones completas, el listado suma los conteos precalculados por fecha. Con dos sesiones de `48i3-vuny` combina hasta ocho conteos en vez de volver a contar 360 filas. Cuando hay filtros sobre registros, calcula los conteos sobre las coincidencias. El CSV conserva la búsqueda compartida sin ejecutar el cálculo de conteos.

- **Verificación del CSV de sesión.** La prueba HTTP siguió el enlace estático desde la segunda página de un intervalo de una sesión con orden reciente y comparó el archivo con los registros publicados. Confirmó la descarga dinámica para intervalos de varias sesiones y para una sesión con filtro de estado. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **CSV estático para intervalos de una sesión.** Base `611158c` de `main`, con el PR [#132](https://github.com/copilotadres/memoria_politica/pull/132) integrado. El resultado de la búsqueda identifica una sesión completa mediante el grupo del índice local. Si el intervalo contiene una sola sesión y no hay filtros sobre sus registros, el listado enlaza al CSV generado durante el build. La selección también reutiliza el grupo y sus conteos por estado.

- **Verificación de los intervalos.** La prueba HTTP comparó los primeros 20 detalles del listado y el CSV completo de un intervalo de dos sesiones en ambos modos de ordenación. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Búsqueda por intervalos de asistencia.** Base `172e3ca` de `main`, con el PR [#131](https://github.com/copilotadres/memoria_politica/pull/131) integrado. El listado y el CSV seleccionan las fechas del intervalo en el índice local por sesión antes de aplicar los demás filtros. Con `48i3-vuny`, esos filtros reciben 180 candidatos en un intervalo de una sesión y 360 en uno de dos, frente a los 1.440 registros que se recorrían antes para evaluar el intervalo. Si las fechas de una publicación aparecen intercaladas, el modo de publicación conserva ese orden mediante un recorrido directo.

- **Verificación de los parámetros del CSV filtrado.** La prueba HTTP confirmó que la página repetida y los parámetros ajenos dejan intactas las coincidencias, y que repetir un filtro admitido devuelve HTTP 400. Pasaron `npm test` (117/117), lint, build, typecheck, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Parámetros de la descarga filtrada.** Base `f31ae4a` de `main`, con el PR [#130](https://github.com/copilotadres/memoria_politica/pull/130) integrado. La ruta CSV extrae únicamente los ocho criterios compartidos con el listado de asistencia. Limita a ocho las búsquedas de parámetros, con independencia de cuántos nombres ajenos tenga la URL. `page` se omite porque el archivo incluye todas las coincidencias. Los filtros admitidos repetidos conservan el error HTTP 400.

- **Verificación del CSV completo.** La prueba HTTP siguió el enlace desde el listado, comparó la descarga con los registros publicados y comprobó el mismo destino en la página 2. También pasó la validación de las descargas por sesión y con filtros combinados. Pasaron `npm test` (117/117), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **CSV completo desde el listado de asistencia.** Base `734a891` de `main`, con el PR [#129](https://github.com/copilotadres/memoria_politica/pull/129) integrado. Desde cualquier página del listado sin filtros se puede descargar el CSV completo de la publicación local `48i3-vuny`. El enlace reutiliza el archivo de `/asistencia/descarga`, generado durante el build y servido sin consultas a Neon. Las sesiones completas mantienen su archivo estático y las combinaciones de filtros u orden usan la descarga de resultados.

- **Descarga estática desde el listado de asistencia.** Base `31a9c44` de `main`, con el PR [#128](https://github.com/copilotadres/memoria_politica/pull/128) integrado. Cuando la fecha seleccionada abarca una sesión completa, el listado enlaza su CSV generado durante el build. Esto vale también al paginar o cambiar el orden por fecha. La descarga sirve los mismos registros sin ejecutar la ruta dinámica, que sigue disponible para resultados con filtros adicionales.
- **Verificación de la descarga.** La prueba HTTP comprobó el enlace al CSV de sesión con fecha exacta, orden reciente y paginación, y verificó las descargas con criterios adicionales. Pasaron `npm test` (117/117), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Verificación del estado del índice.** Neon simulado cubrió índice ausente, inutilizable y disponible, tanto elegido como descartado en el plan. Las pruebas comprobaron una sola solicitud, una transacción de solo lectura y el mismo SELECT parametrizado de la API. Pasaron `npm test` (117/117), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Estado del índice de asistencia (2026-12-12).** Base `cf454e9` de `main`, con el PR [#127](https://github.com/copilotadres/memoria_politica/pull/127) integrado. `npm run db:explain-attendance` distingue si falta el índice de la migración `0002`, si PostgreSQL lo considera inutilizable o si está disponible. También informa si el plan lo elige. La comprobación del catálogo y `EXPLAIN` viajan en una sola solicitud de solo lectura. En la conexión local, con límite 50, devolvió `orderIndexStatus: missing` y `usesOrderIndex: false`. No se aplicó la migración.

- **Verificación del diagnóstico.** Pasaron `npm test` (114/114), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`. Con Neon simulado, dos GET locales recibieron HTTP 200 con la cabecera de caché prevista y los límites repetidos devolvieron HTTP 400 sin esa cabecera.

- **Diagnóstico de la API de asistencia (2026-12-12).** Base `8dce632` de `main`, con el PR [#126](https://github.com/copilotadres/memoria_politica/pull/126) integrado. `npm run db:explain-attendance` comparte el SELECT parametrizado de la API y hace un único `EXPLAIN (ANALYZE FALSE)` con límite 50. En la base configurada localmente devolvió `usesOrderIndex: false`. Una consulta de solo lectura al catálogo confirmó que el índice compuesto de la migración `0002` no existe allí. Dos GET consecutivos a la vista previa del PR #126 devolvieron HTTP 302 hacia `vercel.com`, sin `x-vercel-cache`, en 0,485 s y 0,332 s. Estos tiempos corresponden a la redirección. No se aplicaron migraciones.

- **Verificación de cobertura y referencia de rendimiento.** El build clasificó `/estado` como estática y la prueba HTTP comparó sus totales con los 1.440 registros de asistencia y 181 perfiles de los archivos publicados. Pasaron `npm test` (112/112), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`. La ejecución de GitHub Actions del PR #125 registró 7 s para instalar dependencias, 5 s para el build y 2 s para la prueba HTTP. [Job de validación del PR #125](https://github.com/copilotadres/memoria_politica/actions/runs/48933692797/job/150501838946).

- **Cobertura de datos en `/estado` (Fase 4 de `PLAN.md`).** Base: `main` en `9098c99`, con el PR [#125](https://github.com/copilotadres/memoria_politica/pull/125) integrado. La página calcula los totales a partir de las publicaciones de asistencia (`48i3-vuny`) y perfiles (`5pt5-nxdp`) al generar el HTML. Los enlaces a asistencia, perfiles y fuentes se abren bajo demanda, sin precarga automática. Servir los totales no requiere solicitudes adicionales ni consultas a Neon.

- **Verificación de los enlaces desde `/estado`.** La prueba HTTP siguió ambos enlaces desde la sección de integración pendiente y comprobó las fichas, sus enlaces oficiales y los motivos de revisión. Pasaron `npm test` (112/112), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Enlaces a fuentes pendientes desde `/estado` (Fase 4 de `PLAN.md`).** Base: `main` en `64e1a02`, con el PR [#124](https://github.com/copilotadres/memoria_politica/pull/124) integrado. El resumen de integración enlaza las fichas de Divipole y senadores por los identificadores de sus manifiestos locales (`mv2e-prx5` y `sjwx-dr6n`). Los enlaces se abren sin precarga automática y llevan a los motivos de revisión documentados.

- **Verificación de las fichas pendientes.** La prueba HTTP encontró cada ficha por identificador y por institución con palabras clave. También verificó sus enlaces oficiales y el aviso de que no se han importado ni publicado registros. Pasaron `npm test` (112/112), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Búsqueda de fichas pendientes por identificador (Fase 4 de `PLAN.md`).** Base: `main` en `a51f178`, con el PR [#123](https://github.com/copilotadres/memoria_politica/pull/123) integrado. `/fuentes` indexa los manifiestos locales de Divipole (`mv2e-prx5`) y senadores (`sjwx-dr6n`) y reutiliza sus títulos y enlaces oficiales. El buscador sigue operando sobre metadatos locales. Las fichas conservan su estado de revisión pendiente.

- **Verificación del índice de fuentes.** Las pruebas cubren búsquedas por identificador, institución, título y palabras clave. Una prueba con metadatos de ejemplo confirma que el índice usa el manifiesto suministrado. La comprobación HTTP verificó los enlaces a las fichas de asistencia y perfiles. Pasaron `npm test` (111/111), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Índice de fuentes publicadas (Fase 4 de `PLAN.md`).** Base: `main` en `dde4c38`, con el PR [#122](https://github.com/copilotadres/memoria_politica/pull/122) integrado. `/fuentes` toma identificador, título y publicador de los manifiestos locales de asistencia (`48i3-vuny`) y perfiles (`5pt5-nxdp`). Conserva las palabras clave editoriales y normaliza el índice al cargar el módulo. No requiere llamadas externas ni variables nuevas.

- **Verificación del enlace de procedencia.** La prueba HTTP siguió el enlace desde `/perfiles`, comprobó que el identificador abre la ficha de representantes y verificó el enlace de regreso dentro de esa ficha. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Enlace de procedencia de perfiles (Fase 4 de `PLAN.md`).** Base: `main` en `ac6706b`, con el PR [#121](https://github.com/copilotadres/memoria_politica/pull/121) integrado. La sección de procedencia de `/perfiles` construye el enlace a `/fuentes` con el identificador `5pt5-nxdp` de la publicación local. El enlace abre la ficha interna al seleccionarlo, sin precarga automática. La ficha ofrece el regreso al directorio.

- **Verificación de los filtros aplicados.** La prueba HTTP comprobó los tres enlaces de retiro desde una URL con página 2 y siguió el de circunscripción hasta la página 1 con los demás criterios. También verificó que el resumen se omite con filtros inválidos o vacíos. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- **Filtros aplicados en `/perfiles` (Fase 4 de `PLAN.md`).** Base: `main` en `f7716c1`, con el PR [#120](https://github.com/copilotadres/memoria_politica/pull/120) integrado. Junto a los resultados aparecen las palabras clave, el partido y la circunscripción activos. Los enlaces reutilizan el patrón de asistencia y la URL del directorio para quitar un criterio y regresar a la primera página con los demás. La publicación local `5pt5-nxdp` sigue siendo la fuente de las etiquetas.

- **Verificación del filtro de circunscripción.** Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`. La prueba HTTP verificó los 18 perfiles de Bogotá, la combinación con partido y palabras clave, la recuperación de la página fuera de rango y los errores accesibles.

- **Filtro de circunscripción en `/perfiles` (Fase 4 de `PLAN.md`).** Base: `main` en `40770fb`, con el PR [#119](https://github.com/copilotadres/memoria_politica/pull/119) integrado. El selector ofrece las etiquetas de la publicación local `5pt5-nxdp` y admite combinarlas con partido y palabras clave. La URL, los enlaces de paginación y la recuperación de páginas fuera de rango conservan la selección. Los valores desconocidos o repetidos se anuncian junto al control. La publicación y su procedencia se pueden rastrear desde la ficha de `/perfiles` y `docs/DATA_SOURCES.md`.

- `/perfiles` admite un filtro exacto por partido o movimiento con las etiquetas de la publicación local. Se combina con las palabras clave, se conserva en la paginación y enlaza los errores con el selector correspondiente. La comprobación HTTP verifica el resultado combinado, la selección, la limpieza y los valores desconocidos o repetidos. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- `/perfiles` ofrece saltos a la primera y última página cuando el destino queda a más de un paso. Los enlaces conservan las palabras clave, respetan el límite de paginación y se abren sin precarga automática. La comprobación HTTP verifica los saltos con y sin búsqueda, la página activa y la ausencia de enlaces redundantes en los límites. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- `/asistencia` vincula los mensajes de validación con los controles afectados y abre el intervalo cuando uno de sus campos necesita corrección. Los errores de paginación se anuncian sin marcar campos del formulario. La prueba HTTP cubre búsquedas largas, errores de estado, fechas repetidas o invertidas, paginación inválida y el formato JSON de error de la descarga filtrada. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- La portada y el pie de página desactivan la precarga de `/consulta`, `/perfiles`, `/asistencia` y `/fuentes`, incluida la búsqueda de la ficha de asistencia. Así, los enlaces repetidos en estas secciones siguen la misma configuración que la cabecera. La prueba HTTP confirma los destinos en las tres secciones. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- `/asistencia` reutiliza las listas y los conteos por estado calculados al cargar el módulo para el listado general, el orden reciente y las consultas por fecha exacta sin otros filtros. Así evita filtrar y volver a contar hasta 1.440 registros por solicitud. La prueba HTTP compara los conteos con la publicación en esos tres casos y en un intervalo de fechas. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la prueba HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- `/consulta` asocia el mensaje de validación con los campos afectados para que los lectores de pantalla puedan anunciarlo al enfocar cada control. Los errores de paginación se anuncian sin marcar campos del formulario y las URL inválidas omiten el cálculo del resumen. La prueba HTTP cubre términos o tipos repetidos, tipos no disponibles, fechas inválidas o invertidas y paginación inválida. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la comprobación HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- `/perfiles` normaliza el texto de los perfiles al cargar el módulo y solo recorre el índice cuando recibe una búsqueda válida con términos. El campo de búsqueda identifica los errores de longitud o repetición con `aria-invalid` y enlaza su mensaje con `aria-describedby`. La comprobación HTTP cubre búsquedas sin tildes, términos en distinto orden y errores de URL, incluido el caso en que el error corresponde solo a la página. Pasaron `npm test` (110/110), `npm run lint`, `npm run build`, `npm run typecheck`, `npm run test:production` y `git diff --check`. El build y la comprobación HTTP usaron `VERCEL_PROJECT_PRODUCTION_URL=memoria.example`.

- El directorio de fuentes valida búsquedas repetidas o de más de 120 caracteres antes de consultar el catálogo. Vincula el mensaje de error al campo y ofrece limpiar la búsqueda. La prueba HTTP cubre ambos errores y una búsqueda válida por identificador. Pasaron 110 pruebas, lint, TypeScript y el build de producción.

- La cabecera del rediseño (#110) conserva el acceso a Fuentes también en pantallas estrechas. Sus cuatro enlaces tienen un área táctil de al menos 44 px con el tamaño de fuente predeterminado, indican el foco del teclado y evitan la precarga automática de las consultas. La comprobación HTTP verifica los cuatro destinos dentro de la navegación principal. Pasaron 110 pruebas, lint, TypeScript y el build de producción. Chromium verificó los cuatro enlaces y la navegación por teclado a 320, 390 y 1440 px.

- `/consulta/[id]` encuentra registros aprobados aunque estén después del límite de paginación del listado. La búsqueda por identificador valida y filtra el conjunto completo de una vez; una prueba sintética comprueba un registro inmediatamente después del límite de offset.

- `/asistencia` ya no presenta una página sin coincidencias como si el número de página estuviera fuera de rango; el estado vacío conserva el mensaje correcto aunque la URL incluya `page` mayor que 1. El smoke HTTP de producción verifica la búsqueda sin coincidencias en `page=2`.

- `/asistencia` rechaza búsquedas de más de 120 caracteres en vez de truncarlas silenciosamente y mostrar resultados para un texto diferente. El smoke HTTP usa una búsqueda larga compuesta por un término que sí coincide y confirma el error sin resultados. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- La búsqueda de `/perfiles` ahora encuentra perfiles cuando todas las palabras aparecen en nombre, partido o circunscripción, aunque se introduzcan en otro orden. El smoke HTTP prueba una combinación de partido y nombre invertida. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- La paginación de `/asistencia` marca la página activa con `aria-current="page"`, de forma consistente con perfiles y consulta. El smoke HTTP verifica el indicador en la primera y última página. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- `/asistencia` ya no sustituye silenciosamente una página solicitada fuera de rango por la última: informa el total, oculta la página falsa y ofrece volver a la última página disponible conservando los filtros. La prueba HTTP de producción verifica ese caso. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- La paginación de `/perfiles` anuncia la página actual con `aria-current="page"` y el total de páginas; cuando el número solicitado está fuera de rango, no marca como actual una página inexistente. El smoke HTTP de producción verifica ambos casos. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- `/consulta` conserva un enlace accesible para limpiar la URL cuando los filtros repetidos no se pueden resumir, y evita afirmar que no hay filtros activos en ese estado inválido. La prueba HTTP de producción verifica la recuperación. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- `/perfiles` ahora oculta resultados y ofrece limpiar filtros cuando los parámetros son inválidos o repetidos, igual que las demás consultas públicas. La prueba HTTP de producción cubre búsquedas y páginas repetidas. Pasaron 106 pruebas, lint, typecheck, build, `npm run test:production` y `git diff --check`.

- Se verificó e integró el conjunto `5pt5-nxdp` mediante una consulta explícita de solo tres campos: nombres, partido/movimiento y circunscripción. La respuesta tuvo 362 filas de texto sin valores vacíos; las 181 filas adicionales eran copias exactas y se deduplicaron reproduciblemente. Un valor de afiliación con referencia legal se conserva literalmente y se explica en `/perfiles`. No se solicitaron ni guardaron datos de contacto; comisión quedó excluida por el mapeo ambiguo con oficina. La publicación estática incluye atribución y CC BY-SA 4.0. Pasaron `npm test` (105/105), lint, typecheck, build, `npm run test:production`, `git diff --check` y la validación del manifiesto.

- El importador rechaza y cancela respuestas que declaran un tamaño mayor de 32 MiB antes de leer el cuerpo; conserva el límite de lectura por flujo cuando falta o no es confiable el encabezado. Pasaron 99 pruebas, lint, TypeScript, build y `git diff --check`.

- El importador remoto interrumpe las respuestas de catálogo o datos que superen 32 MiB antes de interpretar el JSON. Reutiliza el tamaño máximo del lector local. Una respuesta simulada confirmó la cancelación al superar el límite. Pasaron 98 pruebas, lint, TypeScript, build y la comprobación HTTP.

- La comparación de asistencia indica cuántos registros cambiaron de estado en cada sesión afectada, con fechas y conteos agregados. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP.

- El importador detiene la actualización si la fuente omite una fecha publicada. Para una retirada verificada, el comando admite la opción explícita `--allow-missing-sessions`. Las pruebas simulan un lote incompleto, una actualización normal y una retirada deliberada. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP.

- La comparación de asistencia identifica las fechas compartidas cuyo número de registros cambió y muestra el conteo publicado y el de la entrada. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP. La prueba usa una sesión sintética con distinto número de filas y dos fechas sin correspondencia.

- El informe de comparación local incluye el tamaño y la huella SHA-256 de los mismos bytes que se analizaron. Esto permite reproducir una comparación identificando el archivo por su contenido. La prueba compara la huella con el comando independiente sobre un archivo sintético. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP.

- La comparación de asistencia informa cuántas fechas de sesión cubre cada conjunto, cuáles aparecen por primera vez y cuáles faltan en la entrada. Esto permite distinguir pérdidas de cobertura de cambios de estado. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP de producción. La prueba de comparación usa fechas sintéticas.

- El informe de comparación de asistencia desglosa los cambios por estado anterior y nuevo. Incluye únicamente categorías aprobadas y conteos agregados. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP de producción.

- La comparación de asistencia admite un snapshot JSON local sin acceso a red. Reutiliza el lector acotado de snapshots, conserva el manifiesto y la publicación, y devuelve solo conteos. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP. Se verificó por CLI con un archivo sintético.

- El importador admite `--compare` para contrastar la publicación con la fuente y mostrar solo conteos de altas, bajas y cambios de estado o agrupación. El modo de comparación no escribe archivos. Pasaron 97 pruebas, lint, TypeScript, build y la comprobación HTTP. La comparación con la fuente real sigue pendiente porque el entorno no pudo acceder a Datos.gov.co.

- Se corrigió la prioridad de «No asistió» al normalizar nuevas importaciones y se documentó cómo interpretar los estados de asistencia. La publicación existente queda pendiente de contrastar con la fuente original para verificar si contiene casos afectados. El entorno bloqueó el acceso a Datos.gov.co. Pasaron 96 pruebas, lint, TypeScript, el build y la comprobación HTTP.

- Los detalles de asistencia inexistentes ofrecen enlaces de recuperación al listado y al resumen de sesiones, y conservan la indicación de no indexar. Pasaron 96 pruebas, lint, TypeScript, build y la comprobación HTTP. En Chromium se verificaron ambos destinos por teclado.

- Se mantiene el esquema claro del sitio cuando el sistema prefiere modo oscuro para conservar el contraste. Los enlaces de detalle de asistencia incluyen el nombre y la fecha en su etiqueta accesible. Pasaron 96 pruebas, lint, TypeScript, build y la comprobación HTTP. En Chromium se verificaron el contraste del título y las etiquetas con preferencias clara y oscura.

- La paginación de asistencia permite saltar a la primera y a la última página sin perder filtros ni orden. Los accesos se muestran cuando permiten saltar más de una página. Pasaron 96 pruebas, lint, TypeScript, build y la comprobación HTTP de los enlaces con filtros.

- Las pruebas de cada PR verifican que la publicación de asistencia coincida con su manifiesto aprobado y que cada fila contenga solo los cinco campos permitidos y un estado válido. Los 1.440 registros pasaron el control. También pasaron 96 pruebas, lint, TypeScript, build y la comprobación HTTP de producción.

- El listado y el CSV filtrado consultan un índice en memoria cuando se selecciona una fecha exacta. Con el conjunto actual revisan hasta 180 registros de esa sesión en lugar de recorrer los 1.440. Pasaron 94 pruebas, lint, TypeScript, build y la comprobación HTTP de producción.

- El listado de asistencia muestra los conteos por estado de todas las coincidencias. Los estados con registros enlazan a la primera página con ese filtro y los demás criterios conservados. Pasaron 94 pruebas, lint, TypeScript, build y la comprobación HTTP. En Chromium móvil se verificaron los conteos, los ceros y la navegación por teclado.

- El listado y el CSV filtrado de asistencia admiten intervalos inclusivos por fecha, con uno o ambos extremos. La paginación conserva los límites y el formulario indica si el intervalo está invertido. Pasaron 94 pruebas, lint, TypeScript y build. Se verificaron los CSV por HTTP y la paginación y el retiro de un límite en Chromium móvil.

- La prueba HTTP de producción verifica `robots.txt`, el sitemap y las URLs canónicas. GitHub Actions usa un dominio de ejemplo para comprobar las ocho páginas y un detalle con parámetros de regreso. Pasaron las 94 pruebas, lint, TypeScript y los builds y comprobaciones HTTP con y sin dominio.

- El detalle de asistencia agrupa los registros locales por fecha y nombre al cargar el módulo. La búsqueda del detalle y de las fechas relacionadas se limita al grupo correspondiente. Pasaron 94 pruebas, lint, TypeScript, build y la comprobación HTTP ampliada para las fechas relacionadas.

- Los detalles de asistencia muestran un título con nombre y fecha y declaran su URL canónica cuando está configurado el dominio de producción. El parámetro de regreso se conserva para navegar, pero queda fuera de esa URL. Pasaron 94 pruebas, lint, TypeScript, build y la comprobación HTTP de producción. Se verificaron la URL canónica con un dominio de ejemplo y noindex para registros inexistentes.

- Las ocho páginas principales del sitemap declaran su URL canónica en el dominio de producción de Vercel. Las variantes de búsqueda y paginación apuntan a la página principal correspondiente. Se verificaron las ocho etiquetas por HTTP con un dominio de ejemplo y su ausencia en un build sin dominio. Pasaron 94 pruebas, lint, TypeScript, build y la comprobación HTTP de producción.

- Se añadió un sitemap estático para las páginas principales. Usa el dominio de producción que Vercel proporciona al build y se anuncia en `robots.txt` cuando ese dominio está disponible. Se verificaron ocho URLs con un dominio de ejemplo y la salida sin dominio. Pasaron 94 pruebas, lint, TypeScript, build y las pruebas HTTP de producción.

- El resumen de sesiones ofrece un JSON estático con los registros minimizados, la entidad publicadora, el catálogo, la licencia y la fecha de consulta. Pasaron 94 pruebas, lint, TypeScript, build y la verificación HTTP del enlace, las cabeceras y los registros.

- El listado permite descargar en CSV todas las coincidencias de los filtros activos. El listado y la descarga comparten la lógica de búsqueda y el archivo conserva la atribución y la licencia. Pasaron 94 pruebas, lint, TypeScript, build y la comprobación HTTP de producción, que verifica el enlace, todas las coincidencias y el rechazo de filtros repetidos.

- La validación de PR arranca el build de producción y comprueba por HTTP la portada, el resumen y las descargas CSV. Verifica los archivos por fecha, la descarga completa, su atribución y el 404 de una fecha inválida.

- Cada fecha del resumen de asistencia ofrece un CSV con los registros de esa sesión. La descarga conserva la fuente y la licencia, y se genera durante el build para las fechas publicadas. Se verificaron por HTTP los ocho archivos, la descarga completa, los enlaces y las respuestas 404. Pasaron 94 pruebas, lint, TypeScript y build.

- Los detalles abiertos desde el listado de asistencia ofrecen un enlace de regreso que conserva los filtros, el orden y la página. El contexto también se conserva al navegar entre fechas del detalle. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se comprobó el regreso con filtros y página, incluso después de abrir otra fecha.

- En el detalle de asistencia, el partido y la circunscripción enlazan al listado de la misma sesión con el criterio correspondiente aplicado. Pasaron 94 pruebas, lint, TypeScript y build. Chromium confirmó ambos enlaces por teclado y los filtros resultantes en móvil.

- El listado de asistencia incluye un filtro exacto de partido político con las etiquetas del conjunto publicado. Puede combinarse con los demás filtros y se conserva al paginar. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se verificaron la selección, la paginación, la combinación, el retiro y el rechazo de valores inválidos.

- El listado de asistencia muestra los filtros aplicados junto a los resultados. Permite quitar cada criterio y volver a la primera página conservando los demás en la URL. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se verificaron el retiro por teclado, la paginación y una búsqueda larga en móvil.

- El listado de asistencia permite mostrar primero las sesiones más recientes. La selección se conserva al paginar y el orden de publicación es el predeterminado. El orden alternativo se calcula una vez al cargar el módulo. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se verificaron el orden por defecto, el filtro combinado, la paginación, la limpieza y un valor inválido.

- La ficha de la Cámara de Representantes muestra el período cubierto por la asistencia y la fecha de consulta de la fuente, calculados a partir de la publicación local. El listado de asistencia enlaza directamente a esa ficha. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se comprobó el enlace y las tres fechas en móvil.

- El filtro de asistencia ofrece las fechas publicadas en orden descendente, con el mismo formato del resumen de sesiones. Los enlaces con una fecha válida sin datos conservan su estado vacío. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se verificaron las opciones, la paginación, la limpieza y los enlaces por fecha.

- El resumen de sesiones enlaza cada estado con registros al listado filtrado por fecha y estado. Los estados con cero registros se muestran como texto. Los enlaces no se precargan. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se verificaron las ocho fechas y la navegación por teclado al listado filtrado.

- El directorio de fuentes incluye la ficha de asistencia de la Cámara de Representantes, localizable por institución o identificador del conjunto. Enlaza el catálogo oficial, la licencia CC BY-SA 4.0 y los registros publicados. Pasaron 94 pruebas, lint, TypeScript y build. En Chromium se verificaron la búsqueda y el enlace al listado.

- La portada muestra la cobertura de la asistencia publicada y enlaza directamente al listado y al resumen por sesión. Los totales se calculan durante el build a partir del conjunto local. Pasaron 93 pruebas, lint, TypeScript y el build. Se verificaron los enlaces por teclado y la cobertura en Chromium móvil y escritorio.

- El importador valida que cada registro tenga una URL de detalle válida y única antes de actualizar la publicación. La suite confirmó que las 1.440 rutas publicadas son válidas y únicas. Pasaron 93 pruebas, lint, TypeScript y el build de producción.

- La API de asistencia rechaza límites repetidos o con formatos ambiguos antes de consultar Neon. El límite de tiempo de 15 segundos se comparte con el diagnóstico y la API propaga la cancelación de la solicitud HTTP. Pasaron 92 pruebas, lint, TypeScript y el build. Con Neon simulado se comprobaron por HTTP el rechazo de límites inválidos, la caché de respuestas exitosas y la cancelación por cierre o plazo cumplido.

- Se añadió `npm run db:check-attendance` para comprobar el acceso de lectura a Neon con una consulta de hasta una fila y devolver solo el estado de la tabla o la conexión. Se verificaron cinco estados con respuestas simuladas y pasaron 92 pruebas, lint, TypeScript y el build. La consulta remota quedó pendiente por un fallo de resolución DNS del entorno.

- Se añadió validación automática de los PR a `main` con Node.js 24, pruebas, lint y build de producción. El flujo usa permisos de lectura, caché de npm y cancela ejecuciones reemplazadas del mismo PR.

- El detalle de asistencia enlaza otras fechas con el mismo nombre y departamento o circunscripción, ordenadas de más reciente a más antigua. También enlaza el listado filtrado por la fecha actual y la ficha oficial de la fuente. Pasaron 92 pruebas, lint, TypeScript y el build de producción. En Chromium se comprobó el orden de las fechas, el detalle enlazado y el regreso al listado filtrado.

- Se añadió un filtro exacto de departamento o circunscripción en `/asistencia`, con opciones derivadas del conjunto publicado. Conserva las etiquetas de origen y se combina con la búsqueda, la fecha y el estado al paginar. Pasaron 91 pruebas, lint, TypeScript y el build de producción. En Chromium se verificaron la selección, la paginación, la combinación y limpieza de filtros, y el rechazo de valores desconocidos o repetidos.

- Se añadió una descarga CSV de los registros minimizados desde `/asistencia/sesiones`. Incluye cinco columnas públicas, UTF-8 y escape de valores para hojas de cálculo. Los enlaces de procedencia y licencia acompañan la descarga. El build confirma que la ruta es estática. Pasaron 91 pruebas, lint y TypeScript, y Chromium descargó por teclado el archivo con los 1.440 registros.

- El importador de asistencia exige el manifiesto aprobado y valida el catálogo antes de descargar filas. Rechaza descargas que superarían 5.000 filas y sustituye el archivo publicado solo después de preparar un lote válido. Las aprobaciones del manifiesto se conservan. Pasaron 90 pruebas, lint, TypeScript, el build y la validación del manifiesto vigente. Se probaron las respuestas del catálogo y de la descarga con datos de prueba.

- Se añadió `/asistencia/sesiones` con conteos por estado para las ocho fechas de sesión publicadas. Los conteos se calculan en el build a partir del conjunto local de 1.440 registros. Cada fecha enlaza al listado filtrado y la vista cita a la Cámara de Representantes y la licencia CC BY-SA 4.0. Pasaron las 89 pruebas, lint, TypeScript y build. Se verificaron los conteos, el diseño adaptable y la navegación filtrada en Chromium.

- Se paginó `/asistencia` a 20 resultados, con filtros conservados, un formulario adaptable y sin precarga de los enlaces del listado. La API opcional usa caché de Vercel para respuestas exitosas con URL canónica.

- Se publicó la ruta `/consulta` con búsqueda, rango de fechas y paginación acotada, alimentada solo por el registro local tipado de publicaciones aprobadas. El registro está vacío porque `mv2e-prx5` sigue bloqueado por calidad/privacidad; la página explica el estado sin inventar resultados y enlaza cada registro a su fuente si se aprueba su publicación. No se conectó una API ni base de datos a la ruta pública.
- Se añadió lógica local de consulta para registros normalizados, con búsqueda de texto sin distinguir tildes, filtro por tipo/rango de fechas y paginación acotada. Rechaza referencias sin manifiesto y manifiestos que no estén completados/importados. No contiene registros de producción.
- Se definió un esquema validable para registros normalizados: identificador, tipo, título, fecha y referencia a fuente/manifiesto. El validador exige un manifiesto aprobado en derechos, calidad, privacidad e ingestión, y restringe las referencias HTTPS al dominio de esa fuente. El comando valida registros locales sin acceder a APIs ni publicar contenido; no se añadieron datos reales. La página de estado mantiene explícito que aún no hay registros importados y que no se debe desplegar todavía.
- Validación de la interfaz pública de consulta: `npm test` (35/35), `npm run lint`, `npm run typecheck`, `npm run build` y `git diff --check` aprobados. El build genera `/consulta` con renderizado parcial y no requiere variables nuevas; `.env` no se leyó ni modificó.
- Se añadió `npm run data:audit:coordinates`, una sola solicitud agregada al endpoint oficial para contar coordenadas fuera de rango. La verificación oficial del 2026-12-02 devolvió 8; la herramienta no descarga registros ni cambia la aprobación bloqueada de calidad/privacidad. No requiere credenciales.
- Validación de la auditoría: `npm test` (38/38), lint, typecheck, build y `git diff --check` aprobados; la ejecución real del comando devolvió un conteo agregado de 8. `.env` no se leyó ni modificó.
- La interfaz `/consulta` ahora expone la paginación ya disponible en la consulta local: 20 resultados por página, filtros preservados y tope de desplazamiento de 10.000; no genera peticiones externas ni agrega datos.
- La consulta pública permite filtrar por tipo usando únicamente los tipos presentes en el registro publicado aprobado; rechaza valores repetidos o no disponibles y conserva el tipo al paginar. El registro continúa vacío y no se agregó una taxonomía ni datos.
- Validación del filtro por tipo: `npm test` (38/38), `npm run lint`, `npm run typecheck`, `npm run build` y `git diff --check` aprobados. `.env` no se leyó ni modificó; no se requieren variables nuevas.
- Validación de paginación: `npm test` (38/38), `npm run lint`, `npm run typecheck`, `npm run build` y `git diff --check` aprobados. Se conservan el estado vacío y el tope de consulta existente.
- El validador del modelo ahora rechaza campos no declarados en registros normalizados y en referencias de fuente, para impedir que futuras importaciones acepten atributos personales no revisados. Añadidas pruebas para campos adicionales en ambos niveles; no se consultó la API externa ni se modificó `.env`.
- La consulta local rechaza IDs normalizados duplicados aun cuando las filas de origen sean distintas, evitando identidades ambiguas al cargar futuros registros aprobados. `npm test` pasa 40/40 y `git diff --check` pasa; lint/typecheck/build esperan la restauración de dependencias en curso. No se consultó ninguna fuente ni se modificó `.env`.
- Se añadió `npm run records:validate` como preflight manual de lotes JSON locales: exige un manifiesto aprobado, valida cada registro, rechaza listas vacías e identificadores o referencias duplicados y solo emite el manifiesto y el conteo. `npm test` pasa 45/45 y `git diff --check` pasa. Lint/typecheck/build esperan que termine la instalación compartida; faltan los ejecutables locales. No importa ni imprime filas; el manifiesto Divipole sigue bloqueado y no se usó para importar datos.
- Se añadió `npm run data:fingerprint` para calcular por streaming una huella SHA-256 y tamaño de un snapshot local, devolviendo solo el digest; rechaza archivos `.env` y no acredita fuente/licencia/calidad ni habilita ingestión. `npm test` pasa 48/48; `git diff --check`, chequeos de sintaxis de Node y parseo de `package.json` pasan. Lint/typecheck/build no pudieron ejecutarse: fallan con `eslint`, `tsc` y `next` no reconocidos, respectivamente; no se inició otra instalación de dependencias.
- Se amplió el validador de manifiestos con metadatos opcionales de snapshot (algoritmo SHA-256, digest, tamaño máximo de 32 MiB y fecha) sin importar filas ni modificar aprobaciones. Esta validación no prueba procedencia ni aprueba privacidad/calidad/derechos.
- Se añadió el chequeo local `npm run data:verify-snapshot` para comparar por streaming un snapshot con digest/tamaño registrados en su manifiesto. Rechaza cambios, metadatos ausentes y archivos `.env`, sin imprimir filas ni rutas ni aprobar ingestión.
- Se añadió `npm run data:check-source-metadata` para detectar cambios de licencia, publicador o acceso público en los metadatos oficiales de `mv2e-prx5` sin descargar filas ni aprobar derechos, calidad, privacidad o ingestión.
- Se añadió `npm run data:check-source-schema` para exigir una allowlist fuente explícita y campos requeridos antes de aceptar snapshots JSON. Rechaza campos desconocidos/faltantes sin imprimir valores ni aprobar el manifiesto actual.
- Se añadió el candidato oficial de perfiles `sjwx-dr6n` al directorio de procedencia y como manifiesto bloqueado. El catálogo atribuye el conjunto al Senado, declara CC BY-SA 4.0 y contiene 106 registros en metadatos históricos con nombres, partidos, comisiones y datos personales/contacto. No se importaron ni publicaron perfiles; calidad, privacidad e ingestión siguen bloqueadas.
- Se realizó la primera ingestión real minimizada de actividad legislativa con `48i3-vuny`: 1.440 registros públicos con nombre, partido, departamento, fecha y estado general. Se excluyeron textos médicos, resoluciones, filas incompletas y detalles sensibles. Los datos viven como publicación estática local y no requieren Neon ni llamadas externas por visita.
- Se añadió una vista individual accesible `/consulta/[id]` enlazada desde los resultados, basada exclusivamente en registros publicados aprobados. Devuelve 404 para IDs inválidos o inexistentes y no agrega datos simulados ni llamadas externas.
- Se añadió el esqueleto público `/perfiles`, limitado a registros publicados con `type=profile` y manifiestos completed/imported. Conserva búsqueda y estado vacío sin datos simulados, enlaces externos de fuente solo en registros reales o enlaces locales a consulta/fuentes.
- Se añadió un resumen accesible de filtros activos en `/consulta` y un enlace único para limpiar búsqueda, tipo, fechas y página sin hacer solicitudes externas.
- Se añadió filtro por fecha y detalle por representante/fecha en `/asistencia`, usando exclusivamente el dataset estático minimizado y enlaces CC BY-SA.

- Inspección del repositorio vacío.
- Verificación de Node.js disponible.
- Investigación inicial de fuentes oficiales gratuitas.
- Investigación inicial de proyectos open source y licencias relevantes.
- Esqueleto Next.js con TypeScript y Tailwind.
- Página pública inicial sin datos políticos inventados.
- `.gitignore`, `.env.example` y pruebas de protección de entorno.
- Aclaración de `.env.example`: ninguna variable requerida hoy; `DATABASE_URL` documentada como necesaria para la futura conexión Neon.
- `DATOS_GOV_CLAVE_ID` y `DATOS_GOV_CLAVE_SECRETA` documentadas solo como placeholders comentados; no están consumidas ni verificadas.
- `npm test`: 4 pruebas aprobadas.
- `npm run lint`: aprobado.
- `npm run typecheck`: aprobado.
- `npm run build`: aprobado; rutas `/`, `/fuentes` y `/_not-found` generadas como estáticas.
- Ficha `/fuentes` con enlace y atribución al visor histórico de Registraduría; no copia cifras ni archivos.
- Conjunto Divipole 2023 (`mv2e-prx5`) atribuido a Registraduría y publicado en Datos.gov.co; metadatos declaran licencia CC BY-SA 4.0. El endpoint JSON respondió sin autenticación el 2026-12-01.
- Confirmado con consultas agregadas: 12.922 filas y ocho filas con latitud/longitud fuera de los límites geográficos; cifras fechadas al 2026-12-01, no publicadas como resultados electorales.
- Página `/fuentes` ampliada con licencia, atribución, endpoint, cobertura y advertencia de calidad/privacidad. No se copiaron filas.
- Investigación oficial de Gemini y diseño de herramienta editorial local/manual; el modelo seleccionado para textos breves es Gemini 3.1 Flash-Lite por sus precios publicados inferiores frente a Gemini 3.5 Flash-Lite.
- Herramienta interna en preparación: límites de evidencia/salida, cita separada, revisión obligatoria, caché de resúmenes y desactivación por defecto sin clave y confirmación del nivel gratuito.
- Se añadió un modelo/manifiesto local de procedencia para `mv2e-prx5`; aún no importa filas ni activa Neon.
- Se añadió navegación accesible por teclado con enlace de salto al contenido en las páginas actuales.
- El validador de procedencia ahora bloquea estados de ingestión `ready`/`completed` hasta que derechos, calidad y privacidad estén aprobados; exige `imported=true` para `completed` y tiene pruebas de aceptación/rechazo sin llamadas externas.
- Verificación de este cambio: `npm ci` completado; `npm test` (14/14), `npm run lint`, `npm run typecheck`, `npm run build` y `npm run data:validate -- --input data/manifests/mv2e-prx5.json` aprobados. Build estático generado para `/`, `/fuentes` y `/_not-found`. No se hicieron llamadas a APIs externas durante las pruebas o el build.
- Se añadió una página pública de metodología que explica cómo se clasifican fuentes, derechos, calidad y privacidad antes de publicar datos. Incluye enlaces desde inicio y `/fuentes`; la página no carga datos ni credenciales.
- Se añadió una página 404 personalizada y accesible con recuperación hacia inicio, fuentes y metodología. No requiere variables ni carga datos externos.
- Validación actual: `npm test` 16/16, `npm run lint`, `npm run typecheck` y `npm run build` aprobados. `.env` no cambió y no se agregaron requerimientos de variables.
- Se añadió una página 404 personalizada con enlace principal al contenido, navegación hacia inicio, fuentes y metodología, sin datos ni variables nuevas.
- Se añadió una página pública de estado del MVP que informa explícitamente las capacidades disponibles, los componentes pendientes y el estado de Vercel sin publicar datos ni secretos.
- Se añadió una navegación compartida en el pie de página para mantener acceso consistente a inicio, fuentes, metodología y estado.
- Validación de la navegación compartida: `npm test` 18/18, `npm run lint`, `npm run typecheck` y `npm run build` aprobados. No cambió el archivo real `.env` ni `.env.example`.
- Se añadieron cabeceras HTTP defensivas en Next.js para bloquear MIME sniffing, framing y permisos sensibles. Validación: `npm test` 19/19, lint, typecheck y build aprobados. `.env` y `.env.example` permanecieron sin cambios.
- Se añadieron metadatos públicos compartidos en español con título templado, Open Graph, Twitter y configuración de indexación, sin inventar dominio ni variables. Validación: `npm test` 20/20, lint, typecheck y build aprobados; `.env` y `.env.example` permanecieron sin cambios.
- Se añadió una política pública `robots.txt` que permite el rastreo de todas las rutas sin declarar dominios, sitemap absoluto ni variables nuevas. Validación: `npm test` 21/21, lint, typecheck y build aprobados; `.env` y `.env.example` permanecieron sin cambios.
- Se configuraron cabeceras HTTP defensivas para todas las rutas públicas: MIME sniffing bloqueado, política de referencia restrictiva, framing bloqueado y permisos sensibles deshabilitados.
- Se añadió búsqueda GET accesible en el directorio de `/fuentes`, limitada a los metadatos documentados, con coincidencia sin distinguir tildes y sin llamadas a APIs ni consulta de filas. El estado del MVP distingue este índice de fuentes de la futura consulta de registros políticos.
- Validación de la búsqueda: `npm test` 25/25, `npm run lint`, `npm run typecheck`, `npm run build` y `git diff --check` aprobados. `/fuentes` se prerenderiza como HTML estático con resultados dinámicos bajo streaming. `.env` no cambió y esta mejora no necesita variables nuevas.

## Pendiente

- **Próximo paso de producto sin decisiones externas.** Ejecutar en tu terminal `$env:VERCEL_PROJECT_PRODUCTION_URL='memoria.example'; npm run test:production` (pendiente de `fe48714` y de los enlaces a `/metodo`); luego revisar la comprensión de la ficha de metodología en `/perfiles/[...]` y `/consulta/[id]`. No requiere servicios externos ni datos nuevos.
- **Bloqueado por decisión/revisión humana: Neon.** Confirmar la base de destino y la autorización del responsable antes de aplicar la migración `0002` o habilitar la API conectada. Después, ejecutar `npm run db:explain-attendance` antes y después y registrar `orderIndexStatus` y `usesOrderIndex` con límite 50; medir dos GET en una vista previa conectada y accesible.
- **Bloqueado por revisión humana: fuentes y datos.** No importar Divipole ni el directorio de senadores ni poblar `/consulta` hasta aprobar procedencia, derechos, calidad y privacidad aplicables. Conservar los pendientes de revisar la reutilización del archivo electoral, las direcciones/coordenadas y el esquema/versionado del snapshot; ninguna validación técnica sustituye esa revisión.

- Aclarar permisos de reutilización del archivo electoral concreto de Registraduría o seleccionar otro conjunto con licencia verificada.
- Verificar la conexión real a Neon PostgreSQL mediante `DATABASE_URL` si se habilita la API opcional.
- Implementar pipeline de procedencia.
- Mantener la consulta política general vacía hasta aprobar e integrar registros que cumplan su modelo de datos; `/perfiles` y `/asistencia` usan publicaciones estáticas independientes.
- No publicar datos de otros conjuntos hasta completar la revisión de fuente, derechos, calidad y privacidad e importar registros autorizados.
- Revisar por registro si las direcciones/coordenadas corresponden a espacios públicos o privados y documentar el fundamento para publicar campos y filas.
- Acordar y documentar un tratamiento reproducible y autorizado para las coordenadas inválidas; el conteo agregado no identifica registros ni permite inferir correcciones.
- Confirmar esquema y versión del snapshot obtenido por método autorizado, conservar trazabilidad y cumplir atribución y share-alike para adaptaciones antes de importar o mapear `mv2e-prx5`.
- Aclarar las condiciones de datos del nivel gratuito de Gemini; no enviar texto sensible, confidencial, personal o identificable. La confirmación de nivel sin facturación es manual y no la impone el código.
- Revisar por una persona cada borrador; no hay publicación automática ni uso de Gemini en rutas públicas.
