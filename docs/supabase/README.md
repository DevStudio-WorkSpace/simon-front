# Supabase de SIMON

Esta carpeta documenta la base **antigua** de SIMON (proyecto **simon-admin**). **La base vigente es RP-TECH:** sus tablas y funciones están en `docs/tablas-rptech-para-simon.md` y `docs/contrato-vistas-simon.md`, y el plan de conexión en `docs/simon-front-correcciones.md`.

Los cambios de esquema ya **no se proponen aquí**: se piden a RP-TECH, que los agrega con su migración y sus pruebas. El front no crea tablas.

## Lo que necesitas saber

- `esquema.sql`: tablas, columnas, tipos y políticas actuales. Es referencia, no un script para ejecutar.
- `migraciones/`: cambios de esquema propuestos por el equipo.
- `MIGRACION-A-SUPABASE-EXTERNA.md`: qué usa la app, formas de datos, riesgos y pasos para migrar a la Supabase externa. Cada archivo se llama `AAAA-MM-DD_descripcion.sql`.
- La app funciona **sin Supabase**: si faltan las variables de entorno, usa datos locales (ver `AGENTS.md` en la raíz).

## Trabajar sin acceso

1. Haz tu cambio en el código usando los datos locales. El modelo de dominio está en `frontend/src/domain/models/sprint2.ts` y los datos de prueba en `frontend/src/infrastructure/mocks/sprint2/fixtures.ts`.
2. Si tu cambio necesita una tabla o columna nueva, escribe la migración en `migraciones/` con este formato:

   ```sql
   -- Migración: AAAA-MM-DD_descripcion
   -- Motivo: qué problema resuelve y qué pantalla lo usa
   -- Reversa: cómo deshacerla si hiciera falta

   alter table public.simon_personas add column if not exists telefono text;
   ```

3. Abre un pull request con el código y la migración. El responsable de Supabase la revisa y la aplica.
4. Cuando la migración esté aplicada, actualiza `esquema.sql` en el mismo pull request.

## Base nueva (historial)

Los pasos de esta sección eran para levantar una base propia. **No aplican a RP-TECH.** Se conservan solo como referencia de simon-admin.

## Levantar una base nueva (historial, no aplicar)

1. Crear el proyecto y ejecutar `esquema.sql` completo en el SQL Editor. Crea las tablas, el RLS y las políticas públicas. Ya incluye el estado `cotizar` de `services`.
2. No volver a ejecutar las migraciones de `migraciones/` que ya estén en `esquema.sql`. La de `cotizar` es repetible, pero no hace falta.
3. Las seis migraciones iniciales del proyecto actual (`create_announcements`, `create_services`, `create_screen_control`, `add_services_service_date`, `create_music_control`, `simon_sprint2_modelo_admin`) no están como archivos en el repo. `esquema.sql` es su reconstrucción. Antes de dar la base por equivalente, comparar tablas y columnas con el proyecto actual.
4. Configurar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local` y en Vercel.
5. Las funciones `simon_vista_*` no son necesarias para que la TV funcione: sin ellas, la TV usa la tabla `services`. Su contrato está en `docs/contrato-vistas-simon.md`.
6. Las filas `TV-SALA-01`, `TV-SALA-01__punctuality` y `TV-SALA-01__theme` se crean desde la app. `esquema.sql` no trae datos de ejemplo.

## Reglas

- Nunca pongas claves en el repositorio. `service_role` no se usa en el frontend, nunca.
- Usa solo la clave publicable (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) y solo en `.env.local`.
- No subas datos reales de personas. Los datos de prueba usan nombres ficticios.
- Las políticas actuales son públicas. No copies ese patrón para datos sensibles nuevos sin hablarlo con el equipo.

## Datos de prueba

El módulo Sprint 2 carga por defecto un conjunto de prueba (15 personas ficticias, marcaciones de ejemplo, novedades y servicios). Si la base está vacía, la app usa ese conjunto. Para reiniciarlo, usa el botón de reinicio en Configuración del admin.
