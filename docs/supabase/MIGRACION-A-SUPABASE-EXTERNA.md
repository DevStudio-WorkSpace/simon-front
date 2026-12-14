# Migración a la Supabase externa

> **Superada (2026-12-14).** La base de RP-TECH ya tiene las tablas y funciones de SIMON. Las fases B (crear esquema) y C (copiar datos) de esta guía **no se hacen**: chocan con tablas que ya existen en RP-TECH y dejarían expuesto al personal. Ver `docs/simon-front-correcciones.md`, sección 0.

Guía para quien vaya a mover SIMON de `simon-admin` a la Supabase externa (la que comparte RP-TECH). Está pensada para que otra persona o un agente que no conozca el proyecto pueda empezar con esta sola guía.

Estado al 2026-12-11. Supuesto de partida: **la Supabase externa reemplazará a `simon-admin` y tendrá todo lo que hoy tiene `simon-admin`, más las funciones `simon_vista_*` de RP-TECH.** Si ese supuesto cambia, revisar la sección 8.

Fuentes de verdad, en orden de prioridad:
1. El código en `frontend/src/infrastructure/supabase/` y `frontend/src/domain/models/`. Es lo que realmente se lee y se escribe.
2. `docs/supabase/esquema.sql`: esquema exportado de `simon-admin` el 2026-12-07.
3. `docs/contrato-vistas-simon.md`: contrato de las funciones `simon_vista_*`.
4. `docs/supabase/BASE-DE-DATOS.md`: estado y pedidos a RP-TECH.

---

## 1. Qué usa la app

La app habla con Supabase solo por la API REST de PostgREST (`@supabase/supabase-js`) con la clave publicable `anon`. **No usa** autenticación de Supabase, Storage, Realtime, Edge Functions ni consultas paginadas (`range`/`limit`).

### 1.1 Variables de entorno

| Variable | Dónde se lee | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `infrastructure/supabase/client.ts` | URL del proyecto. Sin ella (o sin la clave) la app usa datos locales. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `infrastructure/supabase/client.ts` | Clave publicable. Nunca `service_role`. |
| `NEXT_PUBLIC_DATA_SOURCE` | `screenPlayerStore.ts`, `ScreenRepositoryFactory.ts`, `SupabaseModuleRepository.ts` | `mock` o `api`. |
| `NEXT_PUBLIC_API_BASE_URL` | `ScreenRepositoryFactory.ts`, `HttpScreenRepository.ts` | Backend HTTP (modo `api`). |
| `NEXT_PUBLIC_RPTECH_SUPABASE_URL` / `_ANON_KEY` | Reservadas en `.env.example`; **sin uso en código** | Pensadas para la base de RP-TECH. Hoy no están conectadas. |

Las variables `NEXT_PUBLIC_*` se incrustan en el build. Si cambian, hay que volver a desplegar en Vercel.

### 1.2 Tablas y filas que se leen o escriben

| Tabla | Archivo que la usa | Lectura | Escritura |
|---|---|---|---|
| `services` | `servicesApi.ts` | `select *` ordenado por `order_number` | `upsert` por `id`; `delete` por `id` |
| `service_board` | `servicesApi.ts` | fila `id = 1`, columna `pending_followup_count` | `upsert` fila `id = 1` (contador legacy) |
| `announcements` | `announcementsApi.ts` | listado | `upsert` y `delete` por `id` (uuid) |
| `screen_control` | `screenControlApi.ts` | fila por `screen_code` (`TV-SALA-01`) | `upsert` por `screen_code`; reintenta con fila base si falla |
| `music_control` | `musicApi.ts` | fila por `screen_code` | `upsert` por `screen_code` |
| `music_control` (filas ocultas) | `punctualityApi.ts`, `screenThemeApi.ts` | fila `TV-SALA-01__punctuality` (JSON en `playlist_id`) y `TV-SALA-01__theme` (texto en `playlist_id`) | `upsert` por `screen_code` |
| `simon_configuracion` | `simonApi.ts` | fila `id = 1`, columna `data` (jsonb) | `upsert` fila `id = 1` |
| `simon_personas` | `simonApi.ts` | `select *` ordenado por `nombre_mostrar` | `upsert` por `id`; `delete` por `id` |
| `simon_marcaciones` | `simonApi.ts` | `select *` **sin paginar** | `upsert` por `id`; `delete` por `id` |
| `simon_novedades` | `simonApi.ts` | `select *` **sin paginar** | `upsert` por `id`; `delete` por `id` |
| `simon_servicios_manuales` | `simonApi.ts` | `select *` ordenado por `fecha`, `hora` | `upsert` por `id`; `delete` por `id` |
| `simon_importaciones` | `simonApi.ts` | `select *` ordenado por `fecha` desc | `upsert` por `id`; `delete` por `id` |
| `simon_motivos_sin_registro` | `simonApi.ts` | `select *` **sin paginar** | `upsert` por (`persona_id`, `fecha`); `delete` por (`persona_id`, `fecha`) |

### 1.3 Funciones RPC

| Función | Quién la llama | Estado en `simon-admin` |
|---|---|---|
| `simon_vista_programacion(p_pantalla, p_fecha)` | `SupabaseModuleRepository.getVistaProgramacion` → `SlideRenderer` (Servicios de hoy de la TV) | **No existe.** La TV cae a la tabla `services`. |
| `simon_vista_puntualidad_dia(p_pantalla, p_fecha)` | Definida en `SupabaseModuleRepository`; **ninguna pantalla la llama** | No existe |
| `simon_vista_puntualidad_semana(p_pantalla, p_lunes)` | Definida; **sin llamadas** | No existe |
| `simon_vista_puntualidad_mes(p_pantalla, p_anio, p_mes)` | Definida; **sin llamadas** | No existe |
| `simon_importar_marcaciones(p_archivo, p_filas)` | Definida; **sin llamadas** (la importación usa `upsert` directo) | No existe |
| `simon_orden(p_pantalla, p_accion, p_vista)` | Definida; **sin llamadas** | No existe |
| `simon_vista_proximos(p_pantalla, p_fecha)` | **Sin código** (solo en el contrato) | No existe |

El contrato de cada función está en `docs/contrato-vistas-simon.md`. Los tipos TypeScript de las respuestas están en `frontend/src/domain/models/sprint2.ts` (sección 1 en adelante).

**Importante:** las funciones que no tienen llamadas no bloquean nada; se pueden implementar con el contrato o retirar del contrato sin romper la app. Solo `simon_vista_programacion` cambia lo que ve la TV.

---

## 2. Formas de datos que la base debe respetar

### 2.1 `services` (Servicios de hoy, Sprint 1)

- `id` es `text` generado por la app. Debe ser único.
- `service_date` es `date NOT NULL` en `simon-admin`. Un servicio "por agendar" se guarda con el centinela `9999-12-31`. `servicesApi.ts` primero intenta guardar `null` y, si Postgres rechaza la fila (código `23502`), reintenta con el centinela. **La base externa debe decidir una sola forma**: si acepta `NULL`, mejor; si no, el centinela y quitar el reintento.
- Estados válidos (CHECK `services_state_check`): `atendiendo`, `programado`, `espera_repuesto`, `sin_tecnico`, `terminado`, `cotizar`.
- Prioridad: `urgente`, `programado` (la app muestra «Normal» para `programado`).
- Modalidad: `visita`, `remoto`, `taller`.
- `client_name` viene como `Cliente (Ciudad)`; no hay columna de ciudad propia.
- `service_description` acepta solo los valores de la lista del admin: `Diag.`, `Mant.`, `Capac.`, `Perfil.`, `Repar.`, `Inst.`, `Activ.` (el código; el commit dice «Act.», ver `FUNCIONALIDAD.md`).
- `machine_model`: `IMP SUBLIM.`, `DTF`, `DTF-UV`, `C- PLANA`, `CALANDRA`, `LASER TEX.`, `IMP SOLVENT`, `HORNO`. Hay datos viejos fuera de esta lista (por ejemplo, «Sublimacion»).

### 2.2 `simon_configuracion.data` (jsonb, fila `id = 1`)

Tipo `SimonConfiguracion` en `sprint2.ts`. Claves: `hora_entrada` ("08:45"), `tolerancia_hasta` ("08:50"), `ingreso_hasta` ("12:00"), `dias_laborables` (1=Lun … 6=Sáb), `limite_en_cliente` ("09:30"), `fuente_servicios` (`rptech` | `manual` | `ambas`), `nombres_servicio` (objeto), `meta_texto`, `minutos_pausa`, `mes_puntualidad_tv` (`{anio, mes}` o null), `semanas_puntualidad_tv` (`{primera, segunda}` o null; solo `primera` se usa), `url_vista_previa`.

Se guarda como **un solo bloque**: dos administradores pueden pisarse (la última escritura gana). Es riesgo conocido.

### 2.3 Personas, asistencia y novedades

- `simon_personas.estado`: `activa`, `por_revisar`, `inactiva`.
- `simon_personas.area`: `soporte_tecnico`, `administracion`, `ventas`, `otra`, `por_confirmar`. La llave de técnico es `equipo_tecnico` (boolean) y, para el orden de la TV, también `area = soporte_tecnico`.
- `simon_marcaciones.origen`: `huellero`, `manual`, `sinot`. `hora` es `time`; la app lee `HH:MM:SS` y muestra `HH:MM`.
- `simon_novedades.tipo`: `falta`, `permiso`, `vacaciones`, `licencia`, `feriado`, `ingreso_en_cliente`. `persona_id` nulo significa que aplica a todos.
- `simon_motivos_sin_registro`: clave compuesta (`persona_id`, `fecha`).
- `simon_importaciones`: registro de cada CSV del huellero.

### 2.4 Servicios manuales del módulo (`simon_servicios_manuales`)

- `origen`: `rptech` o `manual`. Mismo concepto que `fuente_servicios`.
- `estado` del dominio Sprint 2 es `programado`, `atendiendo`, **`en_espera`**, `sin_tecnico`, `terminado`. **`en_espera` no coincide con `espera_repuesto`** de `services`. Decidir un solo nombre antes de migrar.
- `modalidad` del dominio Sprint 2 tiene **`local`**, y `services` tiene **`taller`**. Mismo problema.

### 2.5 `screen_control` y `music_control`

- `screen_control.views_config` (jsonb) guarda la lista de vistas: `id`, `tipo`, `title`, `order`, `seconds`, `active`, y en Servicios de hoy el campo `filtroServicios`. Tipos en `domain/models/index.ts`.
- `music_control`:
  - `TV-SALA-01`: música (`playlist_id` = ID de la lista de YouTube).
  - `TV-SALA-01__punctuality`: JSON con `punctuality`, `punctualityWeek`, `punctualityMonth`. Atajo temporal que dejó Samir; si las funciones de puntualidad existen, esta fila debería migrar a ellas.
  - `TV-SALA-01__theme`: texto `light` o `dark`.

### 2.6 `announcements`

Mapeo: `time_tag` ↔ `timeTag`, `responsible_guides` ↔ `responsibleGuides`, `remaining_seconds` ↔ `remainingSeconds`, `starts_at` ↔ `startsAt`, `ends_at` ↔ `endsAt`. Ver `announcementsApi.ts`.

---

## 3. Comportamiento que hay que conservar

- **Refresco de la TV:** `screen_control` cada 2 s; configuración de Sprint 2 cada 10 s (`ScreenContainer.tsx`, `SIMON_REFRESH_MS`); servicios cada pocos segundos. Si la base externa tiene límites de conexiones o de peticiones, revisar estos intervalos.
- **Sincronización de Sprint 2 (`simonApi.ts`):**
  - `saveSimonDataset` hace `upsert` de **todo** el dataset en cada guardado, en este orden: configuración, borrados de hijos, borrados de padres, personas, marcaciones, novedades, servicios, importaciones, motivos.
  - Solo borra lo que estaba en la última versión confirmada (`lastSynced`). Un navegador con copia vieja no borra lo que no conoce.
  - La cola de guardado y la copia local están en `simonModuleStore.ts` (`simon-s2-dataset-v1`, `simon-s2-pending-v1`).
- **Modo sin credenciales:** sin variables, la app usa localStorage (`simon-local-services`, `simon-s2-dataset-v1`). No hace falta la base para desarrollar.
- **Respaldo de la TV:** si `simon_vista_programacion` falla o no existe, la TV usa `services`. No mostrar error al usuario.

---

## 4. Riesgos que la migración debe resolver o aceptar

1. **Límite de 1000 filas por consulta.** `loadSimonDataset` lee `simon_marcaciones` completa sin paginar. Supabase devuelve como máximo 1000 filas por defecto. Hoy hay 93 marcaciones, pero crecerán con el huellero. **Antes de cargar historial, paginar la lectura** (`range`) o pedir la función de RP-TECH que resuelva el rango. Si no se hace, la app mostrará datos incompletos sin avisar.
2. **Seguridad.** Todas las tablas tienen políticas públicas (`anon`, lectura y escritura total). La clave publicable viaja en el frontend. La base externa **no debe heredar este patrón** para personal, marcaciones ni servicios. Antes de migrar, definir roles: lectura para la pantalla, escritura para el administrador autenticado.
3. **Login de admin sin autenticación real.** Hoy acepta cualquier correo con contraseña de 4+ caracteres. Migrar a Supabase Auth implica cambiar también las políticas.
4. **Filas ocultas en `music_control`.** Guardan configuración como si fuera música. Migrarlas a tablas propias o a las funciones de RP-TECH.
5. **Contador `service_board`.** Ya no lo muestra el admin. Se puede dejar o retirar.
6. **Un solo bloque de configuración.** Riesgo de escrituras que se pisan (sección 2.2).
7. **Dos fuentes de servicios.** `services` (Sprint 1, la TV la usa hoy) y `simon_servicios_manuales` (Sprint 2). Decidir cuál queda; el ajuste pide RP-TECH como fuente principal.
8. **Estados y modalidades distintos** entre `services` y el dominio Sprint 2 (sección 2.4).
9. **Migraciones sin archivo.** Las seis migraciones iniciales de `simon-admin` no están en el repo. `esquema.sql` es una reconstrucción. Antes de dar por buena la base nueva, comparar tablas, columnas y políticas con el proyecto de origen.
10. **Zona horaria.** Los defaults usan `America/Lima` (`service_date`). La app asume Lima en varios cálculos. Confirmar que la base externa usa la misma zona.

---

## 5. Pasos de migración

### Fase A. Recibir información (bloqueante)

Pedir por escrito a la parte externa:
- Referencia y URL del proyecto, región, y quién administra la base.
- Clave publicable del entorno de pantalla (nunca `service_role` en el repo).
- Si ya existen tablas, funciones o políticas con los mismos nombres (`services`, `simon_*`, `screen_control`, `music_control`, `announcements`, `service_board`).
- Si las funciones `simon_vista_*` ya existen, con qué nombre y forma. Ver `docs/supabase/BASE-DE-DATOS.md`, sección 3.
- Qué pasa con las tablas de RP-TECH: si son las mismas que las nuestras, si son otras, o si hay vistas.
- Política de respaldo y de retención de datos.
- Límites del plan (conexiones, filas, peticiones) para la TV y el admin.

### Fase B. Crear el esquema en la base nueva

1. Ejecutar `docs/supabase/esquema.sql` completo en el SQL Editor de la base nueva. Ya incluye el estado `cotizar`.
2. No ejecutar `esquema.sql` sobre `simon-admin`: es solo referencia.
3. Verificar con `information_schema` que las tablas, columnas, CHECK y políticas coinciden con la sección 1.2.
4. Crear las funciones RPC según `docs/contrato-vistas-simon.md`, o dejarlas para después (la app funciona sin ellas).

### Fase C. Copiar datos

Orden por claves foráneas:
1. `simon_configuracion` (fila `id = 1`).
2. `simon_personas`.
3. `simon_importaciones`, `simon_servicios_manuales`.
4. `simon_marcaciones`, `simon_novedades`, `simon_motivos_sin_registro`.
5. `services`, `service_board`, `announcements`.
6. `screen_control`, `music_control` (incluidas las filas ocultas).

Exportar desde `simon-admin` con paginación (no con una consulta sin límite). Contar filas en origen y destino y comparar.

Datos de referencia al 2026-12-11 (`simon-admin`): `announcements` 3, `services` 16, `service_board` 1, `screen_control` 1, `music_control` 3, `simon_configuracion` 1, `simon_personas` 14, `simon_marcaciones` 93, `simon_novedades` 2, `simon_servicios_manuales` 17, `simon_importaciones` 0, `simon_motivos_sin_registro` 12.

**No copiar datos reales de personal a entornos de prueba.**

### Fase D. Apuntar la app a la base nueva

1. Cambiar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local` (local) y en las variables de Vercel (producción).
2. Si las funciones RP-TECH viven en otro proyecto, conectar `NEXT_PUBLIC_RPTECH_*` en `SupabaseModuleRepository.ts`. Hoy el repositorio usa el mismo cliente para todo; ese cambio es de código.
3. Redesplegar. Las variables `NEXT_PUBLIC_*` se aplican en el build.

### Fase E. Validar

1. `npm run typecheck`, `npm run lint`, `npm test` (45 pruebas al 2026-12-11).
2. Abrir `/pantalla/TV-SALA-01` y comprobar: Servicios de hoy con datos, Puntualidad de hoy, semanal, mensual y comparación por equipo; rotación; pausa y control remoto.
3. En `/admin`: crear un servicio, editarlo, cambiar un estado, moverse de semana en Asistencia, cambiar el tema, y recargar para ver que se conserva.
4. Revisar `read_network_requests` (o la pestaña de red) para confirmar que las consultas van a la URL nueva y que no hay 400 o 404 inesperados.
5. Revisar los conteos de la fase C.

### Fase F. Corte y reversa

- Corte: cambiar variables y redesplegar en una ventana sin uso de la TV.
- Reversa: volver las variables a `simon-admin` y redesplegar. Mientras `simon-admin` exista, no borrarla.

---

## 6. Lista de archivos que cambian o se revisan

| Archivo | Por qué |
|---|---|
| `frontend/src/infrastructure/supabase/client.ts` | URL y clave. |
| `frontend/src/infrastructure/supabase/simonApi.ts` | Todas las tablas `simon_*`, paginación, orden de guardado. |
| `frontend/src/infrastructure/supabase/servicesApi.ts` | `services`, `service_board`, centinela de fecha. |
| `frontend/src/infrastructure/supabase/announcementsApi.ts` | `announcements`. |
| `frontend/src/infrastructure/supabase/screenControlApi.ts` | `screen_control`. |
| `frontend/src/infrastructure/supabase/musicApi.ts` | `music_control`. |
| `frontend/src/infrastructure/supabase/punctualityApi.ts` | Fila oculta de puntualidad. |
| `frontend/src/infrastructure/supabase/screenThemeApi.ts` | Fila oculta de tema. |
| `frontend/src/infrastructure/repositories/SupabaseModuleRepository.ts` | Funciones RPC. |
| `frontend/src/infrastructure/repositories/ScreenRepositoryFactory.ts` | Elección de fuente de datos. |
| `frontend/src/presentation/components/slides/SlideRenderer.tsx` | Llamada a `simon_vista_programacion` y respaldo. |
| `frontend/src/application/store/simonModuleStore.ts` | Cola de guardado, copia local, `refreshFromRemote`. |
| `frontend/src/presentation/components/layout/ScreenContainer.tsx` | Intervalos de refresco. |
| `docs/supabase/esquema.sql` | Referencia del esquema. |
| `docs/supabase/migraciones/` | Cambios de esquema pendientes. |
| `.env.example` | Nombres de variables. |

---

## 7. Preguntas abiertas (para cuando llegue la información)

1. ¿La base externa reemplaza a `simon-admin` por completo, o convive con otras tablas de RP-TECH?
2. ¿Las funciones `simon_vista_*` serán de RP-TECH o las escribimos nosotros en su base?
3. ¿Se acepta que `services` (Sprint 1) se retire en favor de `simon_servicios_manuales` y RP-TECH?
4. ¿Qué nombre de estado se usa: `en_espera` o `espera_repuesto`? ¿Modalidad `local` o `taller`?
5. ¿Qué valor de `service_date` se usa para «por agendar»: `NULL` o `9999-12-31`?
6. ¿Quién aplica las migraciones en la base nueva?
7. ¿Cuándo se hace el corte, y con qué ventana?
8. ¿Qué roles de acceso tendrán la pantalla y el administrador?

---

## 8. Si el supuesto cambia

- Si la base externa **solo aporta las funciones** y `simon-admin` sigue para lo demás: no migrar tablas. Conectar `NEXT_PUBLIC_RPTECH_*` solo para las funciones (sección 5, fase D, punto 2) y revisar qué tablas siguen en `simon-admin`.
- Si la base externa **tiene tablas con otros nombres**: no renombrar nada en la base. Crear un adaptador en `infrastructure/supabase/` que traduzca nombres y formas, y dejar el dominio como está.
