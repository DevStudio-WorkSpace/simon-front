import {
  DEFAULT_VIEWS_CONFIG,
  type ActivityLogAction,
  type ActivityLogEntry,
  type ActivityState,
  type InternalActivitiesData,
  type InternalActivityItem,
  type MonthlyGoalData,
  type MonthlyGoalItem,
  type MonthlyGoalStatus,
  type ScreenTickerItem,
  type SlideViewConfig,
  type SlideViewType,
  type TickerMessageType,
} from '../../domain/models';
import { computeMonthlyGoal, getCurrentMonthYear } from '../../lib/goalStorage';
import { recalculateActivities } from '../../lib/activitiesStorage';
import type { ScreenTheme } from '../../lib/screenTheme';
import { getSupabase, isSupabaseConfigured } from './client';

/** Mapeo bidireccional entre los códigos de vista en RP-TECH y los tipos internos del frontend. */
export const RPTECH_TO_FRONT_VIEW: Record<string, SlideViewType> = {
  programacion: 'servicios',
  proximos_servicios: 'proximos_servicios',
  puntualidad_dia: 'puntualidad',
  puntualidad_semana: 'puntualidad_semana',
  puntualidad_mes: 'puntualidad_mes',
  anuncios: 'anuncio',
  meta: 'meta',
  actividades: 'actividades',
};

export const FRONT_TO_RPTECH_VIEW: Partial<Record<SlideViewType, string>> = {
  servicios: 'programacion',
  proximos_servicios: 'proximos_servicios',
  puntualidad: 'puntualidad_dia',
  puntualidad_semana: 'puntualidad_semana',
  puntualidad_mes: 'puntualidad_mes',
  anuncio: 'anuncios',
  meta: 'meta',
  actividades: 'actividades',
};

const VIEW_DEFAULT_TITLES: Record<SlideViewType, string> = {
  servicios: 'Servicios de hoy',
  proximos_servicios: 'Próximos servicios y por agendar',
  puntualidad: 'Puntualidad de hoy',
  puntualidad_semana: 'Puntualidad semanal',
  puntualidad_mes: 'Puntualidad mensual',
  puntualidad_equipos: 'Puntualidad por equipo',
  ranking: 'Ranking del mes',
  meta: 'Meta del mes',
  anuncio: 'Anuncio de hoy',
  actividades: 'Actividades internas',
};

export interface RptechScreenLiveState {
  pantalla_id: string;
  vista_actual: string | null;
  en_pausa: boolean;
  pausa_hasta: string | null;
  tema: 'claro' | 'oscuro' | null;
  musica_lista: string | null;
  musica_sonando: boolean;
  musica_saltar_en: string | null;
}

export function mapRptechTheme(tema: string | null | undefined): ScreenTheme {
  return tema === 'oscuro' ? 'dark' : 'light';
}

export function isScreenPausedNow(enPausa: boolean, pausaHasta: string | null): boolean {
  if (!enPausa) return false;
  if (!pausaHasta) return true;
  const untilMs = Date.parse(pausaHasta);
  if (Number.isNaN(untilMs)) return enPausa;
  return untilMs > Date.now();
}

/** Lee la fila única de estado en vivo que ve la TV (`simon_pantalla_estado`). */
export async function getScreenLiveState(): Promise<RptechScreenLiveState | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await getSupabase()
    .from('simon_pantalla_estado')
    .select('*')
    .limit(1)
    .maybeSingle();
  if (error) {
    if (error.code === '42501') return null;
    throw new Error(error.message);
  }
  return (data as RptechScreenLiveState | null) ?? null;
}

/** Suscripción Realtime a cambios de estado en vivo de la pantalla. */
export function subscribeScreenLiveState(
  pantallaId: string,
  onUpdate: (state: RptechScreenLiveState) => void,
): () => void {
  if (!isSupabaseConfigured || !pantallaId) return () => {};
  const db = getSupabase();
  const channel = db
    .channel(`estado-tv-${pantallaId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'simon_pantalla_estado',
        filter: `pantalla_id=eq.${pantallaId}`,
      },
      (payload) => {
        if (payload.new) onUpdate(payload.new as RptechScreenLiveState);
      },
    )
    .subscribe();

  return () => {
    void db.removeChannel(channel);
  };
}

const RPTECH_SUPPORTED_VIEWS: SlideViewType[] = [
  'servicios',
  'proximos_servicios',
  'puntualidad',
  'puntualidad_semana',
  'puntualidad_mes',
  'meta',
  'anuncio',
  'actividades',
];

/** Lee la rotación de vistas configurada en `simon_pantalla_vistas`. */
export async function getScreenViewsRemote(): Promise<SlideViewConfig[] | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await getSupabase()
    .from('simon_pantalla_vistas')
    .select('id, vista, orden, segundos, activa')
    .order('orden', { ascending: true });
  if (error) {
    if (error.code === '42501') return null;
    throw new Error(error.message);
  }
  if (!data || data.length === 0) return null;

  const seenTipos = new Set<SlideViewType>();
  const mapped: SlideViewConfig[] = (
    data as Array<{
      id: string;
      vista: string;
      orden: number;
      segundos: number;
      activa: boolean;
    }>
  )
    .map((row, idx) => {
      const tipo = RPTECH_TO_FRONT_VIEW[row.vista];
      if (!tipo || seenTipos.has(tipo)) return null;
      seenTipos.add(tipo);
      const canonicalId =
        DEFAULT_VIEWS_CONFIG.find((v) => v.tipo === tipo)?.id ?? 100 + idx;
      return {
        id: canonicalId,
        tipo,
        title: VIEW_DEFAULT_TITLES[tipo],
        order: row.orden,
        seconds: Math.max(3, Math.min(600, row.segundos || 10)),
        active: Boolean(row.activa),
      } as SlideViewConfig;
    })
    .filter((v): v is SlideViewConfig => v !== null);

  // Incluye las demás vistas válidas de RP-TECH que aún no tienen fila como inactivas,
  // para que el admin pueda verlas y activarlas desde "Secuencia de vistas".
  let nextOrder = mapped.reduce((max, v) => Math.max(max, v.order), 0) + 1;
  for (const tipo of RPTECH_SUPPORTED_VIEWS) {
    if (seenTipos.has(tipo)) continue;
    const def = DEFAULT_VIEWS_CONFIG.find((v) => v.tipo === tipo);
    mapped.push({
      id: def?.id ?? 200 + nextOrder,
      tipo,
      title: VIEW_DEFAULT_TITLES[tipo],
      order: nextOrder++,
      seconds: def?.seconds ?? 10,
      active: false,
    });
  }

  return mapped;
}

/**
 * Actualiza (o crea si aún no existe) orden, segundos y estado activo de las vistas
 * en `simon_pantalla_vistas` (solo gerente).
 */
export async function saveScreenViewsRemote(views: SlideViewConfig[]): Promise<void> {
  if (!isSupabaseConfigured) return;
  const db = getSupabase();

  const { data: existingRows, error: readErr } = await db
    .from('simon_pantalla_vistas')
    .select('id, vista, pantalla_id');
  if (readErr) throw new Error(readErr.message);

  const byVista = new Map<string, { id: string; pantalla_id: string }>();
  let pantallaId: string | null = null;
  for (const row of (existingRows ?? []) as Array<{
    id: string;
    vista: string;
    pantalla_id: string;
  }>) {
    byVista.set(row.vista, { id: row.id, pantalla_id: row.pantalla_id });
    if (!pantallaId && row.pantalla_id) pantallaId = row.pantalla_id;
  }

  if (!pantallaId) {
    const live = await getScreenLiveState();
    pantallaId = live?.pantalla_id ?? null;
  }

  for (const view of views) {
    const vistaCode = FRONT_TO_RPTECH_VIEW[view.tipo];
    if (!vistaCode) continue;
    const orden = Math.max(1, Math.round(view.order));
    const segundos = Math.max(3, Math.min(600, Math.round(view.seconds || 10)));
    const existing = byVista.get(vistaCode);

    if (existing) {
      const { error } = await db
        .from('simon_pantalla_vistas')
        .update({ orden, segundos, activa: view.active })
        .eq('id', existing.id);
      if (error) throw new Error(error.message);
    } else if (pantallaId) {
      const { error } = await db.from('simon_pantalla_vistas').insert({
        pantalla_id: pantallaId,
        vista: vistaCode,
        orden,
        segundos,
        activa: view.active,
      });
      if (error) throw new Error(error.message);
    }
  }
}

/** Lee las metas del mes actual desde `simon_metas` (soporta múltiples metas y campos v1.2). */
export async function getMonthlyGoalRemote(
  anio?: number,
  mes?: number,
): Promise<MonthlyGoalData | null> {
  if (!isSupabaseConfigured) return null;
  const current = getCurrentMonthYear();
  const targetYear = anio ?? current.year;
  const targetMonth = mes ?? current.month;

  const { data, error } = await getSupabase()
    .from('simon_metas')
    .select('id, anio, mes, porcentaje, titulo, estado, visible, fecha_limite, imagen_url, creado_en')
    .eq('anio', targetYear)
    .eq('mes', targetMonth)
    .order('creado_en', { ascending: true });

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) return null;

  const rows = data as Array<{
    id: string;
    anio: number;
    mes: number;
    porcentaje: number;
    titulo: string | null;
    estado: string | null;
    visible: boolean | null;
    fecha_limite: string | null;
    imagen_url: string | null;
  }>;

  const items: MonthlyGoalItem[] = rows.map((row) => ({
    id: row.id,
    title: row.titulo?.trim() || 'Meta comercial del mes',
    progressPercentage: Math.max(0, Math.min(100, Number(row.porcentaje ?? 0))),
    status: (row.estado as MonthlyGoalStatus) || 'iniciado',
    visible: row.visible ?? true,
    imageDataUrl: row.imagen_url ?? null,
    deadlineDate: row.fecha_limite ?? current.lastDayISO,
  }));

  const primary = items.find((i) => i.visible) ?? items[0];
  return computeMonthlyGoal(
    primary?.progressPercentage ?? 0,
    current.monthName,
    items,
    targetYear,
  );
}

/** Guarda/sincroniza las metas del mes en `simon_metas` (insert/update/delete por fila). */
export async function saveMonthlyGoalRemote(
  anio: number,
  mes: number,
  porcentaje: number,
  items?: MonthlyGoalItem[],
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const db = getSupabase();

  const { data: existingRows, error: readErr } = await db
    .from('simon_metas')
    .select('id')
    .eq('anio', anio)
    .eq('mes', mes);
  if (readErr) throw new Error(readErr.message);

  const existingIds = new Set(
    ((existingRows ?? []) as Array<{ id: string }>).map((r) => r.id),
  );

  if (items && items.length > 0) {
    const keptIds = new Set<string>();
    for (const item of items) {
      const payload = {
        anio,
        mes,
        porcentaje: Math.max(0, Math.min(100, Math.round(item.progressPercentage))),
        titulo: item.title.trim() || 'Meta comercial del mes',
        estado: item.status || 'iniciado',
        visible: Boolean(item.visible),
        fecha_limite: item.deadlineDate || null,
        imagen_url: item.imageDataUrl || null,
      };
      if (UUID_PATTERN.test(item.id) && existingIds.has(item.id)) {
        keptIds.add(item.id);
        const { error } = await db.from('simon_metas').update(payload).eq('id', item.id);
        if (error) throw new Error(error.message);
      } else {
        const { data: inserted, error } = await db
          .from('simon_metas')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw new Error(error.message);
        if (inserted && (inserted as { id?: string }).id) {
          keptIds.add((inserted as { id: string }).id);
        }
      }
    }

    for (const oldId of existingIds) {
      if (!keptIds.has(oldId)) {
        await db.from('simon_metas').delete().eq('id', oldId);
      }
    }
    return;
  }

  // Fallback de una sola meta (por porcentaje)
  const safePct = Math.max(0, Math.min(100, Math.round(porcentaje)));
  const firstId = Array.from(existingIds)[0];
  if (firstId) {
    const { error } = await db.from('simon_metas').update({ porcentaje: safePct }).eq('id', firstId);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await db.from('simon_metas').insert({
      anio,
      mes,
      porcentaje: safePct,
      titulo: 'Meta comercial del mes',
      estado: 'iniciado',
      visible: true,
    });
    if (error) throw new Error(error.message);
  }
}

/** Lee actividades internas y su bitácora desde `simon_actividades` + `simon_actividades_bitacora`. */
export async function listActivitiesRemote(): Promise<InternalActivitiesData | null> {
  if (!isSupabaseConfigured) return null;
  const db = getSupabase();

  const [actsRes, logsRes, cfgRes, peopleRes] = await Promise.all([
    db.from('simon_actividades').select('id, persona_id, titulo, estado, siguiente_paso'),
    db
      .from('simon_actividades_bitacora')
      .select('id, actividad_id, autor_nombre, accion, que_hizo, pendiente, siguiente_paso, creado_en')
      .order('creado_en', { ascending: false })
      .limit(100),
    db
      .from('simon_configuracion')
      .select('disponible_titulo, disponible_requisito')
      .limit(1)
      .maybeSingle(),
    db.from('asistencia_personas').select('id, nombre_mostrar, nombre_corto'),
  ]);

  if (actsRes.error) throw new Error(actsRes.error.message);

  const nameById = new Map<string, string>();
  for (const p of (peopleRes.data ?? []) as Array<{
    id: string;
    nombre_mostrar: string;
    nombre_corto: string | null;
  }>) {
    nameById.set(p.id, p.nombre_corto || p.nombre_mostrar);
  }

  const activities: InternalActivityItem[] = (
    (actsRes.data ?? []) as Array<{
      id: string;
      persona_id: string | null;
      titulo: string;
      estado: string;
      siguiente_paso: string | null;
    }>
  ).map((row) => ({
    id: row.id,
    technicianName: (row.persona_id && nameById.get(row.persona_id)) || 'Sin asignar',
    activityTitle: row.titulo,
    state: row.estado as ActivityState,
    nextStep: row.siguiente_paso ?? '',
  }));

  const activityLog: ActivityLogEntry[] = (
    (logsRes.data ?? []) as Array<{
      id: string;
      actividad_id: string;
      autor_nombre: string;
      accion: string;
      que_hizo: string | null;
      pendiente: string | null;
      siguiente_paso: string | null;
      creado_en: string;
    }>
  ).map((log) => ({
    id: log.id,
    activityId: log.actividad_id,
    authorName: log.autor_nombre,
    action: log.accion as ActivityLogAction,
    whatDidYouDo: log.que_hizo ?? '',
    pending: log.pendiente ?? '',
    nextStep: log.siguiente_paso ?? '',
    createdAt: log.creado_en,
  }));

  const cfg = cfgRes.data as {
    disponible_titulo?: string | null;
    disponible_requisito?: string | null;
  } | null;

  return recalculateActivities({
    inProgressCount: 0,
    pausedByServiceCount: 0,
    readyForReviewCount: 0,
    activities,
    availableToTake: {
      title: cfg?.disponible_titulo ?? '',
      requirement: cfg?.disponible_requisito ?? '',
    },
    activityLog,
  });
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_RPTECH_ACTIVITY_STATES = new Set([
  'asignada',
  'en_curso',
  'pausada_por_servicio',
  'bloqueada',
  'lista_para_revision',
  'validada',
]);

function mapActivityStateToRptech(state: string): string {
  if (VALID_RPTECH_ACTIVITY_STATES.has(state)) return state;
  if (state === 'iniciado') return 'asignada';
  if (state === 'cancelado') return 'bloqueada';
  return 'asignada';
}

/** Crea o actualiza una fila en `simon_actividades` y devuelve su UUID real. */
export async function upsertActivityRemote(item: InternalActivityItem): Promise<string> {
  if (!isSupabaseConfigured) return item.id;
  const db = getSupabase();
  const { data: people } = await db
    .from('asistencia_personas')
    .select('id, nombre_mostrar, nombre_corto');
  const norm = item.technicianName.trim().toLowerCase();
  const matchedPerson = (
    (people ?? []) as Array<{ id: string; nombre_mostrar: string; nombre_corto: string | null }>
  ).find(
    (p) =>
      p.nombre_mostrar.trim().toLowerCase() === norm ||
      (p.nombre_corto ?? '').trim().toLowerCase() === norm,
  );

  const payload = {
    persona_id: matchedPerson?.id ?? null,
    titulo: item.activityTitle.trim().slice(0, 120),
    estado: mapActivityStateToRptech(item.state),
    siguiente_paso: (item.nextStep ?? '').trim().slice(0, 200),
  };

  if (UUID_PATTERN.test(item.id)) {
    const { error } = await db.from('simon_actividades').update(payload).eq('id', item.id);
    if (error) throw new Error(error.message);
    return item.id;
  }

  const { data, error } = await db
    .from('simon_actividades')
    .insert(payload)
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return (data as { id: string }).id;
}

/** Elimina una actividad de `simon_actividades`. */
export async function deleteActivityRemote(id: string): Promise<void> {
  if (!isSupabaseConfigured || !UUID_PATTERN.test(id)) return;
  const { error } = await getSupabase().from('simon_actividades').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Inserta una entrada en `simon_actividades_bitacora`. */
export async function addActivityLogRemote(
  activityId: string,
  entry: Omit<ActivityLogEntry, 'id' | 'activityId'>,
): Promise<void> {
  if (!isSupabaseConfigured || !UUID_PATTERN.test(activityId)) return;
  const { error } = await getSupabase().from('simon_actividades_bitacora').insert({
    actividad_id: activityId,
    autor_nombre: (entry.authorName || 'Coordinación').trim().slice(0, 80),
    accion: entry.action,
    que_hizo: (entry.whatDidYouDo || 'Actualización').trim().slice(0, 500),
    pendiente: (entry.pending ?? '').trim().slice(0, 500),
    siguiente_paso: (entry.nextStep ?? '').trim().slice(0, 200),
  });
  if (error) throw new Error(error.message);
}

/** Lee mensajes manuales de la cinta desde `simon_cinta`. */
export async function listTickerRemote(): Promise<ScreenTickerItem[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from('simon_cinta')
    .select('id, tipo, texto, desde, hasta, activo, orden')
    .eq('activo', true)
    .order('orden', { ascending: true });
  if (error) throw new Error(error.message);

  return (
    (data ?? []) as Array<{
      id: string;
      tipo: string;
      texto: string;
      desde: string | null;
      hasta: string | null;
      activo: boolean;
    }>
  ).map((row) => ({
    id: row.id,
    type: row.tipo as TickerMessageType,
    origin: 'manual',
    text: row.texto,
    startsAt: row.desde ?? '',
    endsAt: row.hasta ?? '',
    active: Boolean(row.activo),
  }));
}

/** Suscripción Realtime a cambios en `simon_cinta`. */
export function subscribeTickerRemote(onChange: () => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const db = getSupabase();
  const channel = db
    .channel('simon-cinta-rt')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'simon_cinta' }, () => {
      onChange();
    })
    .subscribe();

  return () => {
    void db.removeChannel(channel);
  };
}

export interface ScreenRoleUserOption {
  perfilId: string;
  nombreCompleto: string;
}

/** Lista los usuarios vigentes con rol `pantalla` en RP-TECH para vincular una TV. */
export async function listScreenUsers(): Promise<ScreenRoleUserOption[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from('usuario_roles')
    .select('perfil_id, hasta, perfiles(nombre_completo), roles!inner(codigo)')
    .eq('roles.codigo', 'pantalla');
  if (error) throw new Error(error.message);

  const now = Date.now();
  return (
    (data ?? []) as Array<{
      perfil_id: string;
      hasta: string | null;
      perfiles: { nombre_completo?: string } | Array<{ nombre_completo?: string }> | null;
    }>
  )
    .filter((row) => {
      if (!row.hasta) return true;
      const ms = Date.parse(row.hasta);
      return Number.isNaN(ms) || ms > now;
    })
    .map((row) => {
      const profile = Array.isArray(row.perfiles) ? row.perfiles[0] : row.perfiles;
      return {
        perfilId: row.perfil_id,
        nombreCompleto: profile?.nombre_completo || row.perfil_id,
      };
    });
}

/** Lee el `usuario_id` actualmente vinculado a la pantalla en `simon_pantallas`. */
export async function getLinkedScreenUser(codigo: string): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await getSupabase()
    .from('simon_pantallas')
    .select('usuario_id')
    .eq('codigo', codigo)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as { usuario_id?: string | null } | null)?.usuario_id ?? null;
}

/**
 * Vincula o desvincula un usuario con rol `pantalla` a `simon_pantallas` usando la RPC v1.2
 * `simon_vincular_pantalla(p_codigo, p_usuario)`.
 * Devuelve true si se aplicó; false si el usuario actual no tiene permiso (coordinador).
 */
export async function linkScreenUser(codigo: string, perfilId: string | null): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const db = getSupabase();
  const { error: rpcError } = await db.rpc('simon_vincular_pantalla', {
    p_codigo: codigo,
    p_usuario: perfilId,
  });
  if (!rpcError) return true;

  // Si la RPC devolvió 42501 (permiso denegado), el usuario no es gerente.
  if (rpcError.code === '42501') return false;
  throw new Error(rpcError.message);
}

export interface RptechCatalogsData {
  modalidades: Array<{ id: string; nombre: string; remota: boolean }>;
  tiposServicio: Array<{ id: string; nombre: string }>;
  lineasMaquina: Array<{ id: string; nombre: string }>;
  motivosEspera: Array<{ id: string; nombre: string }>;
  ciudades: Array<{ id: string; nombre: string }>;
}

/** Carga los catálogos activos reales de RP-TECH ordenados por `orden`. */
export async function fetchRptechCatalogs(): Promise<RptechCatalogsData> {
  if (!isSupabaseConfigured) {
    return { modalidades: [], tiposServicio: [], lineasMaquina: [], motivosEspera: [], ciudades: [] };
  }
  const db = getSupabase();
  const [modRes, tiposRes, lineasRes, motivosRes, ciudadesRes] = await Promise.all([
    db.from('modalidades').select('id, nombre, remota').eq('activo', true).order('orden', { ascending: true }),
    db.from('tipos_servicio').select('id, nombre').eq('activo', true).order('orden', { ascending: true }),
    db.from('lineas_maquina').select('id, nombre').eq('activo', true).order('orden', { ascending: true }),
    db.from('motivos_espera').select('id, nombre').eq('activo', true).order('orden', { ascending: true }),
    db.from('ciudades').select('id, nombre').eq('activo', true).order('nombre', { ascending: true }),
  ]);

  const toList = (rows: unknown): Array<{ id: string; nombre: string }> =>
    ((rows ?? []) as Array<{ id: string; nombre?: string | null }>)
      .filter((r) => Boolean(r.nombre))
      .map((r) => ({ id: r.id, nombre: String(r.nombre) }));

  const modalidades = ((modRes.data ?? []) as Array<{ id: string; nombre?: string | null; remota?: boolean }>)
    .filter((r) => Boolean(r.nombre))
    .map((r) => ({ id: r.id, nombre: String(r.nombre), remota: Boolean(r.remota) }));

  return {
    modalidades,
    tiposServicio: toList(tiposRes.data),
    lineasMaquina: toList(lineasRes.data),
    motivosEspera: toList(motivosRes.data),
    ciudades: toList(ciudadesRes.data),
  };
}

export interface RptechCiudadRow {
  id: string;
  nombre: string;
  pide_distrito: boolean;
  orden: number;
  activo: boolean;
}

/** Lista todas las ciudades de RP-TECH (activas e inactivas) ordenadas por `orden`. */
export async function listCiudadesRemote(): Promise<RptechCiudadRow[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from('ciudades')
    .select('id, nombre, pide_distrito, orden, activo')
    .order('nombre', { ascending: true });
  if (error) {
    if (error.code === '42501') return [];
    throw new Error(error.message);
  }
  return (data ?? []) as RptechCiudadRow[];
}

/** Crea una nueva ciudad en la tabla `ciudades` de RP-TECH. */
export async function createCiudadRemote(input: {
  nombre: string;
  pide_distrito?: boolean;
  orden?: number;
}): Promise<RptechCiudadRow> {
  const { data, error } = await getSupabase()
    .from('ciudades')
    .insert({
      nombre: input.nombre.trim(),
      pide_distrito: Boolean(input.pide_distrito),
      orden: Number.isFinite(input.orden) ? Number(input.orden) : 100,
      activo: true,
    })
    .select('id, nombre, pide_distrito, orden, activo')
    .single();
  if (error) throw new Error(error.message);
  return data as RptechCiudadRow;
}

/** Activa o desactiva una ciudad en `ciudades`. */
export async function toggleCiudadRemote(id: string, activo: boolean): Promise<void> {
  const { error } = await getSupabase().from('ciudades').update({ activo }).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Elimina una ciudad de `ciudades` (si no está referenciada). */
export async function deleteCiudadRemote(id: string): Promise<void> {
  const { error } = await getSupabase().from('ciudades').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export interface RptechClientOption {
  id: string;
  nombre: string;
}

/** Busca clientes reales de RP-TECH usando `rpc('buscar_clientes', { p_texto })`. */
export async function searchRptechClients(texto: string): Promise<RptechClientOption[]> {
  if (!isSupabaseConfigured) return [];
  const trimmed = texto.trim();
  const { data, error } = await getSupabase().rpc('buscar_clientes', {
    p_texto: trimmed,
  });
  if (error || !Array.isArray(data)) return [];
  return (data as Array<{ id?: string; nombre?: string; razon_social?: string }>)
    .map((row) => ({
      id: String(row.id ?? ''),
      nombre: String(row.nombre ?? row.razon_social ?? '').trim(),
    }))
    .filter((row) => Boolean(row.nombre));
}
