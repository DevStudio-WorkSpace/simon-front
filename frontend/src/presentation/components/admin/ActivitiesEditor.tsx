'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AdminFormModal } from './AdminFormModal';
import type {
  ActivityLogAction,
  ActivityLogEntry,
  ActivityState,
  InternalActivitiesData,
  InternalActivityItem,
} from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { useAuthStore } from '../../../application/store/authStore';
import { mockActivities } from '../../../infrastructure/mocks/activities.mock';
import { readStoredActivities, recalculateActivities } from '../../../lib/activitiesStorage';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import {
  addActivityLogRemote,
  deleteActivityRemote,
  listActivitiesRemote,
  upsertActivityRemote,
} from '../../../infrastructure/supabase/rptechScreenApi';

interface ActivitiesEditorProps {
  onNotify: (message: string) => void;
}

const ADMIN_PAGE_SIZE = 12;

const STATE_META: Record<ActivityState, { label: string; badge: string }> = {
  iniciado: { label: 'Iniciado', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  asignada: { label: 'Asignada', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
  en_curso: { label: 'En curso', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  pausada_por_servicio: {
    label: 'Pausado por servicio',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  bloqueada: { label: 'Bloqueada', badge: 'bg-red-50 text-red-700 border-red-200' },
  lista_para_revision: {
    label: 'Lista para revisión',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  cancelado: { label: 'Cancelado', badge: 'bg-red-50 text-red-700 border-red-200' },
  validada: { label: 'Validada', badge: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const ACTION_LABELS: Record<ActivityLogAction, string> = {
  inicio: 'Inicio',
  avance: 'Avance',
  pausa: 'Pausa',
  retoma: 'Retoma',
  bloqueo: 'Bloqueo',
  entrega: 'Entrega',
  validacion: 'Validación',
};

const SELECT_STATES: ActivityState[] = [
  'iniciado',
  'en_curso',
  'pausada_por_servicio',
  'lista_para_revision',
  'cancelado',
];

function stateToLogAction(state: ActivityState): ActivityLogAction {
  switch (state) {
    case 'pausada_por_servicio':
      return 'pausa';
    case 'bloqueada':
      return 'bloqueo';
    case 'lista_para_revision':
      return 'entrega';
    case 'validada':
      return 'validacion';
    case 'en_curso':
      return 'avance';
    default:
      return 'inicio';
  }
}

function formatLogTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function ActivitiesEditor({ onNotify }: ActivitiesEditorProps) {
  const storeActivities = useScreenPlayerStore((state) => state.data?.activities);
  const updateActivities = useScreenPlayerStore((state) => state.updateActivities);
  const user = useAuthStore((state) => state.user);

  const [activitiesData, setActivitiesData] = useState<InternalActivitiesData>(() =>
    recalculateActivities(readStoredActivities() ?? storeActivities ?? mockActivities),
  );

  const [page, setPage] = useState(0);
  const [showLog, setShowLog] = useState(false);
  const [draft, setDraft] = useState<{
    id?: string;
    technicianName: string;
    activityTitle: string;
    state: ActivityState;
    nextStep: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const authorName = user?.name || 'Coordinación';

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    listActivitiesRemote()
      .then((remote) => {
        if (!cancelled && remote) {
          setActivitiesData(remote);
          updateActivities(remote);
        }
      })
      .catch(() => {
        // Mantiene estado local si la lectura remota falla.
      });
    return () => {
      cancelled = true;
    };
  }, [updateActivities]);

  const commit = (
    nextActivities: InternalActivityItem[],
    logEntry: ActivityLogEntry | null,
    notice: string,
  ) => {
    const next = recalculateActivities({
      ...activitiesData,
      activities: nextActivities,
      activityLog: logEntry
        ? [logEntry, ...activitiesData.activityLog]
        : activitiesData.activityLog,
    });
    setActivitiesData(next);
    updateActivities(next);
    onNotify(notice);
  };

  const startNew = () => {
    setError(null);
    setConfirmDeleteId(null);
    setDraft({
      technicianName: '',
      activityTitle: '',
      state: 'iniciado',
      nextStep: '',
    });
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const tech = draft.technicianName.trim();
    const title = draft.activityTitle.trim();
    const nextStep = draft.nextStep.trim() || 'Iniciar actividad.';
    if (!tech || !title) {
      setError('Completá técnico y actividad interna antes de guardar.');
      return;
    }

    if (draft.id) {
      const updatedItem: InternalActivityItem = {
        id: draft.id,
        technicianName: tech,
        activityTitle: title,
        state: draft.state,
        nextStep,
      };
      const nextList = activitiesData.activities.map((item) =>
        item.id === draft.id ? updatedItem : item,
      );
      const log: ActivityLogEntry = {
        id: `log-${Date.now()}`,
        activityId: draft.id,
        authorName,
        action: stateToLogAction(updatedItem.state),
        whatDidYouDo: `Actualizó "${title}" a ${STATE_META[updatedItem.state].label}.`,
        pending: updatedItem.nextStep,
        nextStep: updatedItem.nextStep,
        createdAt: new Date().toISOString(),
      };
      commit(nextList, log, 'Actividad actualizada en la TV y bitácora');
      if (isSupabaseConfigured) {
        upsertActivityRemote(updatedItem)
          .then((realId) => addActivityLogRemote(realId, log))
          .catch((err: unknown) => console.error('No se pudo actualizar actividad en RP-TECH', err));
      }
    } else {
      const id = `act-${Date.now()}`;
      const created: InternalActivityItem = {
        id,
        technicianName: tech,
        activityTitle: title,
        state: draft.state,
        nextStep,
      };
      const log: ActivityLogEntry = {
        id: `log-${Date.now()}`,
        activityId: id,
        authorName: tech,
        action: stateToLogAction(draft.state),
        whatDidYouDo: `Agregó "${title}" (${STATE_META[draft.state].label}).`,
        pending: nextStep,
        nextStep,
        createdAt: new Date().toISOString(),
      };
      commit(
        [created, ...activitiesData.activities],
        log,
        'Actividad agregada y registrada en bitácora',
      );
      if (isSupabaseConfigured) {
        upsertActivityRemote(created)
          .then(async (realId) => {
            await addActivityLogRemote(realId, log);
            const refreshed = await listActivitiesRemote();
            if (refreshed) {
              setActivitiesData(refreshed);
              updateActivities(refreshed);
            }
          })
          .catch((err: unknown) => console.error('No se pudo crear actividad en RP-TECH', err));
      }
      setPage(0);
    }

    setDraft(null);
    setError(null);
  };

  const handleValidate = (item: InternalActivityItem) => {
    const nextList = activitiesData.activities.map((entry) =>
      entry.id === item.id ? { ...entry, state: 'validada' as ActivityState } : entry,
    );
    const log: ActivityLogEntry = {
      id: `log-${Date.now()}`,
      activityId: item.id,
      authorName,
      action: 'validacion',
      whatDidYouDo: `Validó "${item.activityTitle}" (${item.technicianName}).`,
      pending: 'Sin pendientes.',
      nextStep: 'Actividad cerrada.',
      createdAt: new Date().toISOString(),
    };
    commit(nextList, log, `"${item.activityTitle}" marcada como validada`);
    if (isSupabaseConfigured) {
      upsertActivityRemote({ ...item, state: 'validada' })
        .then((realId) => addActivityLogRemote(realId, log))
        .catch((err: unknown) => console.error('No se pudo validar actividad en RP-TECH', err));
    }
  };

  const handleDelete = (id: string) => {
    const nextList = activitiesData.activities.filter((entry) => entry.id !== id);
    commit(nextList, null, 'Actividad eliminada');
    if (isSupabaseConfigured) {
      deleteActivityRemote(id).catch((err: unknown) =>
        console.error('No se pudo eliminar actividad en RP-TECH', err),
      );
    }
    setConfirmDeleteId(null);
  };

  const titleById = new Map(activitiesData.activities.map((item) => [item.id, item.activityTitle]));
  const totalPages = Math.max(1, Math.ceil(activitiesData.activities.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageStart = safePage * ADMIN_PAGE_SIZE;
  const pageItems = activitiesData.activities.slice(pageStart, pageStart + ADMIN_PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Franja superior KPIs (sin borde) */}
      <div className="py-1 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <ClipboardList className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Resumen de actividades internas</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-slate-200/80">
          <div className="sm:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-blue-600">
              <PlayCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                En curso
              </span>
              <p className="text-base sm:text-lg font-semibold text-blue-700 leading-tight tabular-nums">
                {activitiesData.inProgressCount}
              </p>
              <span className="text-xs text-slate-500 block">Actividades activas</span>
            </div>
          </div>

          <div className="sm:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-amber-600">
              <PauseCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Pausadas por servicio
              </span>
              <p className="text-base sm:text-lg font-semibold text-amber-600 leading-tight tabular-nums">
                {activitiesData.pausedByServiceCount}
              </p>
              <span className="text-xs text-slate-500 block">En espera de retomar</span>
            </div>
          </div>

          <div className="sm:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Listas para revisión
              </span>
              <p className="text-base sm:text-lg font-semibold text-emerald-700 leading-tight tabular-nums">
                {activitiesData.readyForReviewCount}
              </p>
              <span className="text-xs text-slate-500 block">Pendientes de validar</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card 1: Tabla de actividades internas */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Actividades internas</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Las actividades vigentes se muestran en la TV paginadas de a 12. Cada cambio se
              registra en la bitácora.
            </p>
          </div>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6007E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#C9006E] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nueva actividad</span>
          </button>
        </div>

        {/* Create / Edit Modal */}
        <AdminFormModal
          open={Boolean(draft)}
          maxWidthClass="max-w-2xl"
          onClose={() => {
            setDraft(null);
            setError(null);
          }}
        >
          {draft && (
            <form onSubmit={handleSaveDraft} className="bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-[#E6007E]/[0.07] via-fuchsia-50/40 to-white px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#E6007E] text-white shadow-sm">
                    <ClipboardList className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {draft.id ? 'Editar actividad interna' : 'Nueva actividad interna'}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500">
                      Por defecto inicia en estado Iniciado
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setError(null);
                  }}
                  aria-label="Cerrar formulario"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-5">
                {error && (
                  <p role="alert" className="text-xs font-semibold text-red-600">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <User className="h-3 w-3 text-[#E6007E]" />
                      <span>Técnico *</span>
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Billy"
                      value={draft.technicianName}
                      onChange={(e) => setDraft({ ...draft, technicianName: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Estado
                    </span>
                    <select
                      value={draft.state}
                      onChange={(e) =>
                        setDraft({ ...draft, state: e.target.value as ActivityState })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-[#E6007E] focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                    >
                      {SELECT_STATES.map((state) => (
                        <option key={state} value={state}>
                          {STATE_META[state].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <ClipboardList className="h-3 w-3 text-[#E6007E]" />
                    <span>Actividad interna *</span>
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Completar maletín 2"
                    value={draft.activityTitle}
                    onChange={(e) => setDraft({ ...draft, activityTitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <ArrowRight className="h-3 w-3 text-[#E6007E]" />
                    <span>Siguiente paso</span>
                  </span>
                  <input
                    type="text"
                    placeholder="Ej. Verificar stock de puntas"
                    value={draft.nextStep}
                    onChange={(e) => setDraft({ ...draft, nextStep: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setError(null);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6007E] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#C9006E] active:scale-95"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{draft.id ? 'Guardar cambios' : 'Agregar actividad'}</span>
                </button>
              </div>
            </form>
          )}
        </AdminFormModal>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/90 border-b border-slate-200">
              <tr className="text-left text-[11px] uppercase tracking-wide font-medium text-slate-500">
                <th className="px-3.5 py-2.5 w-32">Técnico</th>
                <th className="px-3.5 py-2.5">Actividad</th>
                <th className="px-3.5 py-2.5 w-44">Estado</th>
                <th className="px-3.5 py-2.5">Siguiente paso</th>
                <th className="px-3.5 py-2.5 text-right w-36">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {pageItems.map((item) => {
                const isConfirmingDelete = confirmDeleteId === item.id;
                const meta = STATE_META[item.state] ?? STATE_META.iniciado;

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/70 transition-colors align-middle ${
                      item.state === 'validada' ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{item.technicianName}</span>
                    </td>

                    <td className="px-3.5 py-2.5">
                      <span className="text-slate-800">{item.activityTitle}</span>
                    </td>

                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5">
                      <span className="text-xs sm:text-sm text-slate-600">{item.nextStep}</span>
                    </td>

                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="px-2 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
                          >
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          {item.state === 'lista_para_revision' && (
                            <button
                              type="button"
                              onClick={() => handleValidate(item)}
                              title="Validar y cerrar"
                              aria-label={`Validar ${item.activityTitle}`}
                              className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setError(null);
                              setDraft({ ...item });
                            }}
                            title="Editar"
                            aria-label={`Editar ${item.activityTitle}`}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDraft(null);
                              setConfirmDeleteId(item.id);
                            }}
                            title="Eliminar"
                            aria-label={`Eliminar ${item.activityTitle}`}
                            className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {activitiesData.activities.length === 0 && (
            <p className="text-sm text-slate-500 py-6 text-center">
              Sin actividades internas registradas.
            </p>
          )}
        </div>

        {/* Pagination bar (12 per page) */}
        {activitiesData.activities.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
            <span className="tabular-nums">
              Mostrando {pageStart + 1}–{pageStart + pageItems.length} de{' '}
              {activitiesData.activities.length} actividades
            </span>
            {totalPages > 1 && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage <= 0}
                  aria-label="Página anterior"
                  className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-bold tabular-nums text-slate-900">
                  Página {safePage + 1}/{totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePage >= totalPages - 1}
                  aria-label="Página siguiente"
                  className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Card 2: Bitácora de trazabilidad (oculta/visible con botón) */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#E6007E]" />
              <span>Bitácora de trazabilidad</span>
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-mono font-semibold text-slate-600">
              {activitiesData.activityLog.length} registros
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowLog((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
          >
            {showLog ? (
              <>
                <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                <span>Ocultar bitácora</span>
                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-[#E6007E]" />
                <span>Mostrar bitácora</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </>
            )}
          </button>
        </div>

        {showLog && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/90 border-b border-slate-200">
                <tr className="text-left text-[11px] uppercase tracking-wide font-medium text-slate-500">
                  <th className="px-3.5 py-2.5 w-20">Hora</th>
                  <th className="px-3.5 py-2.5 w-32">Autor</th>
                  <th className="px-3.5 py-2.5 w-28">Acción</th>
                  <th className="px-3.5 py-2.5">Detalle</th>
                  <th className="px-3.5 py-2.5">Siguiente paso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {activitiesData.activityLog.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors align-middle">
                    <td className="px-3.5 py-2.5 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {formatLogTime(log.createdAt)}
                    </td>
                    <td className="px-3.5 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                      {log.authorName}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700">
                      {log.whatDidYouDo}
                      {titleById.get(log.activityId) && (
                        <span className="block text-[11px] text-slate-400">
                          {titleById.get(log.activityId)}
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-500">{log.nextStep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
