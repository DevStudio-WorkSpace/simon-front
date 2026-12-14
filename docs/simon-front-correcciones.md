# SIMON front: correcciones para conectarse a RP-TECH

Para el equipo de `simon-front`. Fecha: 12 de diciembre de 2026.
Revisado sobre `main` (commit `ff45ea0`, 11/12, "guía de migración a la Supabase externa").

La guía completa sigue siendo `docs/simon/guia-front-v11.md` del repo `rp-tech-backend`, con los cambios de la v1.2. Este documento dice **qué está mal hoy y en qué orden corregirlo**.

---

## 0. Lo más importante: no migren sus tablas

La guía de migración que existía en el repo (ya eliminada; queda en el historial de git) suponía que la base de RP-TECH va a "tener todo lo que hoy tiene simon-admin". Su fase B dice que se ejecute `esquema.sql` completo en la base nueva. **No lo hagan:**

- **Choca con tablas que ya existen.** RP-TECH ya tiene `simon_configuracion` y `simon_servicios_manuales`, con otra estructura. El personal está en `asistencia_personas`, no en `simon_personas`. Las marcaciones están en `asistencia_marcaciones`.
- **Dejaría expuesto al personal.** Su esquema abre todas las tablas a la clave publicable, para leer y escribir. Dentro de RP-TECH, cualquiera con esa clave podría leer o cambiar personal, marcaciones y servicios.
- **Ya está hecho.** Todo lo que necesitan ya existe en RP-TECH, probado y en producción: las funciones `simon_vista_*`, las tablas, Realtime y los permisos.

Por eso, de su guía de migración se descartan las fases B y C (crear el esquema y copiar datos) y la sección 4 (riesgos de su esquema). **El front no crea tablas en RP-TECH.** Si falta algo, se le pide a RP-TECH, que lo agrega con su migración y sus pruebas.

---

## 1. La clave publicable sola no alcanza: falta iniciar sesión

Hoy el código no usa la autenticación de Supabase (no hay `auth.` ni `signIn` en `frontend/src`). En RP-TECH **nada es anónimo**: sin sesión, todas las funciones y tablas responden `42501`. Con la clave publicable sola, la TV no va a ver nada.

**Qué hacer:**

1. **Variables** (`.env.local` y Vercel):
   ```env
   NEXT_PUBLIC_RPTECH_SUPABASE_URL=<URL de RP-TECH>
   NEXT_PUBLIC_RPTECH_SUPABASE_ANON_KEY=<clave publicable de RP-TECH>
   ```
   - RP-TECH les pasa los valores. La clave publicable no es secreta, pero no se sube al repo.
   - **Nunca** la clave `service_role`.
   - Se quitan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (simon-admin), `NEXT_PUBLIC_DATA_SOURCE` y `NEXT_PUBLIC_API_BASE_URL`.
2. **Un solo cliente.** `frontend/src/infrastructure/supabase/client.ts` crea el cliente con las variables de RP-TECH. Se elimina el de simon-admin.
3. **Login de la TV** (`/pantalla/TV-SALA-01`):
   - La primera vez, pide correo y contraseña del usuario de la TV y entra con `supabase.auth.signInWithPassword({ email, password })`.
   - La sesión se guarda sola: al reiniciar no vuelve a pedirla.
   - Ese usuario tiene el rol **Pantalla** y está vinculado a `TV-SALA-01`. Ya existe en RP-TECH; el gerente les da el correo y la contraseña.
4. **Login del admin** (`/admin`):
   - Hoy acepta cualquier correo con una contraseña de 4 o más caracteres. Eso se reemplaza por `signInWithPassword` con el usuario de RP-TECH de cada persona (gerente o coordinador).
   - Un técnico no puede entrar al módulo: RP-TECH le responde `42501`.
5. **No envíen `empresa_id`.** RP-TECH lo saca del usuario que inició sesión.

---

## 2. Llamadas con nombre o parámetros equivocados

Archivo: `frontend/src/infrastructure/repositories/SupabaseModuleRepository.ts`.

| Hoy | Debe ser |
|---|---|
| `rpc('simon_importar_marcaciones', …)` | `rpc('asistencia_importar_marcaciones', { p_archivo, p_filas })` |
| `rpc('simon_vista_puntualidad_mes', { p_pantalla, p_anio, p_mes })` | `rpc('simon_vista_puntualidad_mes', { p_anio, p_mes })`, **sin** `p_pantalla`. Sin año ni mes usa el mes fijado por el admin. |
| `simon_vista_proximos` (solo en su contrato) | **No existe.** Próximos servicios sale de `simon_vista_programacion`, filtrando en el front lo que viene. |

Las que sí existen, con su firma real:

- `simon_vista_programacion(p_pantalla, p_fecha?)`
- `simon_vista_puntualidad_dia(p_pantalla, p_fecha?)`
- `simon_vista_puntualidad_semana(p_pantalla, p_lunes?)`
- `simon_vista_puntualidad_mes(p_anio?, p_mes?)`
- `simon_orden(p_pantalla, p_accion, p_vista?)`
- `simon_ajustar_pantalla(p_pantalla, p_ajustes)`
- `simon_vincular_pantalla(p_codigo, p_usuario)`
- `asistencia_importar_marcaciones(p_archivo, p_filas)`

Su `docs/contrato-vistas-simon.md` está desactualizado. Reemplácenlo por el de RP-TECH (`docs/contrato-vistas-simon.md`, **v1.2**).

---

## 3. La TV: quitar los respaldos y leer de RP-TECH

- `SlideRenderer.tsx`: hoy, si `simon_vista_programacion` falla, cae a la tabla `services`. **Se quita ese respaldo.**
  - Si RP-TECH no responde, la TV muestra lo último que tenía y un aviso de "sin conexión". Nunca datos de ejemplo.
- Las cuatro vistas de puntualidad se piden a RP-TECH. Hoy están definidas pero ninguna pantalla las llama.
  - Se deja de usar la fila oculta `TV-SALA-01__punctuality` de `music_control`.
  - `attendanceEngine.ts`, `fixtures.ts` y los mocks quedan solo para pruebas.
- Las cifras, los porcentajes y el orden ya vienen calculados. **No se recalculan** en el front.
- **Estado en vivo:** `screen_control` y `music_control` se reemplazan por la fila de `simon_pantalla_estado`, con Realtime. Las vistas que rotan y sus segundos salen de `simon_pantalla_vistas`. Ver la guía, sección 3.
  - Con Realtime se pueden quitar las relecturas cada 2–3 s.
- **v1.2 en Servicios de hoy:**
  - Usar el campo **`ubicacion`** en vez de sacar la ciudad de "Cliente (Ciudad)".
  - El estado **`cotizar`** y `indicadores.por_cotizar` vienen de RP-TECH; no se guardan en su base.
  - La `prioridad` (`normal` o `urgente`) es la real del caso.
- **Ranking:** no existe en RP-TECH. Se saca de la rotación hasta que se defina de dónde salen los puntos.

---

## 4. El admin: cambiar de tablas y de forma de guardar

**Equivalencias de tablas** (detalle de columnas en la guía, sección 4):

| simon-admin | RP-TECH |
|---|---|
| `simon_configuracion.data` (JSON) | `asistencia_configuracion` (horario) + `simon_configuracion` (pantalla), en columnas normales |
| `simon_personas` | `asistencia_personas` |
| `simon_marcaciones` | `asistencia_marcaciones` |
| `simon_novedades` | `asistencia_novedades` |
| `simon_importaciones` | `asistencia_importaciones` (solo lectura; se escribe con `asistencia_importar_marcaciones`) |
| `simon_motivos_sin_registro` | `asistencia_notas_dia` |
| `simon_servicios_manuales` | `simon_servicios_manuales` de RP-TECH (otra estructura: usa ids de catálogos) |
| `announcements` | `simon_anuncios` |
| `music_control` (música, tema) | `rpc('simon_ajustar_pantalla', …)` |
| `screen_control` | `simon_pantalla_vistas` + `simon_orden` |
| `services`, `service_board` | Ya no se usan |

**Cambios de forma:**

- **Guardar fila por fila.** Hoy `saveSimonDataset` (`simonApi.ts`) sube todo el dataset en cada guardado y borra lo que falta. Con RP-TECH, cada formulario hace `insert`, `update` o `delete` de su fila.
  - Así dos personas pueden usar el admin a la vez sin pisarse.
  - Los `id` (uuid) y las fechas los pone la base: lean el resultado con `.select()`.
- **Catálogos reales.** `RPTECH_CATALOGS` (`infrastructure/mocks/sprint2/fixtures.ts`) y su uso en `ServiciosManualesAdminForm.tsx` se reemplazan por las listas de RP-TECH:
  - clientes: `rpc('buscar_clientes', { p_texto })`;
  - tablas: `modalidades`, `tipos_servicio`, `lineas_maquina` y `motivos_espera`.
- **Nombres de estados y modalidades.** Se usan los de RP-TECH, y así se cierran sus preguntas abiertas 4 y 5:
  - estados: `programado`, `atendiendo`, `en_espera` y `terminado`;
  - modalidad: por `modalidad_id` del catálogo;
  - fecha: siempre obligatoria, sin el centinela `9999-12-31`.
- **Marcaciones del huellero o de SINOT:** no se editan ni se borran. Se corrigen con una marcación manual o con una novedad.
- **Paginación:** su riesgo del límite de 1000 filas desaparece. Las vistas de puntualidad ya traen el resumen y no hace falta leer todas las marcaciones. Si el admin lista marcaciones, usen `range` y filtren por fechas.

---

## 5. Lo que se borra del repo

- El cliente de simon-admin y todo uso de `announcements`, `services`, `service_board`, `screen_control`, `music_control` y sus tablas `simon_*`.
- Los archivos de simon-admin (`esquema.sql`, migraciones y guías de `docs/supabase/`) se eliminaron del repo; quedan en el historial de git.
- `localStorage` como fuente de datos: cinta, meta, actividades, tema y dataset. Puede quedar solo para preferencias del navegador.

---

## 6. Cómo saber que funciona

- [ ] La TV pide login una vez y después muestra Servicios de hoy y Puntualidad con datos de RP-TECH, sin datos de ejemplo.
- [ ] Sin sesión, la TV y el admin no muestran datos; no aparece un error genérico.
- [ ] El admin pide login. Con el usuario de un técnico no entra al módulo.
- [ ] Pausa, siguiente y anterior desde el admin se ven en la TV en menos de 2 segundos.
- [ ] Importar un archivo del huellero devuelve el resumen con errores por fila.
- [ ] Un servicio manual se guarda con cliente, tipo y máquina de los catálogos de RP-TECH.
- [ ] En la pestaña de red, todas las llamadas van a la URL de RP-TECH y ninguna a simon-admin.
- [ ] `npm run typecheck`, `npm run lint` y `npm test` pasan.

## 7. Qué pedirle a RP-TECH

- La URL y la clave publicable.
- El correo y la contraseña del usuario de la TV, y los usuarios del admin de quien aún no tenga cuenta en RP-TECH.
- Cualquier tabla, columna o regla nueva. Se pide; no se crea desde el front.
