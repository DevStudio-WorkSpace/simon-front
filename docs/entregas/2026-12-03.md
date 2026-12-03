# Informe de entrega - frontend SIMON

Este informe cubre únicamente el repositorio `simon-front`. El backend, la base de datos y los conectores se describen desde el punto de vista de lo que consume el frontend, no como implementación propia. El código fuente se entrega en el bundle y el ZIP generados desde `main`.

## Versión entregada

- Repositorio: `simon-front` (Next.js + TypeScript).
- Rama: `main`.
- Hash del último commit: `daa4a456b6a6235aaa5894bdca85468caae5b88f`.
- Fecha de entrega: 2026-12-03.
- Bundle: `simon-front_2026-12-03.bundle` (2,634,179 bytes).
- ZIP: `simon-front_2026-12-03.zip` (617,403 bytes).

El hash declarado se verifica con `git rev-parse HEAD` sobre `main`. El informe se mantiene fuera del commit para que el hash declarado coincida exactamente con `HEAD`; el bundle y el ZIP se generan desde ese mismo commit.

## Tareas

Estados usados: completada, en curso, no iniciada y no aplica al frontend. Las tareas marcadas como no aplica corresponden a backend o infraestructura y se informan en `simon-back`; aquí solo se documenta el lado del frontend que las consume.

| Tarea        | Estado                     | Commits principales                                                                        | Archivos principales                                                                                                                                                                              | Verificación                                                                                                       |
| ------------ | -------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| SIMON-S1-T01 | Completada                 | `41770fa`, `d4058f6`, `7597d02`                                                            | `frontend/package.json`, `frontend/tsconfig.json`, `frontend/eslint.config.mjs`, `frontend/.prettierrc.json`, `frontend/vitest.config.ts`, `.github/workflows/ci.yml`, `frontend/.env.example`      | `npm ci`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`                  |
| SIMON-S1-T02 | No aplica al frontend      | —                                                                                          | No hay migraciones ni Supabase CLI en este repositorio. El frontend consume Supabase por variables de entorno.                                                                                    | Se informa en `simon-back`.                                                                                        |
| SIMON-S1-T03 | En curso (parcial)         | `e81f92d`, `d8dd584`, `0ffe05f`                                                            | `frontend/src/infrastructure/mocks/*`, `frontend/src/lib/*Storage.ts`                                                                                                                             | `npm test`; datos ficticios en mocks y persistencia local para pruebas.                                            |
| SIMON-S1-T04 | En curso (parcial)         | `f4e52af`, `54b185a`, `7963e17`                                                            | `docs/arquitectura.md`, `docs/verificacion.md`, `README.md`                                                                                                                                       | Revisión manual. Faltan `docs/contratos/rp-tech.md`, `docs/contratos/sinot.md` y `docs/contratos/notas-sheet.md`.   |
| SIMON-S1-T05 | No aplica al frontend      | —                                                                                          | El frontend consume las vistas con `HttpScreenRepository`.                                                                                                                                        | Se informa en `simon-back`.                                                                                        |
| SIMON-S1-T06 | En curso (lado frontend)   | `b4ac2bd`, `ec367bc`                                                                       | `frontend/src/application/store/screenPlayerStore.ts`, `frontend/src/infrastructure/supabase/screenControlApi.ts`, `frontend/src/application/hooks/useRemoteControlKeyboard.ts`                    | `npm test`; envío de `POST /pantallas/{codigo}/ordenes` y control compartido por Supabase/localStorage.            |
| SIMON-S1-T07 | En curso (lado frontend)   | `0ffe05f`                                                                                  | `frontend/src/presentation/components/admin/ActivitiesEditor.tsx`, `frontend/src/lib/activitiesStorage.ts`, `frontend/src/app/admin/page.tsx`                                                     | `npm test`; creación, edición, validación y bitácora desde el admin.                                               |
| SIMON-S1-T08 | No aplica al frontend      | —                                                                                          | El frontend trabaja con datos de prueba con el mismo contrato.                                                                                                                                    | Se informa en `simon-back`.                                                                                        |
| SIMON-S1-T09 | No aplica al frontend      | —                                                                                          | El frontend solo muestra el top 3 del ranking que entrega la API.                                                                                                                                 | Se informa en `simon-back`.                                                                                        |
| SIMON-S1-T10 | No iniciada                | —                                                                                          | No hay evidencia de despliegue en Hetzner desde este repositorio.                                                                                                                                 | No verificable en este frente.                                                                                     |
| SIMON-S1-T11 | Completada                 | `b4ac2bd`, `82ebe4d`, `a9e3e94`                                                             | `frontend/src/app/pantalla/[codigo]/page.tsx`, `frontend/src/presentation/components/layout/ScreenContainer.tsx`, `frontend/src/application/hooks/useRemoteControlKeyboard.ts`, `screenPlayerStore.ts` | `npm test` (teclado y rotación) y prueba manual en navegador.                                                      |
| SIMON-S1-T12 | Completada                 | `82ebe4d`, `e81f92d`, `1305bbe`                                                             | `frontend/src/presentation/components/slides/ServicesSlide.tsx`, `PunctualitySlide.tsx`, `frontend/src/lib/serviceDays.ts`                                                                        | `npm test`; pruebas de tablas y paginación de servicios.                                                           |
| SIMON-S1-T13 | Completada                 | `e81f92d`                                                                                  | `frontend/src/presentation/components/slides/RankingSlide.tsx`, `GoalSlide.tsx`                                                                                                                   | `npm test`; verificación visual en navegador.                                                                      |
| SIMON-S1-T14 | Completada                 | `e81f92d`                                                                                  | `frontend/src/presentation/components/slides/AnnouncementSlide.tsx`, `ActivitiesSlide.tsx`                                                                                                       | `npm test`; verificación visual en navegador.                                                                      |
| SIMON-S1-T15 | Completada con desviación  | `7926727`, `ec367bc`, `bc36f40`, `0ffe05f`                                                  | `frontend/src/app/admin/page.tsx`, `frontend/src/presentation/components/admin/*`, `frontend/src/application/store/authStore.ts`                                                                  | `npm test` y prueba manual; login simulado, no Supabase Auth.                                                      |
| SIMON-S1-T16 | No iniciada                | —                                                                                          | Faltan `docs/instalacion-tv.md` y `docs/pruebas/mvp.md`.                                                                                                                                          | No verificable.                                                                                                    |

### Trabajo adicional al alcance original

| Mejora                                              | Commits                                                       | Archivos principales                                                                                          |
| --------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Playlist de YouTube en segundo plano                | `86d981f`, `1b83d25`, `e389780`, `d38e1ea`, `f3c8c16`, `7c31406` | `frontend/src/presentation/components/layout/BackgroundPlaylist.tsx`, `frontend/src/infrastructure/supabase/musicApi.ts` |
| Vistas de puntualidad semanal y mensual             | `d8dd584`, `b17f789`, `5687ab7`, `7baa9cf`                     | `frontend/src/presentation/components/slides/PunctualityPeriodSlide.tsx`, `frontend/src/infrastructure/mocks/punctuality.mock.ts` |
| Tema claro/oscuro sincronizado con la TV            | `d4c5e2a`, `5e36e8d`                                          | `frontend/src/lib/screenTheme.ts`, `frontend/src/infrastructure/supabase/screenThemeApi.ts`, `frontend/src/app/globals.css`, `docs/migracion-tema-oscuro.sql` |
| Control remoto y control compartido de la TV        | `b4ac2bd`, `ec367bc`, `1e622db`                                | `frontend/src/application/store/screenPlayerStore.ts`, `frontend/src/infrastructure/supabase/screenControlApi.ts` |
| Rediseño del panel `/admin` y editores completos    | `0ffe05f`                                                     | `frontend/src/app/admin/page.tsx`, `frontend/src/presentation/components/admin/*`, `frontend/src/lib/*Storage.ts` |
| Columnas Día/Fecha/Mes y orden por hora             | `831abaa`, `faf5ba8`                                          | `frontend/src/lib/serviceDays.ts`, `ServicesSlide.tsx`, `PunctualitySlide.tsx`                                 |

### Distribución del trabajo por integrante

- Flavio Silva: armó la estructura principal del administrador y la primera versión de las vistas de la TV. Sus commits iniciales (`0eb0e63`, `769cd3e`) dejaron la base visual sobre la que trabajó el resto del equipo.
- Paolo Lopez: ajustó las vistas al documento principal, completó y compactó las seis vistas de TV, aplicó la fuente Montserrat y el navbar, conectó anuncios y servicios a Supabase, implementó el control de TV compartido por Supabase y la música administrable, y dejó Puntualidad de hoy mostrando solo datos del día.
- Samir Ochoa: implementó la base de T01 y T04, la playlist de YouTube en segundo plano, el comportamiento del control remoto, las vistas de puntualidad semanal y mensual con sus gráficos y datos, el tema claro/oscuro sincronizado con la TV, los ajustes de tamaño de letra y la integración final de `version-diseno` en `main`.
- Luis Cajacuri: rediseñó el panel `/admin` completo con sidebar colapsable y menú móvil, unificó el sistema visual de las siete secciones, rehízo Control de TV y Asistencia, creó los editores de Marquesina, Meta Comercial y Actividades/Bitácora, mejoró Servicios y Anuncios, agregó el modo local con `localStorage` y la sincronización con la TV, y dejó la validación con TypeScript, ESLint, Prettier y los 38 tests.
- Mathias Vargas: agregó las columnas Día, Fecha y Mes, el orden por hora de llegada y el orden de servicios con los terminados al final, junto con las pruebas de ambas tablas y la reutilización de formateadores `Intl` de fechas.

## Resultados

Entorno local: Windows, Node.js v24.18.0, npm 11.16.0. La integración continua usa Node.js 20.x.

| Comando                | Resultado                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`               | Correcto. Instala desde `package-lock.json`. Avisos informativos de paquetes deprecados y del script de `esbuild`.           |
| `npm run format:check` | Correcto. Todos los archivos cumplen Prettier.                                                                               |
| `npm run lint`         | Correcto. Cero errores y cero advertencias.                                                                                  |
| `npm run typecheck`    | Correcto. `tsc --noEmit` sin errores.                                                                                        |
| `npm test`             | Correcto. 8 archivos de prueba, 38 pruebas aprobadas, 0 fallidas.                                                            |
| `npm run build`        | Correcto. Compila y genera las rutas `/`, `/_not-found`, `/admin` y `/pantalla/[codigo]`. First Load JS compartido: 103 kB.    |

Archivos de prueba incluidos:

- `frontend/src/lib/serviceDays.test.ts` (6 pruebas).
- `frontend/src/lib/utils.test.ts` (2 pruebas).
- `frontend/src/infrastructure/repositories/HttpScreenRepository.test.ts` (3 pruebas).
- `frontend/src/infrastructure/repositories/MockScreenRepository.test.ts` (4 pruebas).
- `frontend/src/application/store/screenPlayerStore.test.ts` (8 pruebas).
- `frontend/src/application/hooks/useRemoteControlKeyboard.test.tsx` (2 pruebas).
- `frontend/src/presentation/components/layout/BackgroundPlaylist.test.tsx` (6 pruebas).
- `frontend/src/presentation/components/slides/ScreenSlides.test.tsx` (7 pruebas).

Verificación sobre un clon limpio del bundle:

| Paso             | Resultado                                                                 |
| ---------------- | ------------------------------------------------------------------------- |
| `git clone`      | Correcto. `HEAD` del clon: `daa4a456b6a6235aaa5894bdca85468caae5b88f`.     |
| `npm ci`         | Correcto.                                                                |
| `npm test`       | Correcto. 38 pruebas aprobadas.                                          |
| `npm run build`  | Correcto. Rutas generadas: `/`, `/_not-found`, `/admin`, `/pantalla/[codigo]`. |

## Base de datos

Este repositorio no contiene migraciones ni Supabase CLI. El frontend consume Supabase de forma opcional cuando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` están configuradas; en la entrega el modo por defecto es `mock`, por lo que no se requiere base de datos para levantar la aplicación.

Tablas y estructuras que consume el frontend:

| Tabla o estructura        | Uso en el frontend                                                                                         | Operaciones                                  |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `screen_control`          | Estado compartido de la TV: pausa, vista actual, configuración de vistas y tema. Una fila por `screen_code`. | `select`, `upsert`                           |
| `music_control`           | Estado de la playlist de música y fila oculta `<codigo>__theme` como respaldo del tema.                     | `select`, `upsert`                           |
| `services`                | Servicios del día que edita el administrador.                                                              | `select` ordenado por `order_number`, `upsert`, `delete` |
| `service_board`           | Tablero de servicios usado por el editor local.                                                            | `select`                                     |
| `announcements`           | Anuncios del día que edita el administrador.                                                               | `select`, `upsert`, `delete`                 |

Persistencia local usada cuando Supabase no está configurado:

- `simon-screen-control`: pausa, vista actual, configuración de vistas y tema.
- `simon-screen-theme`: tema claro u oscuro.
- `simon-activities-data`: actividades internas y bitácora.
- `simon-goal-data`: meta comercial del mes.
- `simon-punctuality-data` y `simon-punctuality-arrivals`: puntualidad y llegadas.
- `simon-ticker-items`: mensajes manuales de la marquesina.
- `simon-auth-session`: sesión del administrador.

`docs/migracion-tema-oscuro.sql` es una migración opcional para agregar `screen_control.theme`. Si no se ejecuta, el tema se guarda en la fila oculta de `music_control`. No se incluyen políticas RLS ni el modelo completo porque corresponden al repositorio `simon-back`.

## API

Endpoints HTTP que consume el frontend mediante `HttpScreenRepository`. Las rutas son las del contrato documentado en `docs/arquitectura.md` y deben confirmarse con el backend antes de la integración definitiva.

| Método | Ruta                                                     | Quién la llama             | Uso                                              |
| ------ | -------------------------------------------------------- | -------------------------- | ------------------------------------------------ |
| `GET`  | `/pantallas/{codigo}/datos`                              | TV                         | Paquete completo de la pantalla.                 |
| `GET`  | `/pantallas/{codigo}/estado`                             | TV                         | Estado actual para la suscripción.               |
| `GET`  | `/pantallas/{codigo}/sincronizacion`                     | TV                         | Estado de conexión y reintentos.                 |
| `GET`  | `/pantallas/{codigo}/vistas/servicios`                   | TV                         | Métricas y servicios visibles.                   |
| `GET`  | `/pantallas/{codigo}/vistas/puntualidad`                 | TV                         | Puntualidad del día.                             |
| `GET`  | `/pantallas/{codigo}/vistas/puntualidad-semana`          | TV                         | Puntualidad de la semana (vista adicional).      |
| `GET`  | `/pantallas/{codigo}/vistas/puntualidad-mes`             | TV                         | Puntualidad del mes (vista adicional).           |
| `GET`  | `/pantallas/{codigo}/vistas/ranking`                     | TV                         | Top 3 del mes.                                   |
| `GET`  | `/pantallas/{codigo}/vistas/meta`                        | TV                         | Porcentaje e hitos de la meta.                   |
| `GET`  | `/pantallas/{codigo}/anuncios`                           | TV                         | Anuncios vigentes.                               |
| `GET`  | `/pantallas/{codigo}/vistas/actividades`                 | TV                         | Actividades y bitácora resumida.                 |
| `GET`  | `/pantallas/{codigo}/actividades/bitacora`               | Administrador              | Bitácora completa.                               |
| `GET`  | `/pantallas/{codigo}/actividades/{id}/bitacora`          | Administrador              | Bitácora de una actividad.                       |
| `GET`  | `/pantallas/{codigo}/marquesina`                         | TV                         | Mensajes vigentes de la marquesina.              |
| `POST` | `/pantallas/{codigo}/ordenes`                            | Control remoto, botonera o administrador | Orden de anterior, siguiente, pausa, play o ir a una vista. |
| `PATCH`| `/pantallas/{codigo}/datos`                              | Administrador              | Actualización de datos sin recargar la TV.       |

Ejemplo de orden:

```json
POST /pantallas/TV-SALA-01/ordenes
{
  "accion": "ir_a",
  "vista": 3
}
```

Además del contrato HTTP, el frontend usa Supabase cuando está configurado:

- `screen_control`: lectura y escritura del estado compartido de la TV.
- `music_control`: playlist, pista actual, reproducción y fila oculta del tema.
- `services`, `service_board` y `announcements`: lectura y edición desde el administrador.

No se implementan endpoints de backend en este repositorio.

## Conectores

| Fuente                 | Estado en el frontend                                                                 | Última sincronización exitosa |
| ---------------------- | ------------------------------------------------------------------------------------- | ----------------------------- |
| RP-TECH                | No hay conector real. El frontend consume datos de prueba con el mismo contrato.      | No aplica.                    |
| SINOT                  | No hay conector real. La puntualidad se alimenta de mocks y de `localStorage`.        | No aplica.                    |
| Google Sheet de notas  | No hay conector real. No se muestra en las vistas de esta entrega.                    | No aplica.                    |
| Supabase               | Opcional. Solo se activa si las variables `NEXT_PUBLIC_SUPABASE_*` están configuradas. | No configurada en la entrega. |
| YouTube (playlist)     | Playlist pública embebida con la IFrame API para música de fondo.                     | Depende de la disponibilidad de YouTube. |

En la entrega, `.env.local` usa `NEXT_PUBLIC_DATA_SOURCE=mock`. El modo local permite probar el administrador y la TV sin Supabase, pero la sincronización entre dispositivos distintos requiere Supabase o el backend real.

## Vistas

Orden por defecto definido en `DEFAULT_VIEWS_CONFIG`:

| Orden | Vista                        | Tipo                  | Estado        | Observación                                              |
| ----- | ---------------------------- | --------------------- | ------------- | -------------------------------------------------------- |
| 1     | Servicios de hoy             | `servicios`           | Implementada  | Incluye paginación de nueve en nueve y terminados al final. |
| 2     | Ranking del mes              | `ranking`             | Implementada  | Muestra solo el top 3.                                    |
| 3     | Puntualidad de hoy           | `puntualidad`         | Implementada  | Solo datos del día.                                       |
| 4     | Puntualidad de la semana     | `puntualidad_semana`  | Implementada  | Vista adicional no contemplada en las seis aprobadas.     |
| 5     | Puntualidad del mes          | `puntualidad_mes`     | Implementada  | Vista adicional no contemplada en las seis aprobadas.     |
| 6     | Meta del mes                 | `meta`                | Implementada  | Porcentaje e hitos, sin montos.                           |
| 7     | Anuncio de hoy               | `anuncio`             | Implementada  | Rotación de anuncios vigentes dentro del tiempo de la vista. |
| 8     | Actividades internas         | `actividades`         | Implementada  | Título, indicadores, tabla y actividad disponible.        |

Diferencias con el documento de vistas aprobadas:

- Se agregaron dos vistas de puntualidad (semana y mes) que no forman parte de las seis vistas aprobadas.
- Se agregó el tema claro/oscuro, que cambia la apariencia de la TV y del administrador.
- Se agregó música de fondo con una playlist de YouTube.
- El control remoto puede operar por HTTP o por el estado compartido de Supabase/localStorage, según la configuración.
- No se modificó la estructura de contenido de las seis vistas aprobadas: cabecera, línea de progreso, contenido central y franja inferior se mantienen.

No se realizó una auditoría píxel por píxel de los tamaños mínimos de texto (28 px) y números principales (80 px) en esta entrega; queda como verificación pendiente para la revisión en el televisor.

## Desviaciones

1. Se entregaron ocho vistas en lugar de las seis aprobadas. Las vistas de puntualidad semanal y mensual se agregaron para mostrar gráficos y datos consolidados; no estaban en el alcance original.
2. Se agregó una playlist de YouTube en segundo plano, con control desde el administrador. No estaba contemplada en el documento del sprint.
3. Se agregó el tema claro/oscuro sincronizado entre el administrador y la TV. No estaba contemplado en el documento del sprint.
4. El control remoto no depende únicamente de `POST /pantallas/{codigo}/ordenes`: también puede sincronizarse por `screen_control` de Supabase o por `localStorage`. Esto permite probar sin backend, pero difiere del flujo aprobado, donde el backend es la única fuente de verdad.
5. El login del administrador es simulado: `authStore.login` acepta cualquier correo y una contraseña de al menos cuatro caracteres, y guarda la sesión en `localStorage`. No usa Supabase Auth ni permisos RLS.
6. El esquema de commits A, B y C solo se siguió en T01 y T04. Las tareas posteriores se integraron con commits directos o mensajes convencionales, sin las tres etapas por tarea.
7. El informe se mantiene fuera del commit para que el hash declarado coincida con `HEAD`; el bundle y el ZIP contienen el código de `main`, no el informe.
8. Se agregaron secciones y editores no previstos en el alcance mínimo del administrador: Marquesina, Meta Comercial, Actividades con bitácora, rediseño con sidebar y modo local.

## Problemas abiertos y bloqueos

| Problema                                                              | Qué lo detiene                                                                 | Qué se necesita                                                                 | De quién                     |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ---------------------------- |
| T16 no está documentada                                               | No existen `docs/instalacion-tv.md` ni `docs/pruebas/mvp.md`.                  | Guía de instalación en Android TV y registro de las tres pruebas del televisor. | Frontend 1 / coordinación    |
| No hay backend ni API real disponible                                 | El repositorio solo contiene el frontend.                                      | Backend desplegado con los endpoints del contrato y datos reales.               | Backend 1 y Backend 2        |
| No hay conectores reales de RP-TECH, SINOT ni Sheet                   | Faltan accesos y formatos acordados.                                           | Credenciales de solo lectura y contratos definitivos.                           | Coordinación y equipos externos |
| La sincronización entre dispositivos distintos no funciona en modo mock | `localStorage` solo comparte estado en el mismo navegador y origen.            | Supabase configurado o backend con estado compartido.                           | Backend / coordinación       |
| La reanudación automática de la pausa a los 10 minutos no está en el frontend | Corresponde a la lógica de órdenes del backend (T06).                          | Implementación y configuración en el backend.                                   | Backend 1                    |
| El login no es real                                                    | No hay Supabase Auth ni backend de autenticación conectado.                    | Autenticación con Supabase Auth, RLS y cuentas autorizadas.                     | Backend 1 y coordinación     |
| No se verificó el MVP en el televisor                                  | Falta acceso al televisor y la app de kiosco.                                  | Televisor disponible, app de kiosco configurada y pruebas de cuatro horas.      | Coordinación                 |
| RP-TECH no tiene campo de prioridad                                    | Depende del sistema externo.                                                   | Definición de prioridad o regla provisional aprobada.                          | Gerencia y equipo de RP-TECH |

## Preguntas para decidir

| Decisión                                              | Opciones                                                                 | Recomendación                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| ¿Se mantienen las ocho vistas?                        | Mantener las seis aprobadas o conservar las dos adicionales de puntualidad. | Confirmar con el cliente antes de la revisión en el televisor.                |
| ¿Se aprueba la playlist de YouTube?                   | Mantenerla, quitarla o reemplazarla por otra fuente de audio.             | Validar en el televisor y confirmar derechos de uso de la playlist.           |
| ¿Se aprueba el tema claro/oscuro?                     | Mantener solo el tema claro aprobado o conservar el cambio de tema.       | Confirmar que el tema oscuro no altera la identidad visual aprobada.          |
| ¿Cuál es la fuente de verdad del control remoto?      | Solo backend, solo Supabase o HTTP con respaldo local.                    | Backend como fuente única en producción; local solo para pruebas.             |
| ¿Se implementa autenticación real en el administrador? | Login simulado o Supabase Auth con RLS.                                   | Supabase Auth con permisos por rol antes de producción.                       |
| ¿Qué período y fuente usan las vistas de semana y mes? | Datos de SINOT, mocks o consolidado manual.                               | Definir con coordinación y con el equipo de SINOT.                            |
| ¿Cómo se maneja la prioridad de servicios?            | Esperar el campo de RP-TECH o usar una regla provisional.                 | Regla provisional documentada y configurable hasta que RP-TECH agregue el campo. |

## Archivos generados con IA

| Ruta                          | Herramienta                | Qué se revisó y probó a mano                                                                 |
| ----------------------------- | -------------------------- | -------------------------------------------------------------------------------------------- |
| `docs/entregas/2026-12-03.md` | OpenCode (asistente de IA) | Se contrastó contra el repositorio: commits, autores, rutas, tablas, endpoints y resultados de `npm test` y `npm run build`. |

No se identifican otros archivos de esta entrega generados con IA. El código y la documentación previa fueron producidos por el equipo y se validaron con las herramientas del proyecto.

## Autocomprobación

- [x] `git bundle verify` indica que el bundle está completo. El bundle contiene 14 referencias y registra el historial completo.
- [x] Al clonar el bundle en una carpeta nueva, `npm ci`, `npm test` y `npm run build` terminan sin errores.
- [x] `git ls-files` no muestra `.env`, imágenes de prueba, PDF, videos ni datos reales. Solo aparecen `frontend/.env.example` (plantilla sin valores reales) y `frontend/public/go-service-latam.png` (logo permitido).
- [x] El bundle pesa 2,634,179 bytes (menos de 5 MB) y el ZIP pesa 617,403 bytes (menos de 10 MB).
- [x] El listado del ZIP no muestra `node_modules`, `.next`, `dist` ni `.env`. Contiene 127 archivos.
- [x] El hash del informe coincide con `git rev-parse HEAD`: `daa4a456b6a6235aaa5894bdca85468caae5b88f`.
- [x] No se envían `.env`, `node_modules`, `.next`, `dist`, capturas, videos ni datos reales.
