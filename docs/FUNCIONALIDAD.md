# Funcionalidad actual de SIMON

Estado de lo que el sistema hace hoy. **Cada cambio de código que altere comportamiento debe actualizar este archivo** en el mismo pull request. Si algo no está verificado, márcalo como `(sin verificar)`.

Última revisión: 2026-12-11.

## 1. Piezas

| Pieza | Ruta | Para qué |
| --- | --- | --- |
| TV | `/pantalla/TV-SALA-01` | Pantalla de la sala. Rota vistas solas. Solo lectura, salvo el control remoto. |
| Admin | `/admin` | Edita todo lo que sale en la TV. Pide correo y contraseña (ver sección 6). |
| Vistas de prueba | `/vista/<slug>`, `/vista` | Muestran una sola vista para revisarla. No controlan la TV. |

## 2. La TV

- **Rotación:** muestra las vistas activas en el orden de la configuración. Cada vista dura `secondsPerSlide` (10 s por defecto). Un reloj de rotación decide cuándo cambiar.
- **Control remoto y teclas:** flecha izquierda anterior, derecha siguiente, OK pausa o play. El control se guarda en Supabase (`screen_control`) y la TV lo relee cada 2 s, así que un cambio hecho en el admin se refleja en la TV.
- **Pausa:** al pausar, la TV se queda en la vista actual. Ninguna variable de entorno controla la reanudación; el código actual no reanuda sola (sin verificar).
- **Tema:** claro u oscuro, guardado en `localStorage` (`simon-screen-theme`) y en Supabase. Con tema oscuro, `globals.css` redefine los colores blancos. Las filas alternas de servicios y puntualidad ya tienen color oscuro. El texto gris claro (`text-slate-500/600`) no está ajustado (sin verificar en la TV).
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

| Dato | Fuente | Copia local |
| --- | --- | --- |
| Servicios de la TV | Supabase `services` (antes la TV pide la función `simon_vista_programacion`; si no existe, usa `services`) | `simon-local-services` (solo sin credenciales) |
| Anuncios | Supabase `announcements` | — |
| Control de la TV | Supabase `screen_control` | — |
| Puntualidad de la TV y tema | Supabase `music_control`, filas ocultas `TV-SALA-01__punctuality` y `TV-SALA-01__theme` (JSON en `playlist_id`) | — |
| Módulo Sprint 2 | Supabase `simon_*` | `simon-s2-dataset-v1` (respaldo) y `simon-s2-pending-v1` (cambios sin confirmar) |

### Funciones RPC que llama la app

- `simon_vista_programacion`: la TV la pide para Servicios de hoy. **No existe en simon-admin**, así que la TV usa la tabla `services`.
- `simon_vista_puntualidad_dia`, `simon_vista_puntualidad_semana`, `simon_vista_puntualidad_mes`, `simon_importar_marcaciones` y `simon_orden`: están definidas en `SupabaseModuleRepository.ts`, pero ninguna pantalla las llama. Tampoco existen en simon-admin. Su contrato está en `docs/contrato-vistas-simon.md`.
- `simon_vista_proximos`: aparece en `docs/supabase/BASE-DE-DATOS.md`; no hay código que la llame.

### Sincronización del módulo Sprint 2

- **Al cargar:** primero se muestra la copia local, y después se reemplaza por lo que haya en Supabase. Si hay un cambio pendiente, ese cambio gana.
- **Al guardar:** la pantalla y la copia local se actualizan al instante. El guardado a Supabase va en cola, y uno empieza cuando termina el anterior.
- **Qué se borra en Supabase:** solo las filas que la última versión confirmada tenía y el dataset nuevo ya no tiene (`lastSynced` en `simonApi.ts`). Un navegador con copia vieja no borra datos que no conoce.
- **Si falla:** el cambio queda en `simon-s2-pending-v1` y se reintenta cada 5 s. El admin muestra el error.
- **Limitaciones conocidas:** la TV solo carga Sprint 2 al abrirse, sin refresco en vivo. Supabase devuelve como máximo 1000 filas por consulta.

## 6. Acceso y seguridad

- El login del admin es de interfaz. Hay un botón **Autocompletar demo** que llena credenciales de prueba. No hay autenticación real: las tablas de Supabase permiten lectura y escritura a `anon`.
- Las claves del proyecto van en `frontend/.env.local` (no se sube). Solo se usa la clave publicable.
- Asesores de seguridad de Supabase: sin avisos al 2026-12-07.

## 7. Reglas de asistencia (Sprint 2)

- A tiempo: hasta las 08:50 (tolerancia). Tardanza: desde las 08:51.
- Ingreso en cliente: límite 09:30.
- Novedades mandan sobre la marcación; la marcación manda sobre la falta con aviso.
- Las reglas viven en `frontend/src/infrastructure/mocks/sprint2/attendanceEngine.ts` y en la configuración del admin.

## 8. Problemas conocidos

- Pruebas: 45 de 45 pasan al 2026-12-11.
- La TV pide `simon_vista_programacion` a simon-admin, que no la tiene. Funciona con respaldo, pero el contrato con RP-TECH no está cerrado.
- El texto del servicio «Activ.» no coincide con el commit que lo agregó («Act.»).
- Los datos de prueba de Sprint 2 (308 marcaciones y 4 novedades) se perdieron de la base al sincronizar con una copia vieja. Sin restaurar al 2026-12-07.
- Texto gris en tema oscuro sin ajustar.
- Las políticas de Supabase son públicas. Falta login real.
