# Base de datos de SIMON

> **Estado al 2026-12-14: documento histórico de simon-admin.** La base de SIMON ahora es RP-TECH. Para tablas, columnas y funciones vigentes usar `docs/tablas-rptech-para-simon.md` y `docs/contrato-vistas-simon.md`; para el plan de conexión, `docs/simon-front-correcciones.md`.

Este documento explica qué datos usa SIMON, dónde viven hoy, qué pide el ajuste del Sprint 2 (5 de diciembre de 2026) y qué hay que solicitar al equipo del backend existente (RP-TECH) para conectarlo.

Última revisión: 2026-12-11. Las columnas de la base actual se tomaron de Supabase; el contrato del backend se tomó del ajuste del Sprint 2.

## 1. Estado actual

Hay una sola base de SIMON que usamos nosotros: el proyecto **simon-admin**. Es una base provisional para pruebas y para el admin.

| Tabla | Filas (2026-12-11) | Para qué |
| --- | --- | --- |
| `announcements` | 3 | Anuncios de la TV. |
| `services` | 16 | Servicios de hoy (Sprint 1, todavía en uso por la TV). |
| `service_board` | 1 | Contador de seguimientos pendientes. |
| `screen_control` | 1 | Estado de la TV: vista actual, pausa, orden. |
| `music_control` | 3 | Música, y dos filas ocultas por atajo temporal: `TV-SALA-01__punctuality` (puntualidad) y `TV-SALA-01__theme` (tema). |
| `simon_configuracion` | 1 | Horarios, tolerancias y metas del módulo. |
| `simon_personas` | 14 | Personal. |
| `simon_marcaciones` | 93 | Marcaciones de asistencia (hoy solo manuales). |
| `simon_novedades` | 2 | Faltas, permisos, vacaciones, licencias, feriados, ingreso en cliente. |
| `simon_servicios_manuales` | 17 | Servicios cargados desde el admin. |
| `simon_importaciones` | 0 | Registro de cargas del huellero. |
| `simon_motivos_sin_registro` | 12 | Motivos cuando alguien no registró asistencia. |

Las columnas de cada tabla están en `esquema.sql`. Todas las tablas `simon_*` tienen RLS activo con políticas públicas (`anon`), porque el admin todavía no tiene login real.

**Lo que no existe en simon-admin:** ninguna función en el esquema `public` (`simon_vista_programacion`, `simon_vista_puntualidad_*`, `simon_asistencia_dia`, `simon_importar_marcaciones`, `simon_orden`). Comprobado con consulta a `pg_proc`: no hay funciones (revisado 2026-12-11, sigue igual).

En 2026-12-11 el código llama a estas funciones: solo `simon_vista_programacion` la llama una pantalla (la TV, con respaldo a `services`). Las demás están definidas en `frontend/src/infrastructure/repositories/SupabaseModuleRepository.ts` sin llamadas desde pantallas.

**Consecuencia para la TV:** `SlideRenderer` intenta la función `simon_vista_programacion`; como no existe, cae a la tabla `services`, que es la que edita el admin. Por eso los cambios del admin y el filtro de Servicios de hoy sí llegan a la TV hoy. Cuando RP-TECH cree la función, la TV pasará a leer de ella y habrá que revisar que el filtro siga aplicándose (el filtro se aplica en el frontend sobre la lista recibida).

## 2. Qué pide el ajuste del Sprint 2

### 2.1 Cambios de tablas propias de SIMON

**`simon_servicios_manuales`**
- Agregar `numero` (correlativo por empresa, se muestra como `#0018`).
- Agregar `ciudad` (texto; Lima por defecto).
- Agregar `anulado` (boolean).
- Hacer opcionales `fecha` y `hora` (hoy son obligatorias en `fecha`; los servicios sin fecha se guardan con el centinela `9999-12-31`).
- Quitar `estado`, `motivo_espera` y `posventa_pendiente`. El estado se calcula.

**`simon_configuracion`**
- Agregar `horas_para_finalizar` (3 por defecto).
- Agregar `ciudad_por_defecto` (Lima).
- Agregar `ciudades` (lista editable para el formulario).

**`simon_pantalla_vistas`** (nueva)
- Define las vistas activas de la pantalla `TV-SALA-01`, con su orden. Debe incluir: servicios de hoy, próximos servicios y por agendar, puntualidad de hoy, de la semana y del mes. Contador `n/5`.

### 2.2 Funciones que deben existir (backend)

**`simon_vista_programacion`** (Servicios de hoy)
- Devuelve indicadores (`servicios_hoy`, `urgentes`, `en_atencion`, `sin_tecnico`) y la lista de servicios de hoy.
- Cada servicio trae `numero`, `ciudad` y `estado` (`programado`, `en_atencion` o `finalizado`). Ya no trae `motivo_espera`.
- El estado lo calcula la base con la hora de Lima y `horas_para_finalizar`.
- Para servicios de RP-TECH, lo registrado en RP-TECH manda sobre el cálculo.

**`simon_vista_proximos(p_pantalla text, p_fecha date)`** (Próximos servicios y por agendar, nueva)
- Devuelve `indicadores` (`con_fecha_futura`, `por_agendar`, `en_agenda`), `grupos` (servicios agrupados por fecha, a partir de mañana) y `por_agendar` (servicios sin fecha).
- Ejemplo de respuesta en el ajuste: `{ "fecha": "2026-12-05", "indicadores": {...}, "grupos": [...], "por_agendar": [...] }`.

**Funciones de puntualidad y asistencia** (`simon_vista_puntualidad_dia`, `_semana`, `_mes`, `simon_asistencia_dia`, `simon_importar_marcaciones`, `simon_orden`): ya están en `docs/contrato-vistas-simon.md`. Hay que confirmar que siguen vigentes con el ajuste.

## 3. Lo que hay que pedir al equipo del backend (RP-TECH)

Esta es la lista explícita. Cada punto debe responderse por escrito.

1. **Proyecto y acceso.** Nombre y referencia del proyecto de Supabase donde viven las funciones `simon_*`. Acceso de lectura a sus funciones, o la URL y la clave publicable de ese proyecto.
2. **Estado de las funciones.** Cuáles de las funciones de la sección 2.2 ya existen, cuáles existen con otro nombre o forma, y cuáles faltan.
3. **Contrato exacto.** Los JSON de respuesta de cada función, con los nombres de campo y los valores permitidos. Confirmar que `estado` solo puede ser `programado`, `en_atencion`, `finalizado` o `por_agendar`.
4. **Ciudad de los servicios de RP-TECH.** RP-TECH hoy no tiene ciudad: sus sedes tienen distrito. Decidir si se agrega la ciudad a las sedes o si esos servicios se muestran sin ciudad.
5. **Catálogos.** "Lavado" y "TX4" no están en los catálogos de RP-TECH (tipos de servicio y líneas). Confirmar si el Gerente los agrega desde la pantalla de catálogos.
6. **Llegada del técnico.** Qué campo de RP-TECH registra la llegada, para que `simon_vista_programacion` pueda marcar `en_atencion` aunque no sea la hora programada.
7. **Número de solicitud.** Confirmar que las cuatro últimas cifras del número de caso de RP-TECH son únicas dentro del día.
8. **Políticas de acceso.** Cómo se protege la función para la pantalla (`pantalla` como rol), dado que el frontend usa la clave publicable.
9. **Pruebas.** Confirmar que existen las pruebas de la sección 4 del ajuste, o pedir que se agreguen.
10. **Fechas.** Confirmar que la Entrega 1 (lunes 7) y la Entrega 2 (miércoles 9) siguen vigentes para el backend.

## 4. Lo que nosotros hacemos cuando llegue la respuesta

- Migrar `simon_servicios_manuales` y `simon_configuracion` con las columnas de la sección 2.1, en migraciones versionadas.
- Reemplazar en la app los cálculos locales (`attendanceEngine.ts`) por llamadas RPC.
- Cambiar la vista de servicios de la TV a `simon_vista_programacion` y agregar la vista `simon_vista_proximos`.
- Actualizar el formulario de servicios: ciudad, número automático, fecha y hora opcionales, sin campo de estado.
- Actualizar `esquema.sql` y `docs/FUNCIONALIDAD.md`.

## 5. Decisiones que no son técnicas

- **Fuente de servicios:** la TV usa hoy `services` (Sprint 1). El ajuste usa RP-TECH y `simon_servicios_manuales`. Hay que decidir si `services` se retira. La decisión la toma Coordinación.
- **Horas para finalizar:** 3 por defecto. Lo decide el coordinador.
- **Ciudad que se omite:** Lima, configurable. Lo decide Coordinación.

## 6. Riesgos conocidos de la base actual

- Las políticas RLS son públicas: cualquiera con la clave publicable puede leer y escribir el personal y la asistencia.
- Hubo una pérdida de datos de prueba por una sincronización con copia local vieja (corregida en código el 2026-12-07; los datos no se restauraron).
- Supabase devuelve como máximo 1000 filas por consulta; las marcaciones van a superar ese límite.
- No hay historial de cambios en las tablas, así que no se puede saber quién borró un dato.
