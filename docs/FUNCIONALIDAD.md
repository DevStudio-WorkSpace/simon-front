# Funcionalidad actual de SIMON

Estado de lo que el sistema hace hoy. **Cada cambio de código que altere comportamiento debe actualizar este archivo** en el mismo pull request. Si algo no está verificado, márcalo como `(sin verificar)`.

Última revisión: 2026-12-14. Base de datos: RP-TECH (ver sección 5). Verificado en el navegador con sesión de RP-TECH el mismo día (ver sección 9). Lo que sigue marcado como pendiente sale de `docs/simon-front-correcciones.md`.

## 1. Piezas

| Pieza | Ruta | Para qué |
| --- | --- | --- |
| TV | `/pantalla/TV-SALA-01` | Pantalla de la sala. Rota vistas solas. Solo lectura, salvo el control remoto. |
| Admin | `/admin` | Edita todo lo que sale en la TV. Pide correo y contraseña (ver sección 6). |
| Vistas de prueba | `/vista/<slug>`, `/vista` | Muestran una sola vista para revisarla. No controlan la TV. |

## 2. La TV

- **Rotación:** muestra las vistas activas en el orden de la configuración. Cada vista dura `secondsPerSlide` (10 s por defecto). Un reloj de rotación decide cuándo cambiar.
- **Control remoto y teclas:** flecha izquierda anterior, derecha siguiente, OK pausa o play. El estado (vista actual, pausa, tema y música) está en la fila `simon_pantalla_estado` de RP-TECH. La TV se suscribe por Realtime, así que un cambio hecho en el admin se refleja en la TV sin esperar un ciclo fijo (sin verificar en la TV real).
- **Pausa:** al pausar, la TV se queda en la vista actual. Si `pausa_hasta` ya venció, la TV vuelve a rotar sola (regla de RP-TECH, sin verificar en la TV real).
- **Tema:** claro u oscuro, guardado en `localStorage` (`simon-screen-theme`) y en RP-TECH (`simon_pantalla_estado.tema`). Con tema oscuro, `globals.css` redefine los colores blancos. Las filas alternas de servicios y puntualidad ya tienen color oscuro. El texto gris claro (`text-slate-500/600`) no está ajustado (sin verificar en la TV).
- **Paginación:** la vista de servicios pasa páginas (1/2, 2/2) antes de cambiar de vista.
- **Contador del encabezado:** las páginas internas de Servicios de hoy cuentan en el total. Con 5 vistas y 2 páginas de servicios, el indicador muestra 1/6.

## 3. Vistas que muestra la TV

Cada vista tiene su componente en `frontend/src/presentation/components/slides/`.

1. **Servicios de hoy:** lista de servicios de hoy con prioridad, hora, técnico, cliente, servicio, máquina y estado. Los urgentes van primero. Números con formato `#001`. Fila separadora **MAÑANA**. Datos en la tabla `services`. La ciudad va entre paréntesis en el nombre del cliente y se muestra en negrita; las filas de una misma ciudad quedan juntas dentro de cada grupo.
   - **Formulario de servicio (admin):** el orden de los campos es Cliente, Ciudad, **Servicio**, **Equipo**, Técnico, Hora, Prioridad, Estado y Fecha (Modalidad al final). Cliente, Ciudad, Servicio y Equipo son obligatorios; Fecha es opcional (vacía = Por agendar). La lista de Servicio es Diag., Mant., Capac., Perfil., Repar., **Inst.** (instalación) y **Activ.** (activación). El commit que la agregó dice «Act.», pero el código dice «Activ.»: confirmar cuál se quiere.
   - **Técnico (admin):** se elige de una lista de personas activas marcadas como técnico (`equipo_tecnico`), ordenada por nombre. Vacío = Sin asignar. Ya no es texto libre.
   - **Filtro (admin → TV):** en Servicios de hoy del admin, el select "Filtrar por" elige **Fecha** (Hoy, Mañana, Esta semana, Por agendar, Todas) o **Ciudad**. Se guarda en `views_config` (vista `servicios`, campo `filtroServicios`) dentro de `screen_control`, y la TV lo aplica antes de paginar. Sin filtro guardado = Hoy, como antes. El admin no filtra su propia tabla.
   - **Próximos servicios y por agendar** (vista `UpcomingServicesSlideV2`): servicios con fecha futura (después de hoy, sin terminar), agrupados por día con una barra morada; luego los **por agendar** (sin fecha). Orden: fecha, luego hora (sin hora va al final del día), y por último el número de servicio, para que dos servicios a la misma hora no cambien de lugar al refrescar. Por agendar: hora y luego número. El número que se muestra es el `numero_orden` si existe; si no, el correlativo `#0001`.
2. **Puntualidad de hoy:** quiénes llegaron a tiempo y cuántos llegaron tarde. Datos del módulo Sprint 2. Los totales por equipo están en la vista del punto 6.
3. **Puntualidad semanal y mensual:** grilla de asistencia y porcentajes. Datos del módulo Sprint 2.
   - Semanal: muestra una sola semana (9 personas por página): la que esté abierta en Asistencia → Grilla semanal. Al navegar a otra semana, la TV la sigue y la mantiene hasta que alguien pulse "Semana actual"; no vuelve sola. La TV relee esta configuración cada 10 s, sin recargar. Orden: primero Soporte técnico (llave verde, según el área de la persona) y luego el resto; dentro de cada grupo, de más a menos puntual (porcentaje a tiempo sobre días con ingreso o falta, luego más llegadas a tiempo, menos faltas y menos minutos de tardanza). Quien no tiene registros en la semana va al final de su grupo.
4. **Anuncios:** anuncios activos de la tabla `announcements`, con fecha de inicio y fin.
5. **Ranking, meta, anuncio de hoy y actividades:** vienen desactivadas por defecto (`frontend/src/domain/models/index.ts`). Se activan en Todas las vistas del admin.
6. **Comparación por equipo** (`puntualidad_equipos`, activa por defecto, orden 6): dos barras, **Técnicos** y **Resto del personal**, con cuántos llegaron a tiempo sobre los ingresos del día. Componente `PunctualityTeamsSlide`. Datos del módulo Sprint 2.

## 4. Admin: secciones

| Sección (id) | Qué hace | Dónde se guarda |
| --- | --- | --- |
| Control (`control`) | Vista actual, pausa, orden y segundos de la TV. | `screen_control` |
| Servicios (`servicios`) | Alta, edición y borrado de servicios de hoy. | `services` |
| Marcaciones (`marcaciones`) | Asistencia por día: check rápido (a tiempo, tardanza, justificado, falta), hora manual en formato 24h y botón Borrar por fila. Vista semanal y mensual. | Sprint 2, `simon_marcaciones` |
| Personal (`personal`) | Fichas de personas. Confirmar o descartar las que están por revisar. Borrar desde la ficha. | `simon_personas` |
| Novedades (`novedades`) | Falta, permiso, vacaciones, licencia, feriado o ingreso en cliente, por persona y rango de fechas. Tienen prioridad sobre la marcación. | `simon_novedades` |
| Importación (`importacion`) | Carga de marcaciones desde el huellero. | `simon_importaciones` y `simon_marcaciones` |
| Configuración (`configuracion`) | Hora de entrada (08:45), tolerancia (08:50), ingreso hasta (12:00), límite en cliente (09:30), días laborables, meta y mes de puntualidad. Botón **Restaurar datos de ejemplo** (pide confirmación y reemplaza todo en Supabase). | `simon_configuracion` |
| Vistas de prueba (`vistas`) | Enlaces a `/vista/<slug>`. | (no guarda nada) |

El admin también muestra un aviso cuando hay cambios guardándose o un guardado falló.

## 5. Datos y dónde viven

La base es **RP-TECH** (Supabase). La URL y la clave publicable vienen de `NEXT_PUBLIC_RPTECH_SUPABASE_URL` y `NEXT_PUBLIC_RPTECH_SUPABASE_ANON_KEY`; si faltan, se usan las de simon-admin (solo para compatibilidad). El proyecto de simon-admin ya no es la fuente de datos. Las tablas y funciones están descritas en `docs/tablas-rptech-para-simon.md` y `docs/contrato-vistas-simon.md` (v1.2, en el repo de RP-TECH).

| Dato | Fuente en RP-TECH | Copia local |
| --- | --- | --- |
| Servicios de hoy y próximos | `rpc simon_vista_programacion`; tabla `simon_servicios_manuales` (admin) | — |
| Puntualidad de hoy, semanal, mensual, comparación por equipo | `rpc simon_vista_puntualidad_dia`, `_semana`, `_mes` | — |
| Personal, marcaciones, novedades, notas de día | `asistencia_personas`, `asistencia_marcaciones`, `asistencia_novedades`, `asistencia_notas_dia` | — |
| Configuración de asistencia y de pantalla | `asistencia_configuracion`, `simon_configuracion` | — |
| Importación del huellero | `rpc asistencia_importar_marcaciones`; historial en `asistencia_importaciones` | — |
| Anuncios | `simon_anuncios` (Realtime) | `simon-local-announcements` (solo sin conexión) |
| Cinta (ticker) | `simon_cinta` (Realtime) | — |
| Meta del mes | `simon_metas` | — |
| Actividades y bitácora | `simon_actividades`, `simon_actividades_bitacora` | — |
| Estado de la TV (vista, pausa, tema, música) | `simon_pantalla_estado` (Realtime); vistas en `simon_pantalla_vistas` | — |
| Pantallas y vinculación del usuario de la TV | `simon_pantallas`; `rpc simon_vincular_pantalla` | — |
| Catálogos de servicio | `modalidades`, `tipos_servicio`, `lineas_maquina`, `motivos_espera`, `buscar_clientes` | — |

- **Guardado fila por fila:** cada formulario del admin hace `insert`, `update` o `delete` de su fila. Ya no se sube todo el dataset en cada guardado.
- **Límites de lectura:** `loadSimonDataset` lee hasta 1000 marcaciones y 500 novedades. Si hay más, el admin muestra datos incompletos sin avisar (pendiente: paginar o filtrar por fechas).
- **Sin conexión:** sin `NEXT_PUBLIC_RPTECH_*` (ni `NEXT_PUBLIC_SUPABASE_*`) la app usa datos locales de prueba. Nunca como respaldo en producción.

### Pendiente de migración a RP-TECH (según `docs/simon-front-correcciones.md`)

- `punctualityApi.ts` aún guarda la configuración de puntualidad en la fila `TV-SALA-01__punctuality` de `music_control`. RP-TECH ya no la usa.
- `simon_ajustar_pantalla` reemplaza `music_control` para música y tema. Hay que confirmar que toda la música y el tema pasan por ahí.
- `simon_pantalla_vistas` debe reemplazar la lectura de vistas por `screen_control.views_config`, si todavía existe ese camino.
- El ranking no tiene datos en RP-TECH; sigue en la rotación en código hasta que se quite.
- Servicios de hoy debe usar el campo `ubicacion` de RP-TECH, no la ciudad del nombre del cliente.


## 6. Acceso y seguridad

- **Inicio de sesión real** con Supabase Auth (`signInWithPassword`). Sin sesión, RP-TECH responde `42501` y no se muestran datos. Código: `frontend/src/application/store/authStore.ts`.
- **Roles** (metadatos del usuario): `coordinacion`, `gerencia`, `admin` y `pantalla`. El rol `pantalla` es el de la TV; un técnico no entra al módulo (RP-TECH responde `42501`).
- La empresa sale del usuario que inició sesión; el front no envía `empresa_id`.
- Las claves van en `frontend/.env.local` (ignorado por Git) y en las variables de Vercel del proyecto `simon-front-eight`. Solo se usa la clave publicable; nunca `service_role`.
- Pendiente: en la pestaña de login del admin, el botón **Autocompletar demo** y la contraseña de demo (`simon2026`) solo aplican sin Supabase; confirmar que no quedan en producción (sin verificar).
- Pendiente: las políticas de simon-admin son públicas (`anon`). Ya no aplican a RP-TECH, que exige sesión.


## 7. Reglas de asistencia (Sprint 2)

- A tiempo: hasta las 08:50 (tolerancia). Tardanza: desde las 08:51.
- Ingreso en cliente: límite 09:30.
- Novedades mandan sobre la marcación; la marcación manda sobre la falta con aviso.
- Las reglas viven en `frontend/src/infrastructure/mocks/sprint2/attendanceEngine.ts` y en la configuración del admin.

## 8. Problemas conocidos (al 2026-12-14)

1. **Proyecto de Vercel.** La app de producción es `https://simon-front-eight.vercel.app` y ya usa RP-TECH. El proyecto `simon-tv` (otra cuenta) sigue apuntando a simon-admin; no es el de producción.
1b. **Admin vs TV en producción.** Con la misma cuenta, la TV muestra servicios (RPC `simon_vista_programacion`) y el admin muestra la tabla vacía (`simon_servicios_manuales`). Causa sin confirmar.
2. **Pruebas:** 43 de 45 pasan. Fallan 2 pruebas de `ScreenSlides.test.tsx` ("edita el formulario y guarda solo al confirmar" y "crea números consecutivos y lleva el foco a la fila nueva").
3. **Servicios borrados en simon-admin:** la tabla `services` bajó de 16 a 12 filas entre el 11 y el 13 de diciembre. No se identificó qué servicios ni quién los borró (no hay logs de DELETE). Ver el informe del 14 de diciembre.
4. **Número de orden por posición:** en el código nuevo, `#0001`, `#0002`… se asignan por el orden de creación de la lista. Al borrar un servicio, los siguientes cambian de número.
5. **Nombre de «Activ.»:** el commit `765e43c` dice «Act.» y el código dice «Activ.». Confirmar cuál se quiere.
6. **Límites de lectura:** marcaciones (1000) y novedades (500) sin paginar (sección 5).
7. **Pendientes de migración** (sección 5, subsección "Pendiente").
8. **Texto gris en tema oscuro** sin ajustar (sin verificar en la TV).

## 9. Verificación con RP-TECH (2026-12-14)

Probado en el navegador contra `localhost:3002` con sesión iniciada en RP-TECH (cuenta de gerencia para el admin y cuenta de pantalla para la TV). Solo lectura: no se guardó ni se cambió nada.

- **Admin (`/admin`):** entra con la sesión; muestra el estado de la TV (`TV-SALA-01`), la secuencia de 8 vistas (2 activas en ese momento: Servicios de hoy y Próximos servicios), música de fondo y tema. Sin errores en consola.
- **TV (`/pantalla/TV-SALA-01`):** muestra Servicios de hoy con datos de RP-TECH (3 servicios, 0 urgentes, 1 sin técnico, 1 por cotizar). Sin errores en consola.
- **Peticiones de red:** el registro del navegador no mostró llamadas a `rest/v1` durante la sesión (el registro se reinició al navegar). No se verificó el host de cada llamada.
- **Pendiente de verificar:** guardar cambios desde el admin, pausa y siguiente en la TV, Realtime y las vistas de puntualidad (están ocultas en la secuencia actual).

### Producción (`https://simon-front-eight.vercel.app`), 2026-12-14

- Con sesión de la cuenta de pantalla: la TV muestra Servicios de hoy (3 servicios) y Próximos servicios (1 solicitud) desde RP-TECH (RPC `simon_vista_programacion`).
- Con la misma cuenta, el admin muestra la vista de Servicios de hoy vacía ("No hay servicios"), Personal y Asistencia sin filas. Las tablas se leen directamente (`simon_servicios_manuales`, `asistencia_personas`). Causa sin confirmar (permisos o datos).
- El admin muestra la cuenta con rol "coordinacion", no "pantalla".
- Solo lectura. No se guardó nada.

### Admin en producción: cada sección (2026-12-14, cuenta `pantalla1@rptech.com`, solo lectura)

| Sección | Qué se ve | Observación |
| --- | --- | --- |
| Todas las vistas (Control de TV) | TV-SALA-01: 2 vistas activas (Servicios de hoy, Próximos), música sonando, tema, secuencia de 8 vistas (6 ocultas) | Coincide con lo que muestra la TV. |
| Servicios de hoy | Resumen en 0 y "No hay servicios. Creá el primero." | La TV muestra 3 servicios con la misma cuenta. **No coincide.** |
| Asistencia | Registro de marcaciones con tabla vacía | Sin personal cargado. |
| Personal | Tabla sin filas | Sin personal cargado. |
| Huellero | Subir CSV y botón **"Cargar CSV de prueba"** | El botón de prueba escribe en RP-TECH. No se pulsó. |
| Meta del mes | 1 meta, diciembre 2026, en progreso, 68 % | Visible en TV. |
| Anuncio de hoy | 3 anuncios activos, 0 ocultos | En la TV aparecen dentro de la rotación (vista de Anuncios, oculta por defecto). |
| Actividades internas | Sin actividades, bitácora 0 registros | |
| Vistas de prueba | Iframe de la página principal con botones Recargar y Abrir aparte | Es solo una vista previa. |
| Configuración | Horario (08:45 / 08:50 / 12:00 / 09:30), fuente "Ambas", días laborables, texto de meta, nombres cortos | **"Usuario de la TV" dice "Sin usuarios con rol pantalla disponibles"**; solo gerencia puede vincularlo. |

Causa probable del admin vacío (no confirmada): el menú de la cuenta muestra el rol **coordinacion**, no **pantalla**. Con ese rol, RP-TECH puede devolver vacío las tablas de servicios y personal, y la lista de usuarios de pantalla. La TV usa una función del servidor, y por eso sí muestra servicios. RP-TECH debe confirmar los metadatos de la cuenta y las políticas de lectura.
