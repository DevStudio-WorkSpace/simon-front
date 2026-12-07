# Supabase de SIMON

Esta carpeta documenta la base de datos del proyecto **simon-admin** para quien no tiene acceso a Supabase. Con esto puedes diseñar, programar y probar cambios sin la cuenta.

## Lo que necesitas saber

- `esquema.sql`: tablas, columnas, tipos y políticas actuales. Es referencia, no un script para ejecutar.
- `migraciones/`: cambios de esquema propuestos por el equipo. Cada archivo se llama `AAAA-MM-DD_descripcion.sql`.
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

## Reglas

- Nunca pongas claves en el repositorio. `service_role` no se usa en el frontend, nunca.
- Usa solo la clave publicable (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) y solo en `.env.local`.
- No subas datos reales de personas. Los datos de prueba usan nombres ficticios.
- Las políticas actuales son públicas. No copies ese patrón para datos sensibles nuevos sin hablarlo con el equipo.

## Datos de prueba

El módulo Sprint 2 carga por defecto un conjunto de prueba (15 personas ficticias, marcaciones de ejemplo, novedades y servicios). Si la base está vacía, la app usa ese conjunto. Para reiniciarlo, usa el botón de reinicio en Configuración del admin.
