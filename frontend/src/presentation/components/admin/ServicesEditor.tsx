'use client';

import React, { Fragment, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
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
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError('Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL / ANON_KEY).');
      return;
    }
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
  // Hoy primero, luego mañana y las fechas posteriores; dentro de cada día, por hora.
  const dayOf = (item: ServiceItem) => {
    const group = dayGroupOf(item.serviceDate, today);
    return group === 'hoy' ? '' : group;
  };
  const sorted = [...items].sort(
    (a, b) => dayOf(a).localeCompare(dayOf(b)) || a.time.localeCompare(b.time),
  );

  return (
    <div className="glass-panel neumorph-shadow rounded-2xl p-6 border border-slate-200 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900">Servicios de hoy (vista 1)</h2>
          <p className="text-sm text-slate-500">
            Mismo formulario que en la TV. Los cambios se guardan en Supabase y la pantalla los
            muestra en unos segundos.
          </p>
        </div>
        <button
          onClick={() => setEditing({ service: newService(items), creating: true })}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E6007E] hover:bg-[#C9006E] text-white font-bold text-sm shadow transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" /> Nuevo servicio
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3 max-w-md">
        <label className="block">
          <span className="text-xs uppercase font-bold text-slate-500">
            Clientes por llamar (seguimiento)
          </span>
          <input
            type="number"
            min={0}
            value={followup}
            onChange={(e) => setFollowup(e.target.value)}
            className="mt-1 w-32 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold font-mono"
          />
        </label>
        <button
          onClick={() => void saveFollowup()}
          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-bold text-sm"
        >
          Guardar contador
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Cargando servicios…</p>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-slate-500">No hay servicios. Creá el primero.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Nº</th>
                <th className="py-2 pr-3">Día</th>
                <th className="py-2 pr-3">Hora</th>
                <th className="py-2 pr-3">Prioridad</th>
                <th className="py-2 pr-3">Técnico</th>
                <th className="py-2 pr-3">Cliente</th>
                <th className="py-2 pr-3">Servicio</th>
                <th className="py-2 pr-3">Estado</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((item, index) => {
                const group = dayGroupOf(item.serviceDate, today);
                const previous = sorted[index - 1];
                const previousGroup = previous
                  ? dayGroupOf(previous.serviceDate, today)
                  : undefined;
                return (
                  <Fragment key={item.id}>
                    {group !== 'hoy' && group !== previousGroup && (
                      <tr className="bg-blue-50">
                        <td
                          colSpan={8}
                          className="py-1 pr-3 text-xs font-extrabold tracking-wide text-blue-800"
                        >
                          {dayGroupLabel(group, today)}
                        </td>
                      </tr>
                    )}
                    <tr className="border-t border-slate-200">
                      <td className="py-2 pr-3 text-xs text-slate-500">
                        {dayGroupLabel(group, today)}
                      </td>
                      <td className="py-2 pr-3 font-mono font-bold">{item.orderNumber}</td>
                      <td className="py-2 pr-3 tabular-nums">{item.time || '—'}</td>
                      <td className="py-2 pr-3">
                        {item.priority === 'urgente' ? 'Urgente' : 'Programado'}
                      </td>
                      <td className="py-2 pr-3 font-semibold">{item.technicianName || '—'}</td>
                      <td className="py-2 pr-3">{item.clientName}</td>
                      <td className="py-2 pr-3">{item.serviceDescription}</td>
                      <td className="py-2 pr-3">
                        {stateVariantMap[item.state].label}
                        {(item.closed || item.cancelled) && (
                          <span className="ml-2 text-xs text-slate-500">
                            {item.cancelled ? '(anulado)' : '(cerrado)'}
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          onClick={() => setEditing({ service: item, creating: false })}
                          title="Editar"
                          className="p-2 rounded-lg bg-blue-700 text-white hover:bg-blue-800"
                        >
                          <Pencil className="w-4 h-4" />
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
  );
}
