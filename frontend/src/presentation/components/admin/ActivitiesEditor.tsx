'use client';

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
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

interface ActivitiesEditorProps {
  onNotify: (message: string) => void;
}

const STATE_META: Record<ActivityState, { label: string; badge: string }> = {
  asignada: { label: 'Asignada', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
  en_curso: { label: 'En curso', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  pausada_por_servicio: {
    label: 'Pausada por servicio',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  bloqueada: { label: 'Bloqueada', badge: 'bg-red-50 text-red-700 border-red-200' },
  lista_para_revision: {
    label: 'Lista para revisión',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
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

const ALL_STATES: ActivityState[] = [
  'asignada',
  'en_curso',
  'pausada_por_servicio',
  'bloqueada',
  'lista_para_revision',
  'validada',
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

  const [newTech, setNewTech] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newNextStep, setNewNextStep] = useState('');
  const [editing, setEditing] = useState<InternalActivityItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const authorName = user?.name || 'Coordinación';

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

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const tech = newTech.trim();
    const title = newTitle.trim();
    const nextStep = newNextStep.trim() || 'Iniciar actividad.';
    if (!tech || !title) {
      setError('Completá técnico y actividad antes de agregar.');
      return;
    }

    const id = `act-${Date.now()}`;
    const created: InternalActivityItem = {
      id,
      technicianName: tech,
      activityTitle: title,
      state: 'en_curso',
      nextStep,
    };
    const log: ActivityLogEntry = {
      id: `log-${Date.now()}`,
      activityId: id,
      authorName: tech,
      action: 'inicio',
      whatDidYouDo: `Inicia "${title}".`,
      pending: nextStep,
      nextStep,
      createdAt: new Date().toISOString(),
    };

    commit(
      [created, ...activitiesData.activities],
      log,
      'Actividad agregada y registrada en bitácora',
    );
    setNewTech('');
    setNewTitle('');
    setNewNextStep('');
    setError(null);
  };

  const handleConfirmEdit = () => {
    if (!editing) return;
    const tech = editing.technicianName.trim();
    const title = editing.activityTitle.trim();
    const nextStep = editing.nextStep.trim();
    if (!tech || !title) {
      setError('Técnico y actividad son obligatorios.');
      return;
    }

    const updatedItem: InternalActivityItem = {
      ...editing,
      technicianName: tech,
      activityTitle: title,
      nextStep: nextStep || '—',
    };
    const nextList = activitiesData.activities.map((item) =>
      item.id === editing.id ? updatedItem : item,
    );
    const log: ActivityLogEntry = {
      id: `log-${Date.now()}`,
      activityId: editing.id,
      authorName,
      action: stateToLogAction(updatedItem.state),
      whatDidYouDo: `Actualizó "${title}" a ${STATE_META[updatedItem.state].label}.`,
      pending: updatedItem.nextStep,
      nextStep: updatedItem.nextStep,
      createdAt: new Date().toISOString(),
    };

    commit(nextList, log, 'Actividad actualizada en la TV y bitácora');
    setEditing(null);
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
  };

  const handleDelete = (id: string) => {
    const nextList = activitiesData.activities.filter((entry) => entry.id !== id);
    commit(nextList, null, 'Actividad eliminada');
    setConfirmDeleteId(null);
  };

  const titleById = new Map(activitiesData.activities.map((item) => [item.id, item.activityTitle]));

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

      {/* Card 1: Tabla editable de actividades internas */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Actividades internas</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Las actividades no validadas se muestran en la TV. Cada cambio genera un registro en la
            bitácora inferior.
          </p>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        <form
          onSubmit={handleAdd}
          className="px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2.5"
        >
          <label className="w-36">
            <span className="text-[11px] uppercase font-medium text-slate-500">Técnico</span>
            <input
              type="text"
              placeholder="Ej. Billy"
              value={newTech}
              onChange={(e) => setNewTech(e.target.value)}
              className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
            />
          </label>

          <label className="flex-1 min-w-[180px]">
            <span className="flex items-center justify-between text-[11px] uppercase font-medium text-slate-500">
              <span>Actividad</span>
              <span className="tabular-nums text-slate-400">{newTitle.length}/90</span>
            </span>
            <input
              type="text"
              maxLength={90}
              placeholder="Ej. Completar maletín 2"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            />
          </label>

          <label className="flex-1 min-w-[180px]">
            <span className="flex items-center justify-between text-[11px] uppercase font-medium text-slate-500">
              <span>Siguiente paso</span>
              <span className="tabular-nums text-slate-400">{newNextStep.length}/110</span>
            </span>
            <input
              type="text"
              maxLength={110}
              placeholder="Ej. Verificar stock de puntas"
              value={newNextStep}
              onChange={(e) => setNewNextStep(e.target.value)}
              className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            />
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar</span>
          </button>
        </form>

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
              {activitiesData.activities.map((item) => {
                const isEditing = editing?.id === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;
                const meta = STATE_META[item.state];

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/70 transition-colors align-middle ${
                      item.state === 'validada' ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Editar técnico"
                          value={editing.technicianName}
                          onChange={(e) =>
                            setEditing({ ...editing, technicianName: e.target.value })
                          }
                          className="w-28 px-2 py-1 rounded-lg border border-[#E6007E] bg-white text-sm font-medium"
                        />
                      ) : (
                        <span className="font-medium text-slate-900">{item.technicianName}</span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Editar actividad"
                          value={editing.activityTitle}
                          onChange={(e) =>
                            setEditing({ ...editing, activityTitle: e.target.value })
                          }
                          className="w-full min-w-[160px] px-2 py-1 rounded-lg border border-[#E6007E] bg-white text-sm"
                        />
                      ) : (
                        <span className="text-slate-800">{item.activityTitle}</span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {isEditing ? (
                        <select
                          aria-label="Editar estado"
                          value={editing.state}
                          onChange={(e) =>
                            setEditing({ ...editing, state: e.target.value as ActivityState })
                          }
                          className="px-2 py-1 rounded-lg border border-[#E6007E] bg-white text-xs font-medium"
                        >
                          {ALL_STATES.map((state) => (
                            <option key={state} value={state}>
                              {STATE_META[state].label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Editar siguiente paso"
                          value={editing.nextStep}
                          onChange={(e) => setEditing({ ...editing, nextStep: e.target.value })}
                          className="w-full min-w-[160px] px-2 py-1 rounded-lg border border-[#E6007E] bg-white text-sm"
                        />
                      ) : (
                        <span className="text-xs sm:text-sm text-slate-600">{item.nextStep}</span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={handleConfirmEdit}
                            title="Confirmar"
                            aria-label="Confirmar edición"
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(null);
                              setError(null);
                            }}
                            title="Cancelar"
                            aria-label="Cancelar edición"
                            className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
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
                              setEditing({ ...item });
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
                              setEditing(null);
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
      </div>

      {/* Card 2: Bitácora de trazabilidad */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#E6007E]" />
            <span>Bitácora de trazabilidad</span>
          </h2>
          <span className="text-xs font-mono text-slate-500">
            {activitiesData.activityLog.length} registros
          </span>
        </div>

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
      </div>
    </div>
  );
}
