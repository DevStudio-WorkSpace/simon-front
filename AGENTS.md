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

La base de SIMON es **RP-TECH** (Supabase). El front se conecta con `NEXT_PUBLIC_RPTECH_SUPABASE_URL` y `NEXT_PUBLIC_RPTECH_SUPABASE_ANON_KEY`, y **todas las llamadas exigen sesión** (`signInWithPassword`).

- Qué tablas y funciones usa el front: [`docs/tablas-rptech-para-simon.md`](docs/tablas-rptech-para-simon.md) y [`docs/contrato-vistas-simon.md`](docs/contrato-vistas-simon.md) (v1.2 en el repo de RP-TECH).
- Plan de conexión y qué está pendiente: [`docs/simon-front-correcciones.md`](docs/simon-front-correcciones.md).
- **No crear tablas ni migraciones desde el front.** Si falta algo, se le pide a RP-TECH.
- La base antigua de simon-admin (`docs/supabase/esquema.sql`, `BASE-DE-DATOS.md`, `MIGRACION-A-SUPABASE-EXTERNA.md`) es histórica.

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
