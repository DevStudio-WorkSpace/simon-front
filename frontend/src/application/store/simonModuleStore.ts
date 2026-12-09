import { create } from 'zustand';
import type {
  ImportacionFilaInput,
  ImportacionMarcacionesResponse,
  SimonConfiguracion,
  SimonModuleDataset,
  SimonNovedad,
  SimonPersona,
  SimonServicioManual,
  VistaProgramacionResponse,
  VistaPuntualidadDiaResponse,
  VistaPuntualidadMesResponse,
  VistaPuntualidadSemanaResponse,
} from '../../domain/models/sprint2';
import {
  addDaysISO,
  computePersonDayAttendance,
  computeVistaProgramacion,
  computeVistaPuntualidadDia,
  computeVistaPuntualidadMes,
  computeVistaPuntualidadSemana,
  limaNowHHMMSS,
  limaTodayKey,
  normalizeHHMMSS,
  parseTimeToSeconds,
  runImportacionMarcaciones,
} from '../../infrastructure/mocks/sprint2/attendanceEngine';
import { buildInitialSprint2Dataset } from '../../infrastructure/mocks/sprint2/fixtures';
import { loadSimonDataset, saveSimonDataset } from '../../infrastructure/supabase/simonApi';
import { isSupabaseConfigured } from '../../infrastructure/supabase/client';

export const SIMON_S2_STORAGE_KEY = 'simon-s2-dataset-v1';
// Cambio aún no confirmado por Supabase. Sobrevive a recargas hasta que se guarda.
const SIMON_S2_PENDING_KEY = 'simon-s2-pending-v1';
const RETRY_MS = 5000;

export type SimonSyncStatus = 'idle' | 'saving' | 'ok' | 'error';

function readPending(): SimonModuleDataset | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SIMON_S2_PENDING_KEY);
    return raw ? (JSON.parse(raw) as SimonModuleDataset) : null;
  } catch {
    return null;
  }
}

function writePending(dataset: SimonModuleDataset | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (dataset) window.localStorage.setItem(SIMON_S2_PENDING_KEY, JSON.stringify(dataset));
    else window.localStorage.removeItem(SIMON_S2_PENDING_KEY);
  } catch {
    // Sin localStorage el pendiente vive solo en memoria
  }
}

function readStoredDataset(): SimonModuleDataset | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SIMON_S2_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SimonModuleDataset>;
    if (!parsed.configuracion || !Array.isArray(parsed.personas)) return null;
    return {
      configuracion: parsed.configuracion,
      personas: parsed.personas,
      marcaciones: Array.isArray(parsed.marcaciones) ? parsed.marcaciones : [],
      novedades: Array.isArray(parsed.novedades) ? parsed.novedades : [],
      servicios: Array.isArray(parsed.servicios) ? parsed.servicios : [],
      importaciones: Array.isArray(parsed.importaciones) ? parsed.importaciones : [],
      motivos_sin_registro:
        parsed.motivos_sin_registro && typeof parsed.motivos_sin_registro === 'object'
          ? parsed.motivos_sin_registro
          : {},
    };
  } catch {
    return null;
  }
}

function persistDataset(dataset: SimonModuleDataset): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIMON_S2_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Sin localStorage sigue operando en memoria
  }
}

function addOneMinuteHHMMSS(hhmm: string): string {
  const totalSec = parseTimeToSeconds(`${hhmm}:00`) + 60;
  const h = Math.floor(totalSec / 3600) % 24;
  const m = Math.floor((totalSec % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

interface SimonModuleState {
  dataset: SimonModuleDataset;
  hydrated: boolean;
  lastUpdatedAt: string;
  syncStatus: SimonSyncStatus;
  syncError: string | null;

  hydrate: () => void;
  /** Relee Supabase y aplica la versión remota si cambió. Lo usa la TV para no depender de recargar. */
  refreshFromRemote: () => void;
  resetDataset: () => void;

  // Vistas calculadas bajo Contrato v1
  getVistaProgramacion: (fecha?: string) => VistaProgramacionResponse;
  getVistaPuntualidadDia: (fecha?: string) => VistaPuntualidadDiaResponse;
  getVistaPuntualidadSemana: (lunes?: string) => VistaPuntualidadSemanaResponse;
  getVistaPuntualidadMes: (anio?: number, mes?: number) => VistaPuntualidadMesResponse;

  // Mutaciones del administrador (/admin)
  upsertPersona: (persona: SimonPersona) => void;
  confirmPersona: (id: string) => void;
  discardPersona: (id: string) => void;
  /** Borra la persona y sus marcaciones y novedades; limpia las referencias en servicios manuales. */
  deletePersona: (id: string) => void;

  /** Registra o elimina marcación manual (HH:MM) para persona + fecha */
  setManualPunch: (personaId: string, fecha: string, horaHHMM: string | null) => void;

  /**
   * Check de 3 estados para carga rápida en /admin:
   * 1er clic -> Verde (a_tiempo)
   * 2do clic -> Amarillo (tardanza)
   * 3er clic -> Blanco (sin_registro / elimina marcación manual)
   */
  cycleQuickAttendanceCheck: (personaId: string, fecha: string) => void;
  setQuickAttendanceStatus: (
    personaId: string,
    fecha: string,
    status: 'a_tiempo' | 'tardanza' | 'justificado' | 'falta',
  ) => string | null;
  setSinRegistroMotivo: (personaId: string, fecha: string, motivo: string) => void;

  addNovedad: (novedad: Omit<SimonNovedad, 'id'>) => void;
  deleteNovedad: (id: string) => void;

  importMarcaciones: (
    archivo: string,
    filas: ImportacionFilaInput[],
  ) => ImportacionMarcacionesResponse;

  upsertServicio: (servicio: SimonServicioManual) => void;
  deleteServicio: (id: string) => void;

  updateConfiguracion: (partial: Partial<SimonConfiguracion>) => void;
}

function removeDayFromPersonNovedades(
  novedades: SimonNovedad[],
  personaId: string,
  fecha: string,
): SimonNovedad[] {
  const next: SimonNovedad[] = [];
  for (const n of novedades) {
    if (n.persona_id !== personaId || fecha < n.desde || fecha > n.hasta) {
      next.push(n);
      continue;
    }
    // Si la novedad cubre solo ese día, se elimina; si cubre un rango, se parte excluyendo ese día.
    if (n.desde === fecha && n.hasta === fecha) continue;
    if (n.desde === fecha) {
      next.push({ ...n, desde: addDaysISO(fecha, 1) });
    } else if (n.hasta === fecha) {
      next.push({ ...n, hasta: addDaysISO(fecha, -1) });
    } else {
      next.push({ ...n, id: `${n.id}-a`, hasta: addDaysISO(fecha, -1) });
      next.push({ ...n, id: `${n.id}-b`, desde: addDaysISO(fecha, 1) });
    }
  }
  return next;
}

const initialDataset = buildInitialSprint2Dataset();

export const useSimonModuleStore = create<SimonModuleState>((set, get) => {
  // Los guardados van en cola: cada uno espera al anterior, para que dos cambios seguidos
  // no lleguen en desorden. Siempre se sube el snapshot más reciente.
  let remoteSaveChain: Promise<void> = Promise.resolve();
  let latestQueued: SimonModuleDataset | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const queueRemoteSave = (dataset: SimonModuleDataset) => {
    if (!isSupabaseConfigured) return;
    latestQueued = dataset;
    writePending(dataset);
    set({ syncStatus: 'saving' });
    remoteSaveChain = remoteSaveChain.then(async () => {
      const target = latestQueued;
      if (!target) return;
      try {
        await saveSimonDataset(target);
        if (latestQueued === target) {
          // Solo se borra el pendiente si nada más se cambió mientras se guardaba.
          latestQueued = null;
          writePending(null);
          set({ syncStatus: 'ok', syncError: null });
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn('[simon] no se pudo guardar en Supabase, se reintenta', err);
        set({ syncStatus: 'error', syncError: message });
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          if (latestQueued) queueRemoteSave(latestQueued);
        }, RETRY_MS);
      }
    });
  };

  const commit = (next: SimonModuleDataset) => {
    persistDataset(next);
    set({ dataset: next, lastUpdatedAt: new Date().toISOString() });
    // Supabase es la fuente compartida entre admin y TV; la copia local solo sirve de respaldo.
    queueRemoteSave(next);
  };

  return {
    dataset: initialDataset,
    hydrated: false,
    lastUpdatedAt: new Date().toISOString(),
    syncStatus: 'idle',
    syncError: null,

    hydrate: () => {
      if (typeof window === 'undefined') return;
      // Un cambio no confirmado manda sobre Supabase: se reintenta su guardado y no se pierde.
      const pending = readPending();
      if (pending) {
        set({ dataset: pending, hydrated: true, lastUpdatedAt: new Date().toISOString() });
        queueRemoteSave(pending);
        return;
      }
      const stored = readStoredDataset();
      if (stored) {
        set({ dataset: stored, hydrated: true, lastUpdatedAt: new Date().toISOString() });
      } else {
        const fresh = buildInitialSprint2Dataset();
        persistDataset(fresh);
        set({ dataset: fresh, hydrated: true, lastUpdatedAt: new Date().toISOString() });
      }

      // Si Supabase ya tiene el módulo cargado, esa versión manda sobre la copia local.
      loadSimonDataset()
        .then((remote) => {
          if (!remote) return;
          if (readPending()) return; // llegó un cambio mientras cargaba
          persistDataset(remote);
          set({ dataset: remote, lastUpdatedAt: new Date().toISOString() });
        })
        .catch((err: unknown) => {
          console.warn('[simon] no se pudo leer Supabase, se usa la copia local', err);
        });
    },

    refreshFromRemote: () => {
      if (typeof window === 'undefined' || readPending()) return;
      loadSimonDataset()
        .then((remote) => {
          if (!remote || readPending()) return;
          if (JSON.stringify(remote) === JSON.stringify(get().dataset)) return;
          persistDataset(remote);
          set({ dataset: remote, lastUpdatedAt: new Date().toISOString() });
        })
        .catch(() => {
          // Sin conexión se sigue mostrando lo último que llegó; se reintenta en el próximo ciclo.
        });
    },

    resetDataset: () => {
      const fresh = buildInitialSprint2Dataset();
      commit(fresh);
    },

    getVistaProgramacion: (fecha?: string) =>
      computeVistaProgramacion(get().dataset, fecha ?? limaTodayKey()),

    getVistaPuntualidadDia: (fecha?: string) =>
      computeVistaPuntualidadDia(get().dataset, fecha ?? limaTodayKey()),

    getVistaPuntualidadSemana: (lunes?: string) =>
      computeVistaPuntualidadSemana(get().dataset, lunes),

    getVistaPuntualidadMes: (anio?: number, mes?: number) =>
      computeVistaPuntualidadMes(get().dataset, anio, mes),

    deletePersona: (id: string) => {
      const { dataset } = get();
      const motivos = Object.fromEntries(
        Object.entries(dataset.motivos_sin_registro ?? {}).filter(
          ([key]) => !key.startsWith(`${id}|`),
        ),
      );
      commit({
        ...dataset,
        personas: dataset.personas.filter((p) => p.id !== id),
        marcaciones: dataset.marcaciones.filter((m) => m.persona_id !== id),
        novedades: dataset.novedades.filter((n) => n.persona_id !== id),
        servicios: dataset.servicios.map((s) => ({
          ...s,
          tecnico_id: s.tecnico_id === id ? null : s.tecnico_id,
          acompanante_id: s.acompanante_id === id ? null : s.acompanante_id,
        })),
        motivos_sin_registro: motivos,
      });
    },

    upsertPersona: (persona: SimonPersona) => {
      const { dataset } = get();
      const exists = dataset.personas.some((p) => p.id === persona.id);
      const personas = exists
        ? dataset.personas.map((p) => (p.id === persona.id ? persona : p))
        : [...dataset.personas, persona];
      commit({ ...dataset, personas });
    },

    confirmPersona: (id: string) => {
      const { dataset } = get();
      const personas = dataset.personas.map((p) =>
        p.id === id ? { ...p, estado: 'activa' as const } : p,
      );
      commit({ ...dataset, personas });
    },

    discardPersona: (id: string) => {
      const { dataset } = get();
      const personas = dataset.personas.map((p) =>
        p.id === id ? { ...p, estado: 'inactiva' as const } : p,
      );
      commit({ ...dataset, personas });
    },

    setManualPunch: (personaId: string, fecha: string, horaHHMM: string | null) => {
      const { dataset } = get();
      const filtered = dataset.marcaciones.filter(
        (m) => !(m.persona_id === personaId && m.fecha === fecha),
      );
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);
      if (!horaHHMM || !horaHHMM.trim()) {
        commit({ ...dataset, marcaciones: filtered, novedades: nextNovedades });
        return;
      }
      const nextPunch = {
        id: `mar-man-${personaId}-${fecha}-${Date.now()}`,
        persona_id: personaId,
        fecha,
        hora: normalizeHHMMSS(horaHHMM.trim()),
        origen: 'manual' as const,
        importacion_id: null,
      };
      commit({ ...dataset, marcaciones: [...filtered, nextPunch], novedades: nextNovedades });
    },

    cycleQuickAttendanceCheck: (personaId: string, fecha: string) => {
      const { dataset } = get();
      const persona = dataset.personas.find((p) => p.id === personaId);
      if (!persona) return;

      const current = computePersonDayAttendance(persona, fecha, dataset);
      const estado = current?.estado ?? 'sin_registro';
      const entrada = persona.hora_entrada || dataset.configuracion.hora_entrada;
      const tolerancia = persona.tolerancia_hasta || dataset.configuracion.tolerancia_hasta;

      // Eliminamos marcaciones y novedades personales previas de ese día para que el admin pueda editar cualquier celda
      const withoutDay = dataset.marcaciones.filter(
        (m) => !(m.persona_id === personaId && m.fecha === fecha),
      );
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);

      if (estado === 'a_tiempo') {
        // 2do clic: Amarillo (tardanza: 1 min después de tolerancia, ej. 08:51 -> +6 min)
        const tardyHora = addOneMinuteHHMMSS(tolerancia);
        commit({
          ...dataset,
          novedades: nextNovedades,
          marcaciones: [
            ...withoutDay,
            {
              id: `mar-chk-${personaId}-${fecha}-${Date.now()}`,
              persona_id: personaId,
              fecha,
              hora: tardyHora,
              origen: 'manual',
              importacion_id: null,
            },
          ],
        });
      } else if (estado === 'tardanza') {
        // 3er clic: Blanco (sin registro)
        commit({ ...dataset, novedades: nextNovedades, marcaciones: withoutDay });
      } else {
        // 1er clic: Verde (a tiempo)
        commit({
          ...dataset,
          novedades: nextNovedades,
          marcaciones: [
            ...withoutDay,
            {
              id: `mar-chk-${personaId}-${fecha}-${Date.now()}`,
              persona_id: personaId,
              fecha,
              hora: normalizeHHMMSS(entrada),
              origen: 'manual',
              importacion_id: null,
            },
          ],
        });
      }
    },

    setQuickAttendanceStatus: (personaId, fecha, status) => {
      const { dataset } = get();
      const persona = dataset.personas.find((p) => p.id === personaId);
      if (!persona) return null;

      const entrada = persona.hora_entrada || dataset.configuracion.hora_entrada;
      const withoutDay = dataset.marcaciones.filter(
        (m) => !(m.persona_id === personaId && m.fecha === fecha),
      );
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);
      const nextMotivos = { ...(dataset.motivos_sin_registro ?? {}) };
      const key = `${personaId}|${fecha}`;

      if (status === 'a_tiempo') {
        delete nextMotivos[key];
        const hora = normalizeHHMMSS(entrada);
        commit({
          ...dataset,
          novedades: nextNovedades,
          motivos_sin_registro: nextMotivos,
          marcaciones: [
            ...withoutDay,
            {
              id: `mar-sel-${personaId}-${fecha}-${Date.now()}`,
              persona_id: personaId,
              fecha,
              hora,
              origen: 'manual',
              importacion_id: null,
            },
          ],
        });
        return hora.slice(0, 5);
      }

      if (status === 'tardanza') {
        delete nextMotivos[key];
        const nowTime = limaNowHHMMSS();
        commit({
          ...dataset,
          novedades: nextNovedades,
          motivos_sin_registro: nextMotivos,
          marcaciones: [
            ...withoutDay,
            {
              id: `mar-sel-${personaId}-${fecha}-${Date.now()}`,
              persona_id: personaId,
              fecha,
              hora: nowTime,
              origen: 'manual',
              importacion_id: null,
            },
          ],
        });
        return nowTime.slice(0, 5);
      }

      if (status === 'falta') {
        delete nextMotivos[key];
        commit({
          ...dataset,
          marcaciones: withoutDay,
          motivos_sin_registro: nextMotivos,
          novedades: [
            {
              id: `nov-falta-${personaId}-${fecha}-${Date.now()}`,
              persona_id: personaId,
              tipo: 'falta',
              desde: fecha,
              hasta: fecha,
              hora_llegada: null,
              hora_limite: null,
            },
            ...nextNovedades,
          ],
        });
        return null;
      }

      // 'justificado': limpia marcaciones y faltas, deja estado en blanco listo para motivo
      commit({
        ...dataset,
        marcaciones: withoutDay,
        novedades: nextNovedades,
        motivos_sin_registro: nextMotivos,
      });
      return null;
    },

    setSinRegistroMotivo: (personaId: string, fecha: string, motivo: string) => {
      const { dataset } = get();
      const key = `${personaId}|${fecha}`;
      const nextMotivos = { ...(dataset.motivos_sin_registro ?? {}) };
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);
      const cleaned = motivo.trim();
      if (cleaned) {
        nextMotivos[key] = cleaned;
      } else {
        delete nextMotivos[key];
      }
      commit({ ...dataset, novedades: nextNovedades, motivos_sin_registro: nextMotivos });
    },

    addNovedad: (novedad: Omit<SimonNovedad, 'id'>) => {
      const { dataset } = get();
      const next: SimonNovedad = {
        ...novedad,
        id: `nov-${Date.now()}`,
      };
      commit({ ...dataset, novedades: [next, ...dataset.novedades] });
    },

    deleteNovedad: (id: string) => {
      const { dataset } = get();
      commit({ ...dataset, novedades: dataset.novedades.filter((n) => n.id !== id) });
    },

    importMarcaciones: (archivo: string, filas: ImportacionFilaInput[]) => {
      const { dataset } = get();
      const { nextDataset, result } = runImportacionMarcaciones(archivo, filas, dataset);
      commit(nextDataset);
      return result;
    },

    upsertServicio: (servicio: SimonServicioManual) => {
      const { dataset } = get();
      const exists = dataset.servicios.some((s) => s.id === servicio.id);
      const servicios = exists
        ? dataset.servicios.map((s) => (s.id === servicio.id ? servicio : s))
        : [...dataset.servicios, servicio];
      commit({ ...dataset, servicios });
    },

    deleteServicio: (id: string) => {
      const { dataset } = get();
      commit({ ...dataset, servicios: dataset.servicios.filter((s) => s.id !== id) });
    },

    updateConfiguracion: (partial: Partial<SimonConfiguracion>) => {
      const { dataset } = get();
      commit({
        ...dataset,
        configuracion: { ...dataset.configuracion, ...partial },
      });
    },
  };
});

// Sincronización automática entre pestañas (/admin -> /pantalla/TV-SALA-01) sin recargar
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SIMON_S2_STORAGE_KEY) {
      useSimonModuleStore.getState().hydrate();
    }
  });
}
