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
import {
  buildInitialSprint2Dataset,
  DEFAULT_SIMON_CONFIG,
} from '../../infrastructure/mocks/sprint2/fixtures';
import {
  deleteDayNovedadesRow,
  deleteNovedadRow,
  deletePersonaRow,
  deleteServicioManualRow,
  insertNovedadRow,
  loadSimonDataset,
  replaceManualPunchRow,
  saveConfiguracionRow,
  saveSimonDataset,
  upsertNotaDiaRow,
  upsertPersonaRow,
  upsertServicioManualRow,
} from '../../infrastructure/supabase/simonApi';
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

const emptyDataset: SimonModuleDataset = {
  configuracion: { ...DEFAULT_SIMON_CONFIG },
  personas: [],
  marcaciones: [],
  novedades: [],
  servicios: [],
  importaciones: [],
  motivos_sin_registro: {},
};

const initialDataset = isSupabaseConfigured ? emptyDataset : buildInitialSprint2Dataset();

export const useSimonModuleStore = create<SimonModuleState>((set, get) => {
  // Los guardados van en cola: cada uno espera al anterior, para que dos cambios seguidos
  // no lleguen en desorden.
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

  /** Ejecuta una mutación fila por fila en RP-TECH y opcionalmente recarga IDs reales. */
  const runRowMutation = (action: () => Promise<void>, refreshAfter = false) => {
    if (!isSupabaseConfigured) return;
    set({ syncStatus: 'saving', syncError: null });
    remoteSaveChain = remoteSaveChain.then(async () => {
      try {
        await action();
        set({ syncStatus: 'ok', syncError: null });
        if (refreshAfter) {
          const remote = await loadSimonDataset();
          if (remote) {
            set({ dataset: remote, lastUpdatedAt: new Date().toISOString() });
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('[rptech] error guardando fila:', message);
        set({ syncStatus: 'error', syncError: message });
      }
    });
  };

  const commitLocal = (next: SimonModuleDataset) => {
    if (!isSupabaseConfigured) persistDataset(next);
    set({ dataset: next, lastUpdatedAt: new Date().toISOString() });
  };

  const commit = (next: SimonModuleDataset) => {
    commitLocal(next);
    if (!isSupabaseConfigured) return;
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
      if (isSupabaseConfigured) {
        set({ hydrated: true });
        loadSimonDataset()
          .then((remote) => {
            if (!remote) return;
            set({ dataset: remote, lastUpdatedAt: new Date().toISOString(), syncError: null });
          })
          .catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn('[rptech] no se pudo leer tablas del módulo:', msg);
            set({ syncError: msg });
          });
        return;
      }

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
    },

    refreshFromRemote: () => {
      if (typeof window === 'undefined' || !isSupabaseConfigured) return;
      loadSimonDataset()
        .then((remote) => {
          if (!remote) return;
          if (JSON.stringify(remote) === JSON.stringify(get().dataset)) return;
          set({ dataset: remote, lastUpdatedAt: new Date().toISOString(), syncError: null });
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
      commitLocal({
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
      runRowMutation(() => deletePersonaRow(id));
    },

    upsertPersona: (persona: SimonPersona) => {
      const { dataset } = get();
      const exists = dataset.personas.some((p) => p.id === persona.id);
      const personas = exists
        ? dataset.personas.map((p) => (p.id === persona.id ? persona : p))
        : [...dataset.personas, persona];
      commitLocal({ ...dataset, personas });
      runRowMutation(async () => {
        await upsertPersonaRow(persona, dataset.configuracion.hora_entrada);
      }, !exists);
    },

    confirmPersona: (id: string) => {
      const { dataset } = get();
      const target = dataset.personas.find((p) => p.id === id);
      const updated = target ? { ...target, estado: 'activa' as const } : null;
      const personas = dataset.personas.map((p) =>
        p.id === id ? { ...p, estado: 'activa' as const } : p,
      );
      commitLocal({ ...dataset, personas });
      if (updated) {
        runRowMutation(async () => {
          await upsertPersonaRow(updated, dataset.configuracion.hora_entrada);
        });
      }
    },

    discardPersona: (id: string) => {
      const { dataset } = get();
      const target = dataset.personas.find((p) => p.id === id);
      const updated = target ? { ...target, estado: 'inactiva' as const } : null;
      const personas = dataset.personas.map((p) =>
        p.id === id ? { ...p, estado: 'inactiva' as const } : p,
      );
      commitLocal({ ...dataset, personas });
      if (updated) {
        runRowMutation(async () => {
          await upsertPersonaRow(updated, dataset.configuracion.hora_entrada);
        });
      }
    },

    setManualPunch: (personaId: string, fecha: string, horaHHMM: string | null) => {
      const { dataset } = get();
      // Nunca borra marcaciones de huellero/sinot localmente ni en RP-TECH.
      const filtered = dataset.marcaciones.filter(
        (m) => !(m.persona_id === personaId && m.fecha === fecha && m.origen === 'manual'),
      );
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);
      if (!horaHHMM || !horaHHMM.trim()) {
        commitLocal({ ...dataset, marcaciones: filtered, novedades: nextNovedades });
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, null);
          await deleteDayNovedadesRow(personaId, fecha);
        });
        return;
      }
      const normHora = normalizeHHMMSS(horaHHMM.trim());
      const nextPunch = {
        id: `mar-man-${personaId}-${fecha}-${Date.now()}`,
        persona_id: personaId,
        fecha,
        hora: normHora,
        origen: 'manual' as const,
        importacion_id: null,
      };
      commitLocal({ ...dataset, marcaciones: [...filtered, nextPunch], novedades: nextNovedades });
      runRowMutation(async () => {
        await replaceManualPunchRow(personaId, fecha, normHora);
        await deleteDayNovedadesRow(personaId, fecha);
      }, true);
    },

    cycleQuickAttendanceCheck: (personaId: string, fecha: string) => {
      const { dataset } = get();
      const persona = dataset.personas.find((p) => p.id === personaId);
      if (!persona) return;

      const current = computePersonDayAttendance(persona, fecha, dataset);
      const estado = current?.estado ?? 'sin_registro';
      const entrada = persona.hora_entrada || dataset.configuracion.hora_entrada;
      const tolerancia = persona.tolerancia_hasta || dataset.configuracion.tolerancia_hasta;

      const withoutManualDay = dataset.marcaciones.filter(
        (m) => !(m.persona_id === personaId && m.fecha === fecha && m.origen === 'manual'),
      );
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);

      if (estado === 'a_tiempo') {
        const tardyHora = addOneMinuteHHMMSS(tolerancia);
        commitLocal({
          ...dataset,
          novedades: nextNovedades,
          marcaciones: [
            ...withoutManualDay,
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
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, tardyHora);
          await deleteDayNovedadesRow(personaId, fecha);
        });
      } else if (estado === 'tardanza') {
        commitLocal({ ...dataset, novedades: nextNovedades, marcaciones: withoutManualDay });
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, null);
          await deleteDayNovedadesRow(personaId, fecha);
        });
      } else {
        const normEntrada = normalizeHHMMSS(entrada);
        commitLocal({
          ...dataset,
          novedades: nextNovedades,
          marcaciones: [
            ...withoutManualDay,
            {
              id: `mar-chk-${personaId}-${fecha}-${Date.now()}`,
              persona_id: personaId,
              fecha,
              hora: normEntrada,
              origen: 'manual',
              importacion_id: null,
            },
          ],
        });
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, normEntrada);
          await deleteDayNovedadesRow(personaId, fecha);
        });
      }
    },

    setQuickAttendanceStatus: (personaId, fecha, status) => {
      const { dataset } = get();
      const persona = dataset.personas.find((p) => p.id === personaId);
      if (!persona) return null;

      const entrada = persona.hora_entrada || dataset.configuracion.hora_entrada;
      const withoutManualDay = dataset.marcaciones.filter(
        (m) => !(m.persona_id === personaId && m.fecha === fecha && m.origen === 'manual'),
      );
      const nextNovedades = removeDayFromPersonNovedades(dataset.novedades, personaId, fecha);
      const nextMotivos = { ...(dataset.motivos_sin_registro ?? {}) };
      const key = `${personaId}|${fecha}`;

      if (status === 'a_tiempo') {
        delete nextMotivos[key];
        const hora = normalizeHHMMSS(entrada);
        commitLocal({
          ...dataset,
          novedades: nextNovedades,
          motivos_sin_registro: nextMotivos,
          marcaciones: [
            ...withoutManualDay,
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
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, hora);
          await deleteDayNovedadesRow(personaId, fecha);
          await upsertNotaDiaRow(personaId, fecha, '');
        });
        return hora.slice(0, 5);
      }

      if (status === 'tardanza') {
        delete nextMotivos[key];
        const nowTime = limaNowHHMMSS();
        commitLocal({
          ...dataset,
          novedades: nextNovedades,
          motivos_sin_registro: nextMotivos,
          marcaciones: [
            ...withoutManualDay,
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
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, nowTime);
          await deleteDayNovedadesRow(personaId, fecha);
          await upsertNotaDiaRow(personaId, fecha, '');
        });
        return nowTime.slice(0, 5);
      }

      if (status === 'falta') {
        delete nextMotivos[key];
        const nuevaFalta: Omit<SimonNovedad, 'id'> = {
          persona_id: personaId,
          tipo: 'falta',
          desde: fecha,
          hasta: fecha,
          hora_llegada: null,
          hora_limite: null,
        };
        commitLocal({
          ...dataset,
          marcaciones: withoutManualDay,
          motivos_sin_registro: nextMotivos,
          novedades: [
            { ...nuevaFalta, id: `nov-falta-${personaId}-${fecha}-${Date.now()}` },
            ...nextNovedades,
          ],
        });
        runRowMutation(async () => {
          await replaceManualPunchRow(personaId, fecha, null);
          await deleteDayNovedadesRow(personaId, fecha);
          await upsertNotaDiaRow(personaId, fecha, '');
          await insertNovedadRow(nuevaFalta);
        }, true);
        return null;
      }

      // 'justificado': limpia marcaciones manuales y faltas, deja estado en blanco listo para motivo
      commitLocal({
        ...dataset,
        marcaciones: withoutManualDay,
        novedades: nextNovedades,
        motivos_sin_registro: nextMotivos,
      });
      runRowMutation(async () => {
        await replaceManualPunchRow(personaId, fecha, null);
        await deleteDayNovedadesRow(personaId, fecha);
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
      commitLocal({ ...dataset, novedades: nextNovedades, motivos_sin_registro: nextMotivos });
      runRowMutation(async () => {
        await deleteDayNovedadesRow(personaId, fecha);
        await upsertNotaDiaRow(personaId, fecha, cleaned);
      });
    },

    addNovedad: (novedad: Omit<SimonNovedad, 'id'>) => {
      const { dataset } = get();
      const next: SimonNovedad = {
        ...novedad,
        id: `nov-${Date.now()}`,
      };
      commitLocal({ ...dataset, novedades: [next, ...dataset.novedades] });
      runRowMutation(async () => {
        await insertNovedadRow(novedad);
      }, true);
    },

    deleteNovedad: (id: string) => {
      const { dataset } = get();
      commitLocal({ ...dataset, novedades: dataset.novedades.filter((n) => n.id !== id) });
      runRowMutation(() => deleteNovedadRow(id));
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
      commitLocal({ ...dataset, servicios });
      runRowMutation(async () => {
        await upsertServicioManualRow(servicio);
      }, !exists);
    },

    deleteServicio: (id: string) => {
      const { dataset } = get();
      commitLocal({ ...dataset, servicios: dataset.servicios.filter((s) => s.id !== id) });
      runRowMutation(() => deleteServicioManualRow(id));
    },

    updateConfiguracion: (partial: Partial<SimonConfiguracion>) => {
      const { dataset } = get();
      const nextCfg = { ...dataset.configuracion, ...partial };
      commitLocal({
        ...dataset,
        configuracion: nextCfg,
      });
      runRowMutation(() => saveConfiguracionRow(nextCfg));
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
