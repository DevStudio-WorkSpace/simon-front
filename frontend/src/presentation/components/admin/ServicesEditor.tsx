'use client';

import React, { Fragment, useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ClipboardList, Pencil, Plus, UserX, Wrench } from 'lucide-react';
import type { ServiceItem } from '../../../domain/models';
import {
  deleteService,
  getPendingFollowup,
  listServices,
  savePendingFollowup,
  saveService,
} from '../../../infrastructure/supabase/servicesApi';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import { ServiceEditor } from '../slides/ServiceEditor';
import { newService, stateVariantMap } from '../slides/ServicesSlide';
import { dayGroupLabel, dayGroupOf, todayKey } from '../../../lib/serviceDays';

interface ServicesEditorProps {
  onNotify: (message: string) => void;
}

const stateBadgeClasses: Record<string, string> = {
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  waiting: 'bg-amber-50 text-amber-800 border-amber-200',
  unassigned: 'bg-red-50 text-red-700 border-red-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function ServicesEditor({ onNotify }: ServicesEditorProps) {
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [followup, setFollowup] = useState('0');
  const [editing, setEditing] = useState<{ service: ServiceItem; creating: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [list, pending] = await Promise.all([listServices(), getPendingFollowup()]);
      setItems(list);
      setFollowup(String(pending));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los servicios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = async (service: ServiceItem) => {
    try {
      await saveService(service);
      setEditing(null);
      onNotify('Servicio guardado: la TV se actualiza en unos segundos');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el servicio');
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteService(id);
      setEditing(null);
      onNotify('Servicio eliminado');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el servicio');
    }
  };

  const saveFollowup = async () => {
    const count = Number.parseInt(followup, 10);
    if (!Number.isFinite(count) || count < 0) {
      setError('El contador de seguimiento debe ser un número mayor o igual a 0');
      return;
    }
    try {
      await savePendingFollowup(count);
      onNotify('Clientes por llamar actualizados');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el contador');
    }
  };

  const today = todayKey();
  // Mismo criterio que la vista principal: hoy primero, urgentes, con hora y terminados al final.
  const dayOf = (item: ServiceItem) => {
    const group = dayGroupOf(item.serviceDate, today);
    return group === 'hoy' ? '' : group;
  };
  const sorted = [...items].sort((a, b) => {
    const dayCompare = dayOf(a).localeCompare(dayOf(b));
    if (dayCompare !== 0) return dayCompare;

    const aDone = a.state === 'terminado' ? 1 : 0;
    const bDone = b.state === 'terminado' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    const aUrgent = a.priority === 'urgente' ? 0 : 1;
    const bUrgent = b.priority === 'urgente' ? 0 : 1;
    if (aUrgent !== bUrgent) return aUrgent - bUrgent;

    const aHasTime = a.time ? 0 : 1;
    const bHasTime = b.time ? 0 : 1;
    if (aHasTime !== bHasTime) return aHasTime - bHasTime;

    if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
    if ((a.serviceDate ?? '') !== (b.serviceDate ?? '')) {
      return (a.serviceDate ?? '').localeCompare(b.serviceDate ?? '');
    }
    return a.clientName.localeCompare(b.clientName, 'es');
  });

  const activeToday = items.filter(
    (item) => !item.closed && !item.cancelled && dayGroupOf(item.serviceDate, today) === 'hoy',
  );
  const urgentCount = activeToday.filter((item) => item.priority === 'urgente').length;
  const inProgressCount = activeToday.filter((item) => item.state === 'atendiendo').length;
  const unassignedCount = activeToday.filter((item) => item.state === 'sin_tecnico').length;
  const futureCount = items.filter(
    (item) => !item.closed && !item.cancelled && dayGroupOf(item.serviceDate, today) !== 'hoy',
  ).length;

  return (
    <div className="space-y-4">
      {/* Franja superior KPIs (sin borde, mismo estilo que Control de TV y Asistencia) */}
      <div className="py-1 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <ClipboardList className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Resumen de servicios</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-700 normal-case font-medium">Hoy</span>
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-slate-200/80">
          <div className="lg:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
              <ClipboardList className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Servicios hoy
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {activeToday.length}
              </p>
              <span className="text-xs text-slate-500 block">
                {futureCount > 0 ? `+${futureCount} próximos` : 'Vigentes del día'}
              </span>
            </div>
          </div>

          <div className="lg:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-red-600">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Urgentes
              </span>
              <p
                className={`text-base sm:text-lg font-semibold leading-tight tabular-nums ${
                  urgentCount > 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {urgentCount}
              </p>
              <span className="text-xs text-slate-500 block">Prioridad alta</span>
            </div>
          </div>

          <div className="lg:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-blue-600">
              <Wrench className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Atendiendo
              </span>
              <p className="text-base sm:text-lg font-semibold text-blue-700 leading-tight tabular-nums">
                {inProgressCount}
              </p>
              <span className="text-xs text-slate-500 block">En curso ahora</span>
            </div>
          </div>

          <div className="lg:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-amber-600">
              <UserX className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Sin técnico
              </span>
              <p
                className={`text-base sm:text-lg font-semibold leading-tight tabular-nums ${
                  unassignedCount > 0 ? 'text-amber-600' : 'text-slate-900'
                }`}
              >
                {unassignedCount}
              </p>
              <span className="text-xs text-slate-500 block">Por asignar</span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Servicios de hoy</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSupabaseConfigured
                ? 'Mismo formulario que en la TV. Los cambios se guardan en Supabase y la pantalla los muestra en unos segundos.'
                : 'Modo local (sin Supabase): los cambios se guardan en este navegador y la TV los refleja en unos segundos.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ service: newService(items), creating: true })}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo servicio
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {/* Seguimiento compacto */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50/90 border border-slate-200">
          <div>
            <span className="text-xs font-semibold text-slate-800 block">
              Clientes por llamar (seguimiento)
            </span>
            <span className="text-[11px] text-slate-500">
              Contador visible en el KPI superior de la vista de servicios
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              aria-label="Clientes por llamar"
              value={followup}
              onChange={(e) => setFollowup(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold font-mono text-center text-slate-900"
            />
            <button
              type="button"
              onClick={() => void saveFollowup()}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-white font-medium text-xs transition-all active:scale-95"
            >
              Guardar
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Cargando servicios…</p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No hay servicios. Creá el primero.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/90 border-b border-slate-200">
                <tr className="text-left text-[11px] uppercase tracking-wide font-medium text-slate-500">
                  <th className="px-3.5 py-2.5">Nº</th>
                  <th className="px-3.5 py-2.5">Día</th>
                  <th className="px-3.5 py-2.5">Hora</th>
                  <th className="px-3.5 py-2.5">Prioridad</th>
                  <th className="px-3.5 py-2.5">Técnico</th>
                  <th className="px-3.5 py-2.5">Cliente</th>
                  <th className="px-3.5 py-2.5">Servicio</th>
                  <th className="px-3.5 py-2.5">Estado</th>
                  <th className="px-3.5 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {sorted.map((item, index) => {
                  const group = dayGroupOf(item.serviceDate, today);
                  const previous = sorted[index - 1];
                  const previousGroup = previous
                    ? dayGroupOf(previous.serviceDate, today)
                    : undefined;
                  const stateMeta = stateVariantMap[item.state];
                  return (
                    <Fragment key={item.id}>
                      {group !== 'hoy' && group !== previousGroup && (
                        <tr className="bg-[#E6007E]">
                          <td
                            colSpan={9}
                            className="px-3.5 py-2 text-xs font-extrabold tracking-widest text-white"
                          >
                            {dayGroupLabel(group, today)}
                          </td>
                        </tr>
                      )}
                      <tr className="hover:bg-slate-50/70 transition-colors align-middle">
                        <td className="px-3.5 py-2.5 font-mono text-xs text-slate-400 whitespace-nowrap">
                          {item.orderNumber}
                        </td>
                        <td className="px-3.5 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                          {dayGroupLabel(group, today)}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                          {item.time || 'No asignado'}
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              item.priority === 'urgente'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {item.priority === 'urgente' ? 'Urgente' : 'Programado'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                          {item.technicianName || 'No asignado'}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-700">
                          {item.clientName || 'No asignado'}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">
                          {item.serviceDescription || 'No asignado'}
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              stateBadgeClasses[stateMeta.variant] ??
                              'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {stateMeta.label}
                          </span>
                          {(item.closed || item.cancelled) && (
                            <span className="ml-1.5 text-xs text-slate-400">
                              {item.cancelled ? '(anulado)' : '(cerrado)'}
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditing({ service: item, creating: false })}
                            title="Editar"
                            aria-label={`Editar ${item.orderNumber}`}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {editing && (
          <ServiceEditor
            service={editing.service}
            creating={editing.creating}
            states={stateVariantMap}
            onCancel={() => setEditing(null)}
            onDelete={editing.creating ? undefined : () => void remove(editing.service.id)}
            onSave={(service) => void save(service)}
          />
        )}
      </div>
    </div>
  );
}
