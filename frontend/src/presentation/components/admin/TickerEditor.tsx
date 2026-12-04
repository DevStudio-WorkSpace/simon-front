'use client';

import React, { useState } from 'react';
import {
  Check,
  Cpu,
  Eye,
  EyeOff,
  ListOrdered,
  Pencil,
  Plus,
  Radio,
  Trash2,
  UserPen,
  X,
} from 'lucide-react';
import type { ScreenTickerItem, TickerMessageType } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { mockTickerItems } from '../../../infrastructure/mocks/ticker.mock';
import { readStoredTickerItems } from '../../../lib/tickerStorage';

interface TickerEditorProps {
  onNotify: (message: string) => void;
}

const TYPE_META: Record<TickerMessageType, { label: string; badge: string }> = {
  urgente: { label: 'Urgente', badge: 'bg-red-50 text-red-700 border-red-200' },
  alerta: { label: 'Alerta', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  anuncio: { label: 'Anuncio', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  por_mejorar: { label: 'Por mejorar', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
  logro: { label: 'Logro', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const MANUAL_TYPES: TickerMessageType[] = ['anuncio', 'logro', 'alerta', 'urgente', 'por_mejorar'];

export function TickerEditor({ onNotify }: TickerEditorProps) {
  const storeTicker = useScreenPlayerStore((state) => state.data?.tickerItems);
  const updateTickerItems = useScreenPlayerStore((state) => state.updateTickerItems);

  const [items, setItems] = useState<ScreenTickerItem[]>(() => {
    const stored = readStoredTickerItems();
    if (stored) return stored;
    if (storeTicker && storeTicker.length > 0) return storeTicker.map((item) => ({ ...item }));
    return mockTickerItems.map((item) => ({ ...item }));
  });

  const [newType, setNewType] = useState<TickerMessageType>('anuncio');
  const [newText, setNewText] = useState('');
  const [editing, setEditing] = useState<{
    id: string;
    type: TickerMessageType;
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeCount = items.filter((item) => item.active).length;
  const autoCount = items.filter((item) => item.origin === 'automatico').length;
  const manualCount = items.filter((item) => item.origin === 'manual').length;

  const commit = (next: ScreenTickerItem[], notice: string) => {
    setItems(next);
    updateTickerItems(next);
    onNotify(notice);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) {
      setError('Escribí el mensaje para la marquesina.');
      return;
    }

    const now = new Date();
    const endOfDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const created: ScreenTickerItem = {
      id: `tick-manual-${Date.now()}`,
      type: newType,
      text: trimmed,
      origin: 'manual',
      startsAt: now.toISOString(),
      endsAt: endOfDay.toISOString(),
      active: true,
    };

    commit([...items, created], 'Mensaje agregado a la marquesina');
    setNewText('');
    setError(null);
  };

  const handleToggleActive = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target || target.origin !== 'manual') return;
    const next = items.map((item) => (item.id === id ? { ...item, active: !item.active } : item));
    commit(next, target.active ? 'Mensaje ocultado de la TV' : 'Mensaje activado en la TV');
  };

  const handleConfirmEdit = () => {
    if (!editing) return;
    const trimmed = editing.text.trim();
    if (!trimmed) {
      setError('El texto del mensaje no puede quedar vacío.');
      return;
    }
    const next = items.map((item) =>
      item.id === editing.id ? { ...item, type: editing.type, text: trimmed } : item,
    );
    commit(next, 'Mensaje actualizado en la marquesina');
    setEditing(null);
    setError(null);
  };

  const handleDelete = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    commit(next, 'Mensaje eliminado de la marquesina');
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-4">
      {/* Franja superior KPIs (sin borde, igual que Control de TV, Servicios y Asistencia) */}
      <div className="py-1 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <ListOrdered className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Resumen de marquesina</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-slate-200/80">
          <div className="sm:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-emerald-600">
              <Radio className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                En cinta TV
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {activeCount} de {items.length}
              </p>
              <span className="text-xs text-slate-500 block">Mensajes visibles ahora</span>
            </div>
          </div>

          <div className="sm:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-slate-600">
              <Cpu className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Automáticos
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {autoCount}
              </p>
              <span className="text-xs text-slate-500 block">Desde RP-TECH / sistema</span>
            </div>
          </div>

          <div className="sm:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
              <UserPen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Manuales
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {manualCount}
              </p>
              <span className="text-xs text-slate-500 block">Editables desde este panel</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card principal */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Mensajes de la marquesina inferior
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Los mensajes automáticos llegan desde RP-TECH y son de solo lectura. Aquí podés crear,
            ocultar o editar avisos manuales.
          </p>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {/* Formulario para agregar mensaje manual */}
        <form
          onSubmit={handleAdd}
          className="px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2.5"
        >
          <label className="w-36">
            <span className="text-[11px] uppercase font-medium text-slate-500">Tipo</span>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as TickerMessageType)}
              className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
            >
              {MANUAL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_META[type].label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex-1 min-w-[200px]">
            <span className="flex items-center justify-between text-[11px] uppercase font-medium text-slate-500">
              <span>Mensaje manual</span>
              <span className="tabular-nums text-slate-400">{newText.length}/120</span>
            </span>
            <input
              type="text"
              maxLength={120}
              placeholder="Ej. Reunión técnica hoy a las 16:30 en sala"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            />
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar mensaje</span>
          </button>
        </form>

        {/* Tabla unificada */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/90 border-b border-slate-200">
              <tr className="text-left text-[11px] uppercase tracking-wide font-medium text-slate-500">
                <th className="px-3.5 py-2.5 w-32">Tipo</th>
                <th className="px-3.5 py-2.5">Mensaje</th>
                <th className="px-3.5 py-2.5 w-36">Origen</th>
                <th className="px-3.5 py-2.5 w-28">Estado</th>
                <th className="px-3.5 py-2.5 text-right w-36">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {items.map((item) => {
                const isManual = item.origin === 'manual';
                const isEditing = editing?.id === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;
                const meta = TYPE_META[item.type] ?? {
                  label: item.type,
                  badge: 'bg-slate-100 text-slate-600 border-slate-200',
                };

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/70 transition-colors align-middle ${
                      !item.active ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {isEditing ? (
                        <select
                          aria-label="Editar tipo de mensaje"
                          value={editing.type}
                          onChange={(e) =>
                            setEditing({ ...editing, type: e.target.value as TickerMessageType })
                          }
                          className="px-2 py-1 rounded-lg border border-[#E6007E] bg-white text-xs font-medium"
                        >
                          {MANUAL_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {TYPE_META[type].label}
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
                          aria-label="Editar texto del mensaje"
                          value={editing.text}
                          onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                          className="w-full min-w-[200px] px-2.5 py-1 rounded-lg border border-[#E6007E] bg-white text-sm"
                        />
                      ) : (
                        <span className="text-slate-800">{item.text}</span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {isManual ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-[#E6007E]/10 text-[#E6007E]">
                          Manual
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-500">
                          Auto · RP-TECH
                        </span>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          item.active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {item.active ? 'En cinta' : 'Oculto'}
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      {!isManual ? (
                        <span className="text-xs text-slate-400">Automático</span>
                      ) : isEditing ? (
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
                          <button
                            type="button"
                            onClick={() => handleToggleActive(item.id)}
                            title={item.active ? 'Ocultar de la cinta' : 'Mostrar en la cinta'}
                            aria-label={item.active ? 'Ocultar mensaje' : 'Mostrar mensaje'}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            {item.active ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setError(null);
                              setEditing({ id: item.id, type: item.type, text: item.text });
                            }}
                            title="Editar"
                            aria-label="Editar mensaje"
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
                            aria-label="Eliminar mensaje"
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

          {items.length === 0 && (
            <p className="text-sm text-slate-500 py-6 text-center">
              No hay mensajes en la marquesina. Agregá el primero arriba.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
