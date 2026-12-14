-- ============================================================================
-- SIMON — esquema de referencia de Supabase (proyecto simon-admin) — LEGADO
-- Estado al 2026-12-14: NO es el esquema vigente. La base de SIMON es RP-TECH:
-- ver docs/tablas-rptech-para-simon.md. Este archivo queda como histórico.
-- Exportado el 2026-12-07 desde la base real. Es documentación: NO lo ejecutes
-- sobre la base existente. Para cambios, usa una migración nueva en
-- docs/supabase/migraciones/ (ver README de esta carpeta).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tablas de la TV y del administrador (módulo base)
-- ---------------------------------------------------------------------------

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  time_tag text not null default '',
  title text not null,
  description text not null default '',
  responsible_guides text[] not null default '{}',
  remaining_seconds integer,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.services (
  id text primary key,
  order_number text not null,
  priority text not null,
  time text not null default '',
  technician_name text not null default '',
  client_name text not null default '',
  modality text not null,
  service_description text not null default '',
  machine_model text not null default '',
  state text not null,
  wait_reason text,
  closed boolean not null default false,
  cancelled boolean not null default false,
  created_at timestamptz not null default now(),
  service_date date not null default ((now() at time zone 'America/Lima'))::date
);

-- Añadido en la migración 2026-12-09_services_state_cotizar (estado Cotizar).
alter table public.services
  add constraint services_state_check
  check (state = any (array['atendiendo'::text, 'programado'::text, 'espera_repuesto'::text, 'sin_tecnico'::text, 'terminado'::text, 'cotizar'::text]));

create table public.service_board (
  id integer primary key default 1,
  pending_followup_count integer not null default 0
);

create table public.screen_control (
  screen_code text primary key,
  is_paused boolean not null default false,
  current_view_id integer,
  views_config jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.music_control (
  screen_code text primary key,
  playlist_id text not null default '',
  is_playing boolean not null default true,
  skip_requested_at timestamptz,
  updated_at timestamptz not null default now()
);
-- music_control también guarda, en la fila 'TV-SALA-01__punctuality', la
-- configuración de puntualidad en JSON. Es un atajo temporal de Samir.

-- ---------------------------------------------------------------------------
-- Módulo Sprint 2 (asistencia, novedades, servicios manuales)
-- Todas las tablas simon_* tienen RLS activo.
-- ---------------------------------------------------------------------------

create table public.simon_configuracion (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,   -- SimonConfiguracion completa
  updated_at timestamptz not null default now()
);

create table public.simon_personas (
  id text primary key,
  nombre_mostrar text not null,
  nombre_corto text not null,
  nombre_huellero text,
  codigo_huellero text,
  perfil_id text,
  area text not null default 'por_confirmar',
  equipo_tecnico boolean not null default false,
  hora_entrada text,
  tolerancia_hasta text,
  dias_laborables int[],
  desde date not null,
  hasta date,
  estado text not null default 'por_revisar',   -- activa | por_revisar | inactiva
  created_at timestamptz not null default now()
);

create table public.simon_marcaciones (
  id text primary key,
  persona_id text not null references public.simon_personas(id) on delete cascade,
  fecha date not null,
  hora time not null,
  origen text not null,                          -- huellero | manual | sinot
  importacion_id text,
  created_at timestamptz not null default now()
);
create index simon_marcaciones_persona_fecha_idx on public.simon_marcaciones(persona_id, fecha);

create table public.simon_novedades (
  id text primary key,
  persona_id text references public.simon_personas(id) on delete cascade,  -- null solo para feriado general
  tipo text not null,                            -- falta | permiso | vacaciones | licencia | feriado | ingreso_en_cliente
  desde date not null,
  hasta date not null,
  hora_llegada time,
  hora_limite time,
  created_at timestamptz not null default now()
);

create table public.simon_servicios_manuales (
  id text primary key,
  origen text not null default 'manual',
  numero_orden text,
  fecha date not null,                           -- sin fecha se guarda 9999-12-31 (centinela)
  hora time,
  cliente_id text,
  cliente_texto text not null default '',
  atencion text not null,                        -- visita | remoto | local
  tipo_servicio text not null default '',
  maquina text,
  tecnico_id text references public.simon_personas(id) on delete set null,
  acompanante_id text references public.simon_personas(id) on delete set null,
  prioridad text not null default 'normal',
  estado text not null default 'programado',
  motivo_espera text,
  posventa_pendiente boolean not null default false,
  cerrado boolean not null default false,
  anulado boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.simon_importaciones (
  id text primary key,
  archivo text not null,
  fecha timestamptz not null default now(),
  filas integer not null default 0,
  insertadas integer not null default 0,
  repetidas integer not null default 0,
  personas_nuevas integer not null default 0
);

create table public.simon_motivos_sin_registro (
  persona_id text not null references public.simon_personas(id) on delete cascade,
  fecha date not null,
  motivo text not null,
  primary key (persona_id, fecha)
);

-- ---------------------------------------------------------------------------
-- Políticas RLS actuales
-- ATENCIÓN: son públicas (anon y authenticated pueden leer y escribir).
-- Se mantienen así porque el admin todavía no tiene login. Antes de guardar
-- datos sensibles de personas, hay que cambiarlas por políticas con Supabase Auth.
-- ---------------------------------------------------------------------------

alter table public.announcements enable row level security;
alter table public.services enable row level security;
alter table public.service_board enable row level security;
alter table public.screen_control enable row level security;
alter table public.music_control enable row level security;

create policy announcements_public_read on public.announcements for select to anon, authenticated using (true);
create policy announcements_public_write on public.announcements for all to anon, authenticated using (true) with check (true);
create policy services_public_read on public.services for select to anon, authenticated using (true);
create policy services_public_write on public.services for all to anon, authenticated using (true) with check (true);
create policy service_board_public_read on public.service_board for select to anon, authenticated using (true);
create policy service_board_public_write on public.service_board for all to anon, authenticated using (true) with check (true);
create policy screen_control_public_read on public.screen_control for select to anon, authenticated using (true);
create policy screen_control_public_write on public.screen_control for all to anon, authenticated using (true) with check (true);
create policy music_control_public_read on public.music_control for select to anon, authenticated using (true);
create policy music_control_public_write on public.music_control for all to anon, authenticated using (true) with check (true);

-- Sprint 2: mismo patrón público, tabla por tabla (ver migración simon_sprint2_modelo_admin).
