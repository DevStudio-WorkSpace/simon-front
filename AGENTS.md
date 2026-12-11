# AGENTS.md — guía para asistentes de IA en SIMON

Lee esto antes de tocar código. Sirve a cualquier modelo (Claude, ChatGPT, Gemini, Copilot, etc.) y a cualquier persona del equipo.

## Qué es el proyecto

SIMON es la pantalla informativa del área de Soporte Técnico de GO Service LATAM. Una TV Android corre la página `/pantalla/TV-SALA-01` y rota vistas (servicios de hoy, puntualidad, etc.). El administrador vive en `/admin`.

Código: `frontend/` (Next.js 15 App Router, TypeScript, Tailwind v3, Zustand, Supabase JS).

## Cómo ejecutar sin acceso a Supabase

No necesitas credenciales para trabajar. Sin `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, la app usa datos locales:

- Servicios: `localStorage` (`simon-local-services`), con semillas de `frontend/src/test/fixtures/services.json`.
- Sprint 2 (personal, marcaciones, novedades, servicios manuales): `localStorage` (`simon-s2-dataset-v1`), con datos de prueba generados por `frontend/src/infrastructure/mocks/sprint2/fixtures.ts`.

```powershell
cd frontend
copy .env.example .env.local
npm ci
npm run dev
```

- TV: `http://localhost:3000/pantalla/TV-SALA-01`
- Admin: `http://localhost:3000/admin` (pide correo y contraseña; no inventes credenciales ni las pongas en el repo)

Para probar contra Supabase hace falta que el responsable te pase las credenciales en tu `.env.local`. Nunca las subas a Git.

## Comandos de calidad (ejecútalos antes de proponer cambios)

```powershell
cd frontend
npm run typecheck
npm run lint
npm test
```

En Node 26 las pruebas con jsdom necesitan `NODE_OPTIONS=--no-experimental-webstorage`.

## Mapa del código

| Qué | Dónde |
| --- | --- |
| Pantalla de la TV y rotación | `frontend/src/app/pantalla/`, `frontend/src/presentation/components/layout/ScreenContainer.tsx` |
| Estado de la TV (vista, pausa, rotación) | `frontend/src/application/store/screenPlayerStore.ts` |
| Módulo Sprint 2 (estado del admin) | `frontend/src/application/store/simonModuleStore.ts` |
| Cálculos de asistencia y vistas Sprint 2 | `frontend/src/infrastructure/mocks/sprint2/attendanceEngine.ts` |
| Modelo de dominio Sprint 2 | `frontend/src/domain/models/sprint2.ts` |
| Acceso a Supabase (cliente y consultas) | `frontend/src/infrastructure/supabase/` |
| Formularios del admin | `frontend/src/presentation/components/admin/` |
| Estilos del tema oscuro de la TV | `frontend/src/app/globals.css` (bloque `html[data-screen-theme='dark']`) |

## Base de datos

El esquema real está en [`docs/supabase/esquema.sql`](docs/supabase/esquema.sql). Resumen:

- Tablas de la TV: `announcements`, `services`, `service_board`, `screen_control`, `music_control`.
- Tablas de Sprint 2: `simon_configuracion`, `simon_personas`, `simon_marcaciones`, `simon_novedades`, `simon_servicios_manuales`, `simon_importaciones`, `simon_motivos_sin_registro`.
- RLS activo. Las políticas actuales son públicas (`anon`) porque el admin aún no tiene login. Es una deuda conocida: no la uses como modelo para datos sensibles nuevos.

Si necesitas un cambio de esquema, no lo apliques tú. Escribe una migración en `docs/supabase/migraciones/AAAA-MM-DD_descripcion.sql` y pídele al responsable que la aplique. Detalles en [`docs/supabase/README.md`](docs/supabase/README.md). Para migrar a otra Supabase, ver [`docs/supabase/MIGRACION-A-SUPABASE-EXTERNA.md`](docs/supabase/MIGRACION-A-SUPABASE-EXTERNA.md).

## Reglas de trabajo

- Nadie sube cambios directo a `main`. Cada tarea va en su rama y se integra con un pull request revisado.
- Los finales de línea del repo son CRLF. Al editar con scripts, normaliza y vuelve a CRLF; no mezcles formatos.
- No subir datos reales (nombres de personal, marcaciones reales, claves). Los datos de prueba usan nombres ficticios.
- Los comentarios explican **por qué**, no qué hace el código.
- Si una regla de negocio no está clara (tolerancias, horarios, reglas de puntos), pregunta. No la inventes.
- Antes de cambiar un archivo grande, lee el área afectada completa: el proyecto tiene pruebas que dependen del texto exacto de algunos componentes.

## Documentación viva

- [`docs/FUNCIONALIDAD.md`](docs/FUNCIONALIDAD.md) describe lo que el sistema hace hoy. Si tu cambio altera comportamiento, actualízalo en el mismo pull request.

## Problemas conocidos

Revisa la lista vigente en el informe de cada entrega (`docs/entregas/`) y en los issues del repositorio antes de empezar.
