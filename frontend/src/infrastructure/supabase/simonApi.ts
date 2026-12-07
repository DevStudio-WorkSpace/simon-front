import type {
  SimonConfiguracion,
  SimonImportacionLog,
  SimonMarcacion,
  SimonModuleDataset,
  SimonNovedad,
  SimonPersona,
  SimonServicioManual,
} from '../../domain/models/sprint2';
import { getSupabase, isSupabaseConfigured } from './client';

// Tablas del módulo Sprint 2 (ver supabase migración simon_sprint2_modelo_admin).
const T = {
  configuracion: 'simon_configuracion',
  personas: 'simon_personas',
  marcaciones: 'simon_marcaciones',
  novedades: 'simon_novedades',
  servicios: 'simon_servicios_manuales',
  importaciones: 'simon_importaciones',
  motivos: 'simon_motivos_sin_registro',
} as const;

/** Servicio sin fecha programada: la columna es NOT NULL, así que se guarda con el mismo centinela que servicesApi. */
const SIN_FECHA = '9999-12-31';

/** Postgres devuelve TIME como HH:MM:SS; el dominio usa HH:MM en horas de servicio y llegada. */
function hhmm(value: string | null): string | null {
  return value ? value.slice(0, 5) : null;
}

function motivoKey(personaId: string, fecha: string): string {
  return `${personaId}|${fecha}`;
}

type Row = Record<string, unknown>;

/**
 * Lee el dataset completo desde Supabase. Devuelve null si no hay personas cargadas,
 * para que la app use su copia local en vez de una base vacía.
 */
export async function loadSimonDataset(): Promise<SimonModuleDataset | null> {
  if (!isSupabaseConfigured) return null;
  const db = getSupabase();

  const [cfg, personas, marcaciones, novedades, servicios, importaciones, motivos] =
    await Promise.all([
      db.from(T.configuracion).select('data').eq('id', 1).maybeSingle(),
      db.from(T.personas).select('*').order('nombre_mostrar'),
      db.from(T.marcaciones).select('*'),
      db.from(T.novedades).select('*'),
      db.from(T.servicios).select('*').order('fecha').order('hora'),
      db.from(T.importaciones).select('*').order('fecha', { ascending: false }),
      db.from(T.motivos).select('*'),
    ]);

  for (const res of [cfg, personas, marcaciones, novedades, servicios, importaciones, motivos]) {
    if (res.error) throw new Error(res.error.message);
  }
  if (!personas.data || personas.data.length === 0) return null;

  const configuracion = (cfg.data?.data ?? null) as SimonConfiguracion | null;
  if (!configuracion) return null;

  const remote: SimonModuleDataset = {
    configuracion,
    personas: personas.data as SimonPersona[],
    marcaciones: (marcaciones.data as Row[]).map(
      (r) => ({ ...r, hora: String(r.hora).slice(0, 8) }) as SimonMarcacion,
    ),
    novedades: (novedades.data as Row[]).map(
      (r) =>
        ({
          ...r,
          hora_llegada: hhmm(r.hora_llegada as string | null),
          hora_limite: hhmm(r.hora_limite as string | null),
        }) as SimonNovedad,
    ),
    servicios: (servicios.data as Row[]).map(
      (r) =>
        ({
          ...r,
          hora: hhmm(r.hora as string | null),
          fecha: r.fecha === SIN_FECHA ? '' : r.fecha,
        }) as SimonServicioManual,
    ),
    importaciones: importaciones.data as SimonImportacionLog[],
    motivos_sin_registro: Object.fromEntries(
      (motivos.data as Row[]).map((r) => [
        motivoKey(r.persona_id as string, r.fecha as string),
        r.motivo as string,
      ]),
    ),
  };
  lastSynced = remote;
  return remote;
}

// Cada lote debe tener exactamente las mismas columnas. Si una fila trae una llave que otra
// no trae (por ejemplo created_at, que solo viene de la base), PostgREST pone NULL en las
// que faltan y no usa el DEFAULT, y las columnas NOT NULL fallan.
const pick = <T extends Record<string, unknown>>(
  row: T,
  columns: Array<[keyof T & string, unknown]>,
): Row =>
  Object.fromEntries(
    columns.map(([col, fallback]) => [col, row[col] === undefined ? fallback : row[col]]),
  );

const personaRow = (p: SimonPersona) =>
  pick(p as unknown as Row, [
    ['id', null],
    ['nombre_mostrar', null],
    ['nombre_corto', null],
    ['nombre_huellero', null],
    ['codigo_huellero', null],
    ['perfil_id', null],
    ['area', 'por_confirmar'],
    ['equipo_tecnico', false],
    ['hora_entrada', null],
    ['tolerancia_hasta', null],
    ['dias_laborables', null],
    ['desde', null],
    ['hasta', null],
    ['estado', 'por_revisar'],
  ]);

const marcacionRow = (m: SimonMarcacion) =>
  pick(m as unknown as Row, [
    ['id', null],
    ['persona_id', null],
    ['fecha', null],
    ['hora', null],
    ['origen', null],
    ['importacion_id', null],
  ]);

const novedadRow = (n: SimonNovedad) =>
  pick(n as unknown as Row, [
    ['id', null],
    ['persona_id', null],
    ['tipo', null],
    ['desde', null],
    ['hasta', null],
    ['hora_llegada', null],
    ['hora_limite', null],
  ]);

const servicioRow = (s: SimonServicioManual) =>
  pick({ ...s, fecha: s.fecha || SIN_FECHA } as unknown as Row, [
    ['id', null],
    ['origen', 'manual'],
    ['numero_orden', null],
    ['fecha', null],
    ['hora', null],
    ['cliente_id', null],
    ['cliente_texto', ''],
    ['atencion', null],
    ['tipo_servicio', ''],
    ['maquina', null],
    ['tecnico_id', null],
    ['acompanante_id', null],
    ['prioridad', 'normal'],
    ['estado', 'programado'],
    ['motivo_espera', null],
    ['posventa_pendiente', false],
    ['cerrado', false],
    ['anulado', false],
  ]);

const importacionRow = (i: SimonImportacionLog) =>
  pick(i as unknown as Row, [
    ['id', null],
    ['archivo', null],
    ['fecha', null],
    ['filas', 0],
    ['insertadas', 0],
    ['repetidas', 0],
    ['personas_nuevas', 0],
  ]);

// Última versión confirmada por Supabase. Solo se borra lo que aquí aparece y ya no está
// en el dataset que se guarda: así un navegador con copia vieja nunca borra datos que no conoce.
let lastSynced: SimonModuleDataset | null = null;

function idsOf<T>(rows: T[] | undefined, key: (r: T) => string): Set<string> {
  return new Set((rows ?? []).map(key));
}

async function upsertRows(table: string, key: string, rows: Row[]): Promise<void> {
  if (rows.length === 0) return;
  const { error } = await getSupabase().from(table).upsert(rows, { onConflict: key });
  if (error) throw new Error(`${table}: ${error.message}`);
}

async function deleteIds(table: string, key: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await getSupabase().from(table).delete().in(key, ids);
  if (error) throw new Error(`${table}: ${error.message}`);
}

/**
 * Guarda el dataset. Siempre hace upsert de lo que tiene. Solo borra las filas que la
 * última versión confirmada tenía y el dataset nuevo ya no tiene.
 * Orden: personas antes que marcaciones, novedades y servicios (llaves foráneas).
 */
export async function saveSimonDataset(dataset: SimonModuleDataset): Promise<void> {
  if (!isSupabaseConfigured) return;
  const db = getSupabase();
  const prev = lastSynced;

  const cfg = await db
    .from(T.configuracion)
    .upsert({ id: 1, data: dataset.configuracion, updated_at: new Date().toISOString() });
  if (cfg.error) throw new Error(cfg.error.message);

  const removedIds = (get: (d: SimonModuleDataset) => { id: string }[]): string[] => {
    if (!prev) return [];
    const keep = idsOf(get(dataset), (r) => r.id);
    return get(prev)
      .map((r) => r.id)
      .filter((id) => !keep.has(id));
  };

  // Hijos antes que padres al borrar; padres antes que hijos al subir.
  await deleteIds(
    T.marcaciones,
    'id',
    removedIds((d) => d.marcaciones),
  );
  await deleteIds(
    T.novedades,
    'id',
    removedIds((d) => d.novedades),
  );
  await deleteIds(
    T.servicios,
    'id',
    removedIds((d) => d.servicios),
  );
  await deleteIds(
    T.personas,
    'id',
    removedIds((d) => d.personas),
  );
  await deleteIds(
    T.importaciones,
    'id',
    removedIds((d) => d.importaciones as { id: string }[]),
  );

  await upsertRows(T.personas, 'id', dataset.personas.map(personaRow));
  await upsertRows(T.marcaciones, 'id', dataset.marcaciones.map(marcacionRow));
  await upsertRows(T.novedades, 'id', dataset.novedades.map(novedadRow));
  await upsertRows(T.servicios, 'id', dataset.servicios.map(servicioRow));
  await upsertRows(T.importaciones, 'id', dataset.importaciones.map(importacionRow));

  // Motivos: llave compuesta (persona, fecha).
  const motivoKey = (k: string) => {
    const [persona_id, fecha] = k.split('|');
    return { persona_id, fecha };
  };
  const nextMotivos = dataset.motivos_sin_registro ?? {};
  const prevMotivos = prev?.motivos_sin_registro ?? {};
  for (const k of Object.keys(prevMotivos)) {
    if (!(k in nextMotivos)) {
      const { persona_id, fecha } = motivoKey(k);
      const { error } = await db
        .from(T.motivos)
        .delete()
        .eq('persona_id', persona_id)
        .eq('fecha', fecha);
      if (error) throw new Error(`${T.motivos}: ${error.message}`);
    }
  }
  const motivoRows = Object.entries(nextMotivos).map(([k, motivo]) => ({
    ...motivoKey(k),
    motivo,
  }));
  if (motivoRows.length > 0) {
    const { error } = await db
      .from(T.motivos)
      .upsert(motivoRows, { onConflict: 'persona_id,fecha' });
    if (error) throw new Error(`${T.motivos}: ${error.message}`);
  }

  lastSynced = dataset;
}
