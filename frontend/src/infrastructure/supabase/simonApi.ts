import type {
  SimonAtencionModalidad,
  SimonConfiguracion,
  SimonImportacionLog,
  SimonMarcacion,
  SimonModuleDataset,
  SimonNovedad,
  SimonPersona,
  SimonServicioManual,
} from '../../domain/models/sprint2';
import { DEFAULT_SIMON_CONFIG } from '../mocks/sprint2/fixtures';
import { limaTodayKey, parseTimeToSeconds } from '../mocks/sprint2/attendanceEngine';
import { getSupabase, isSupabaseConfigured } from './client';

/** Tablas oficiales de RP-TECH (docs/tablas-rptech-para-simon.md). */
const T = {
  asistenciaConfig: 'asistencia_configuracion',
  simonConfig: 'simon_configuracion',
  personas: 'asistencia_personas',
  marcaciones: 'asistencia_marcaciones',
  novedades: 'asistencia_novedades',
  servicios: 'simon_servicios_manuales',
  importaciones: 'asistencia_importaciones',
  notasDia: 'asistencia_notas_dia',
} as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

function hhmm(value: string | null | undefined): string | null {
  return value ? String(value).slice(0, 5) : null;
}

function addMinutesToHHMM(baseHHMM: string, minutes: number): string {
  const totalSec = parseTimeToSeconds(`${baseHHMM}:00`) + Math.max(0, minutes) * 60;
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function diffMinutes(baseHHMM: string, targetHHMM: string): number {
  const diffSec = parseTimeToSeconds(`${targetHHMM}:00`) - parseTimeToSeconds(`${baseHHMM}:00`);
  return Math.max(0, Math.min(59, Math.round(diffSec / 60)));
}

function motivoKey(personaId: string, fecha: string): string {
  return `${personaId}|${fecha}`;
}

function sanitizePersonName(value: string, maxLen: number): string {
  // CHECK RP-TECH: sin '/', longitud mínima 1/2 y máxima 30/80.
  return value.replace(/\//g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function inferModalidadFromRow(
  mod: { nombre?: string | null; remota?: boolean | null } | null | undefined,
): SimonAtencionModalidad {
  if (!mod) return 'visita';
  if (mod.remota) return 'remoto';
  const norm = (mod.nombre ?? '').toLowerCase();
  if (norm.includes('remot')) return 'remoto';
  if (norm.includes('taller') || norm.includes('local') || norm.includes('oficina')) return 'local';
  return 'visita';
}

type Row = Record<string, unknown>;

function firstRel<T extends Row>(val: unknown): T | null {
  if (!val) return null;
  if (Array.isArray(val)) return (val[0] as T | undefined) ?? null;
  return val as T;
}

/**
 * Lee el dataset del módulo desde las tablas reales de RP-TECH.
 * Requiere sesión autenticada (`supabase.auth.signInWithPassword`).
 */
export async function loadSimonDataset(): Promise<SimonModuleDataset | null> {
  if (!isSupabaseConfigured) return null;
  const db = getSupabase();

  const [asistCfg, simonCfg, personas, marcaciones, novedades, servicios, importaciones, notas] =
    await Promise.all([
      db.from(T.asistenciaConfig).select('*').limit(1).maybeSingle(),
      db.from(T.simonConfig).select('*').limit(1).maybeSingle(),
      db.from(T.personas).select('*').order('nombre_mostrar'),
      db.from(T.marcaciones).select('*').order('fecha', { ascending: false }).limit(1000),
      db.from(T.novedades).select('*').order('desde', { ascending: false }).limit(500),
      db
        .from(T.servicios)
        .select(
          'id, fecha, hora, cliente_id, cliente_texto, tipo_servicio_id, linea_id, modalidad_id, tecnico_id, acompanante_id, prioridad, estado, motivo_espera_id, posventa_pendiente, clientes(razon_social), tipos_servicio(nombre), lineas_maquina(nombre), modalidades(nombre, remota), motivos_espera(nombre)',
        )
        .order('fecha'),
      db.from(T.importaciones).select('*').order('creado_en', { ascending: false }).limit(50),
      db.from(T.notasDia).select('*').limit(1000),
    ]);

  if (personas.error) throw new Error(personas.error.message);
  const personasRows = (personas.data ?? []) as Row[];

  const aCfg = (asistCfg.data ?? {}) as Row;
  const sCfg = (simonCfg.data ?? {}) as Row;

  const horaEntrada = hhmm(aCfg.hora_entrada as string | null) ?? DEFAULT_SIMON_CONFIG.hora_entrada;
  const tolMin =
    typeof aCfg.tolerancia_minutos === 'number'
      ? aCfg.tolerancia_minutos
      : diffMinutes(DEFAULT_SIMON_CONFIG.hora_entrada, DEFAULT_SIMON_CONFIG.tolerancia_hasta);

  const configuracion: SimonConfiguracion = {
    hora_entrada: horaEntrada,
    tolerancia_hasta: addMinutesToHHMM(horaEntrada, tolMin),
    ingreso_hasta: hhmm(aCfg.ingreso_hasta as string | null) ?? DEFAULT_SIMON_CONFIG.ingreso_hasta,
    dias_laborables: Array.isArray(aCfg.dias_laborables)
      ? (aCfg.dias_laborables as number[])
      : DEFAULT_SIMON_CONFIG.dias_laborables,
    limite_en_cliente:
      hhmm(aCfg.limite_en_cliente as string | null) ?? DEFAULT_SIMON_CONFIG.limite_en_cliente,
    fuente_servicios:
      (sCfg.fuente_servicios as SimonConfiguracion['fuente_servicios']) ??
      DEFAULT_SIMON_CONFIG.fuente_servicios,
    nombres_servicio:
      (sCfg.nombres_servicio as Record<string, string>) ?? DEFAULT_SIMON_CONFIG.nombres_servicio,
    meta_texto: (sCfg.meta_texto as string) ?? DEFAULT_SIMON_CONFIG.meta_texto,
    minutos_pausa:
      typeof sCfg.minutos_pausa === 'number'
        ? sCfg.minutos_pausa
        : DEFAULT_SIMON_CONFIG.minutos_pausa,
    mes_puntualidad_tv:
      typeof sCfg.mes_tv_anio === 'number' && typeof sCfg.mes_tv_mes === 'number'
        ? { anio: sCfg.mes_tv_anio, mes: sCfg.mes_tv_mes }
        : null,
    semanas_puntualidad_tv:
      typeof sCfg.semana_tv_primera === 'string' && sCfg.semana_tv_primera
        ? {
            primera: sCfg.semana_tv_primera,
            segunda:
              typeof sCfg.semana_tv_segunda === 'string' && sCfg.semana_tv_segunda
                ? sCfg.semana_tv_segunda
                : null,
          }
        : null,
    url_vista_previa:
      typeof sCfg.url_vista_previa === 'string' && sCfg.url_vista_previa.trim()
        ? sCfg.url_vista_previa.trim()
        : undefined,
  };

  const mappedPersonas: SimonPersona[] = personasRows.map((r) => {
    const pHoraEntrada = hhmm(r.hora_entrada as string | null);
    const pTolMin = typeof r.tolerancia_minutos === 'number' ? r.tolerancia_minutos : null;
    return {
      id: String(r.id),
      nombre_mostrar: String(r.nombre_mostrar ?? ''),
      nombre_corto: String(r.nombre_corto ?? r.nombre_mostrar ?? ''),
      nombre_huellero: (r.nombre_huellero as string | null) ?? null,
      codigo_huellero: (r.codigo_huellero as string | null) ?? null,
      perfil_id: (r.perfil_id as string | null) ?? null,
      area: (r.area as SimonPersona['area']) ?? 'otra',
      equipo_tecnico: Boolean(r.equipo_tecnico),
      hora_entrada: pHoraEntrada,
      tolerancia_hasta:
        pTolMin !== null ? addMinutesToHHMM(pHoraEntrada ?? horaEntrada, pTolMin) : null,
      dias_laborables: Array.isArray(r.dias_laborables) ? (r.dias_laborables as number[]) : null,
      desde: (r.desde as string | null) ?? limaTodayKey(),
      hasta: (r.hasta as string | null) ?? null,
      estado: (r.estado as SimonPersona['estado']) ?? 'activa',
    };
  });

  const mappedMarcaciones: SimonMarcacion[] = ((marcaciones.data ?? []) as Row[]).map((r) => ({
    id: String(r.id),
    persona_id: String(r.persona_id),
    fecha: String(r.fecha),
    hora: String(r.hora).slice(0, 8),
    origen: (r.origen as SimonMarcacion['origen']) ?? 'manual',
    importacion_id: (r.importacion_id as string | null) ?? null,
  }));

  const mappedNovedades: SimonNovedad[] = ((novedades.data ?? []) as Row[]).map((r) => ({
    id: String(r.id),
    persona_id: (r.persona_id as string | null) ?? null,
    tipo: r.tipo as SimonNovedad['tipo'],
    desde: String(r.desde),
    hasta: String(r.hasta),
    hora_llegada: hhmm(r.hora_llegada as string | null),
    hora_limite: hhmm(r.hora_limite as string | null),
  }));

  const mappedServicios: SimonServicioManual[] = ((servicios.data ?? []) as Row[]).map((r) => {
    const cli = firstRel<{ razon_social?: string }>(r.clientes);
    const tipo = firstRel<{ nombre?: string }>(r.tipos_servicio);
    const linea = firstRel<{ nombre?: string }>(r.lineas_maquina);
    const mod = firstRel<{ nombre?: string; remota?: boolean }>(r.modalidades);
    const motivo = firstRel<{ nombre?: string }>(r.motivos_espera);

    return {
      id: String(r.id),
      origen: 'manual',
      numero_orden: null,
      fecha: String(r.fecha ?? ''),
      hora: hhmm(r.hora as string | null),
      cliente_id: (r.cliente_id as string | null) ?? null,
      cliente_texto: String(cli?.razon_social ?? r.cliente_texto ?? ''),
      atencion: inferModalidadFromRow(mod),
      tipo_servicio: String(tipo?.nombre ?? ''),
      maquina: linea?.nombre ?? null,
      tecnico_id: (r.tecnico_id as string | null) ?? null,
      acompanante_id: (r.acompanante_id as string | null) ?? null,
      prioridad: (r.prioridad as SimonServicioManual['prioridad']) ?? 'normal',
      estado: (r.estado as SimonServicioManual['estado']) ?? 'programado',
      motivo_espera: motivo?.nombre ?? null,
      posventa_pendiente: Boolean(r.posventa_pendiente),
    };
  });

  const mappedImportaciones: SimonImportacionLog[] = ((importaciones.data ?? []) as Row[]).map(
    (r) => ({
      id: String(r.id),
      archivo: String(r.archivo ?? ''),
      fecha: String(r.creado_en ?? r.fecha ?? ''),
      filas: Number(r.filas ?? 0),
      insertadas: Number(r.insertadas ?? 0),
      repetidas: Number(r.repetidas ?? 0),
      personas_nuevas: Number(r.personas_nuevas ?? 0),
    }),
  );

  const motivosMap = Object.fromEntries(
    ((notas.data ?? []) as Row[]).map((r) => [
      motivoKey(String(r.persona_id), String(r.fecha)),
      String(r.motivo ?? ''),
    ]),
  );

  return {
    configuracion,
    personas: mappedPersonas,
    marcaciones: mappedMarcaciones,
    novedades: mappedNovedades,
    servicios: mappedServicios,
    importaciones: mappedImportaciones,
    motivos_sin_registro: motivosMap,
  };
}

// ============================================================================
// Mutaciones fila por fila contra RP-TECH (docs/tablas-rptech-para-simon.md)
// ============================================================================

export async function upsertPersonaRow(
  persona: SimonPersona,
  defaultHoraEntrada: string,
): Promise<string> {
  if (!isSupabaseConfigured) return persona.id;
  const db = getSupabase();
  const baseHora = persona.hora_entrada ?? defaultHoraEntrada;
  const tolMin = persona.tolerancia_hasta ? diffMinutes(baseHora, persona.tolerancia_hasta) : null;
  const nombreMostrar = sanitizePersonName(persona.nombre_mostrar, 80);
  const nombreCorto = sanitizePersonName(persona.nombre_corto || nombreMostrar, 30);

  const payload = {
    nombre_mostrar: nombreMostrar.length >= 2 ? nombreMostrar : `${nombreMostrar} .`.trim(),
    nombre_corto: nombreCorto || nombreMostrar.slice(0, 30),
    nombre_huellero: persona.nombre_huellero?.trim() || null,
    codigo_huellero: persona.codigo_huellero?.trim().slice(0, 20) || null,
    perfil_id: isUuid(persona.perfil_id) ? persona.perfil_id : null,
    area: persona.area,
    equipo_tecnico: Boolean(persona.equipo_tecnico),
    hora_entrada: persona.hora_entrada ? `${persona.hora_entrada}:00`.slice(0, 8) : null,
    tolerancia_minutos: tolMin,
    dias_laborables:
      persona.dias_laborables && persona.dias_laborables.length > 0
        ? persona.dias_laborables
        : null,
    desde: persona.desde || null,
    hasta: persona.hasta || null,
    estado: persona.estado,
  };

  if (isUuid(persona.id)) {
    const { error } = await db.from(T.personas).update(payload).eq('id', persona.id);
    if (error) throw new Error(error.message);
    return persona.id;
  }

  const { data, error } = await db.from(T.personas).insert(payload).select('id').single();
  if (error) throw new Error(error.message);
  return String((data as { id: string }).id);
}

export async function deletePersonaRow(id: string): Promise<void> {
  if (!isSupabaseConfigured || !isUuid(id)) return;
  const { error } = await getSupabase().from(T.personas).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Reemplaza o elimina la marcación MANUAL de una persona en una fecha.
 * Nunca toca marcaciones con origen 'huellero' o 'sinot'.
 */
export async function replaceManualPunchRow(
  personaId: string,
  fecha: string,
  horaHHMMSS: string | null,
): Promise<string | null> {
  if (!isSupabaseConfigured || !isUuid(personaId)) return null;
  const db = getSupabase();

  const { error: delErr } = await db
    .from(T.marcaciones)
    .delete()
    .eq('persona_id', personaId)
    .eq('fecha', fecha)
    .eq('origen', 'manual');
  if (delErr) throw new Error(delErr.message);

  if (!horaHHMMSS) return null;

  const { data, error: insErr } = await db
    .from(T.marcaciones)
    .insert({
      persona_id: personaId,
      fecha,
      hora: horaHHMMSS.slice(0, 8),
      origen: 'manual',
    })
    .select('id')
    .single();
  if (insErr) throw new Error(insErr.message);

  // Si se carga asistencia en una fecha anterior a `desde`, ajusta `desde` para que no salga "Antes de su ingreso".
  const { data: personRow } = await db
    .from(T.personas)
    .select('desde')
    .eq('id', personaId)
    .maybeSingle();
  const currentDesde = (personRow as { desde?: string | null } | null)?.desde ?? null;
  if (!currentDesde || fecha < currentDesde) {
    await db.from(T.personas).update({ desde: fecha }).eq('id', personaId);
  }

  return String((data as { id: string }).id);
}

export async function upsertNotaDiaRow(
  personaId: string,
  fecha: string,
  motivo: string,
): Promise<void> {
  if (!isSupabaseConfigured || !isUuid(personaId)) return;
  const db = getSupabase();
  const cleaned = motivo.trim().slice(0, 120);

  if (!cleaned) {
    const { error } = await db
      .from(T.notasDia)
      .delete()
      .eq('persona_id', personaId)
      .eq('fecha', fecha);
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await db
    .from(T.notasDia)
    .upsert({ persona_id: personaId, fecha, motivo: cleaned }, { onConflict: 'persona_id,fecha' });
  if (error) throw new Error(error.message);
}

export async function insertNovedadRow(novedad: Omit<SimonNovedad, 'id'>): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const isIngresoCliente = novedad.tipo === 'ingreso_en_cliente';
  const payload = {
    persona_id: isUuid(novedad.persona_id) ? novedad.persona_id : null,
    tipo: novedad.tipo,
    desde: novedad.desde,
    hasta: novedad.hasta >= novedad.desde ? novedad.hasta : novedad.desde,
    hora_llegada:
      isIngresoCliente && novedad.hora_llegada ? `${novedad.hora_llegada}:00`.slice(0, 8) : null,
    hora_limite:
      isIngresoCliente && novedad.hora_limite ? `${novedad.hora_limite}:00`.slice(0, 8) : null,
  };
  const { data, error } = await getSupabase().from(T.novedades).insert(payload).select('id').single();
  if (error) throw new Error(error.message);
  return String((data as { id: string }).id);
}

export async function deleteNovedadRow(id: string): Promise<void> {
  if (!isSupabaseConfigured || !isUuid(id)) return;
  const { error } = await getSupabase().from(T.novedades).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteDayNovedadesRow(personaId: string, fecha: string): Promise<void> {
  if (!isSupabaseConfigured || !isUuid(personaId)) return;
  const { error } = await getSupabase()
    .from(T.novedades)
    .delete()
    .eq('persona_id', personaId)
    .eq('desde', fecha)
    .eq('hasta', fecha);
  if (error) throw new Error(error.message);
}

export async function upsertServicioManualRow(
  servicio: SimonServicioManual,
  ciudadNombre?: string | null,
): Promise<string> {
  if (!isSupabaseConfigured) return servicio.id;
  const db = getSupabase();

  const [modRes, tipoRes, lineaRes, motivoRes, ciudadRes] = await Promise.all([
    db.from('modalidades').select('id, nombre, remota').eq('activo', true),
    db.from('tipos_servicio').select('id, nombre').eq('activo', true),
    db.from('lineas_maquina').select('id, nombre').eq('activo', true),
    db.from('motivos_espera').select('id, nombre').eq('activo', true),
    db.from('ciudades').select('id, nombre').eq('activo', true),
  ]);

  const mods = (modRes.data ?? []) as Array<{ id: string; nombre: string; remota: boolean }>;
  const matchedMod = mods.find((m) => inferModalidadFromRow(m) === servicio.atencion);

  const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase();
  const matchedTipo = ((tipoRes.data ?? []) as Array<{ id: string; nombre: string }>).find(
    (t) => norm(t.nombre) === norm(servicio.tipo_servicio),
  );
  const matchedLinea = ((lineaRes.data ?? []) as Array<{ id: string; nombre: string }>).find(
    (l) => norm(l.nombre) === norm(servicio.maquina),
  );
  const matchedMotivo =
    servicio.estado === 'en_espera'
      ? ((motivoRes.data ?? []) as Array<{ id: string; nombre: string }>).find(
          (m) => norm(m.nombre) === norm(servicio.motivo_espera),
        )
      : undefined;
  const matchedCiudad = ciudadNombre
    ? ((ciudadRes.data ?? []) as Array<{ id: string; nombre: string }>).find(
        (c) => norm(c.nombre) === norm(ciudadNombre),
      )
    : undefined;

  const clienteId = isUuid(servicio.cliente_id) ? servicio.cliente_id : null;
  const rawClienteTexto = servicio.cliente_texto.trim().slice(0, 120);
  const clienteTexto = clienteId
    ? null
    : rawClienteTexto.length >= 2
      ? rawClienteTexto
      : 'Cliente sin especificar';

  const tecnicoId = isUuid(servicio.tecnico_id) ? servicio.tecnico_id : null;
  const acompId =
    isUuid(servicio.acompanante_id) && servicio.acompanante_id !== tecnicoId
      ? servicio.acompanante_id
      : null;

  const payload = {
    fecha: servicio.fecha?.trim() || null,
    hora: servicio.hora ? `${servicio.hora}:00`.slice(0, 8) : null,
    cliente_id: clienteId,
    cliente_texto: clienteTexto,
    ciudad_id: matchedCiudad?.id ?? null,
    tipo_servicio_id: matchedTipo?.id ?? null,
    linea_id: matchedLinea?.id ?? null,
    modalidad_id: matchedMod?.id ?? null,
    tecnico_id: tecnicoId,
    acompanante_id: acompId,
    prioridad: servicio.prioridad,
    estado: servicio.estado,
    motivo_espera_id: servicio.estado === 'en_espera' ? (matchedMotivo?.id ?? null) : null,
    posventa_pendiente: Boolean(servicio.posventa_pendiente),
  };

  if (isUuid(servicio.id)) {
    const { error } = await db.from(T.servicios).update(payload).eq('id', servicio.id);
    if (error) throw new Error(error.message);
    return servicio.id;
  }

  const { data, error } = await db.from(T.servicios).insert(payload).select('id').single();
  if (error) throw new Error(error.message);
  return String((data as { id: string }).id);
}

export async function deleteServicioManualRow(id: string): Promise<void> {
  if (!isSupabaseConfigured || !isUuid(id)) return;
  const { error } = await getSupabase().from(T.servicios).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function saveConfiguracionRow(cfg: SimonConfiguracion): Promise<void> {
  if (!isSupabaseConfigured) return;
  const db = getSupabase();

  const { error: simonErr } = await db
    .from(T.simonConfig)
    .update({
      fuente_servicios: cfg.fuente_servicios,
      nombres_servicio: cfg.nombres_servicio,
      meta_texto: cfg.meta_texto.slice(0, 120),
      minutos_pausa: Math.max(1, Math.min(240, cfg.minutos_pausa || 10)),
      mes_tv_anio: cfg.mes_puntualidad_tv?.anio ?? null,
      mes_tv_mes: cfg.mes_puntualidad_tv?.mes ?? null,
      semana_tv_primera: cfg.semanas_puntualidad_tv?.primera ?? null,
      semana_tv_segunda: cfg.semanas_puntualidad_tv?.segunda ?? null,
      url_vista_previa: cfg.url_vista_previa?.trim() || null,
    })
    .not('fuente_servicios', 'is', null);
  if (simonErr) throw new Error(simonErr.message);

  const { error: asistErr } = await db
    .from(T.asistenciaConfig)
    .update({
      hora_entrada: `${cfg.hora_entrada}:00`.slice(0, 8),
      tolerancia_minutos: diffMinutes(cfg.hora_entrada, cfg.tolerancia_hasta),
      ingreso_hasta: `${cfg.ingreso_hasta}:00`.slice(0, 8),
      dias_laborables: cfg.dias_laborables,
      limite_en_cliente: `${cfg.limite_en_cliente}:00`.slice(0, 8),
    })
    .not('hora_entrada', 'is', null);
  if (asistErr) throw new Error(asistErr.message);
}

/** Conservado por compatibilidad; ahora solo persiste configuración y notas del día. */
export async function saveSimonDataset(dataset: SimonModuleDataset): Promise<void> {
  if (!isSupabaseConfigured) return;
  await saveConfiguracionRow(dataset.configuracion);
}
