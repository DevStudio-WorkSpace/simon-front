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

  return {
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
}

/** Borra en la tabla las filas que ya no están en el dataset y sube las vigentes. */
async function syncTable(table: string, key: string, rows: Row[]): Promise<void> {
  const db = getSupabase();
  if (rows.length > 0) {
    const { error } = await db.from(table).upsert(rows, { onConflict: key });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  const keep = rows.map((r) => String(r[key]));
  const del = keep.length
    ? db.from(table).delete().not(key, 'in', `(${keep.map((k) => `"${k}"`).join(',')})`)
    : db.from(table).delete().not(key, 'is', null);
  const { error } = await del;
  if (error) throw new Error(`${table}: ${error.message}`);
}

/**
 * Guarda el dataset completo. Orden por llaves foráneas: personas antes que
 * marcaciones, novedades y servicios; los hijos se borran antes que los padres.
 */
export async function saveSimonDataset(dataset: SimonModuleDataset): Promise<void> {
  if (!isSupabaseConfigured) return;
  const db = getSupabase();

  const cfg = await db
    .from(T.configuracion)
    .upsert({ id: 1, data: dataset.configuracion, updated_at: new Date().toISOString() });
  if (cfg.error) throw new Error(cfg.error.message);

  await syncTable(
    T.personas,
    'id',
    dataset.personas.map((p) => ({ ...p })),
  );
  await syncTable(
    T.marcaciones,
    'id',
    dataset.marcaciones.map((m) => ({ ...m })),
  );
  await syncTable(
    T.novedades,
    'id',
    dataset.novedades.map((n) => ({ ...n })),
  );
  await syncTable(
    T.servicios,
    'id',
    dataset.servicios.map((s) => ({ ...s, fecha: s.fecha || SIN_FECHA })),
  );
  await syncTable(
    T.importaciones,
    'id',
    dataset.importaciones.map((i) => ({ ...i })),
  );

  // Motivos: llave compuesta (persona, fecha); se reemplazan completos.
  const motivoRows = Object.entries(dataset.motivos_sin_registro ?? {}).map(([key, motivo]) => {
    const [persona_id, fecha] = key.split('|');
    return { persona_id, fecha, motivo };
  });
  const { error: delMotivos } = await db.from(T.motivos).delete().not('persona_id', 'is', null);
  if (delMotivos) throw new Error(`${T.motivos}: ${delMotivos.message}`);
  if (motivoRows.length > 0) {
    const { error } = await db.from(T.motivos).insert(motivoRows);
    if (error) throw new Error(`${T.motivos}: ${error.message}`);
  }
}
