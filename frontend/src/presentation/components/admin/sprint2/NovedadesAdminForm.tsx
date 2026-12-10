'use client';

import React, { useState } from 'react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import type { SimonNovedadTipo } from '../../../../domain/models/sprint2';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { limaTodayKey } from '../../../../infrastructure/mocks/sprint2/attendanceEngine';

const NOVEDAD_TYPES: Array<{ value: SimonNovedadTipo; label: string }> = [
  { value: 'falta', label: 'Falta (ausencia confirmada)' },
  { value: 'permiso', label: 'Permiso' },
  { value: 'vacaciones', label: 'Vacaciones' },
  { value: 'licencia', label: 'Licencia' },
  { value: 'feriado', label: 'Feriado (toda la empresa)' },
  { value: 'ingreso_en_cliente', label: 'Ingreso en cliente' },
];

export function NovedadesAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, addNovedad, deleteNovedad } = useSimonModuleStore();
  const activePeople = dataset.personas
    .filter((p) => p.estado === 'activa')
    .sort((a, b) => a.nombre_mostrar.localeCompare(b.nombre_mostrar, 'es'));

  const [tipo, setTipo] = useState<SimonNovedadTipo>('permiso');
  const [personaId, setPersonaId] = useState<string>(activePeople[0]?.id ?? '');
  const [desde, setDesde] = useState<string>(limaTodayKey());
  const [hasta, setHasta] = useState<string>(limaTodayKey());
  const [horaLlegada, setHoraLlegada] = useState<string>('09:20');
  const [horaLimite, setHoraLimite] = useState<string>(dataset.configuracion.limite_en_cliente);

  const personaMap = new Map(dataset.personas.map((p) => [p.id, p.nombre_mostrar]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tipo !== 'feriado' && !personaId) return;
    addNovedad({
      persona_id: tipo === 'feriado' ? null : personaId,
      tipo,
      desde,
      hasta: hasta < desde ? desde : hasta,
      hora_llegada: tipo === 'ingreso_en_cliente' ? horaLlegada : null,
      hora_limite: tipo === 'ingreso_en_cliente' ? horaLimite : null,
    });
    onNotify('Novedad registrada');
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      >
        <div className="flex items-center gap-2">
          <CalendarOff className="h-4 w-4 text-[#E6007E]" />
          <h2 className="text-base font-extrabold text-slate-900">Registrar Novedad</h2>
        </div>

        <div className="flex flex-wrap items-end gap-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-slate-600">Tipo</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as SimonNovedadTipo)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
            >
              {NOVEDAD_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {tipo !== 'feriado' && (
            <div>
              <label className="mb-1 block font-bold text-slate-600">Persona</label>
              <select
                value={personaId}
                onChange={(e) => setPersonaId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
              >
                {activePeople.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_mostrar}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block font-bold text-slate-600">Desde</label>
            <input
              type="date"
              value={desde}
              onChange={(e) => {
                setDesde(e.target.value);
                if (hasta < e.target.value) setHasta(e.target.value);
              }}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Hasta</label>
            <input
              type="date"
              value={hasta}
              min={desde}
              onChange={(e) => setHasta(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
            />
          </div>

          {tipo === 'ingreso_en_cliente' && (
            <>
              <div>
                <label className="mb-1 block font-bold text-slate-600">Hora llegada</label>
                <input
                  type="text"
                  maxLength={5}
                  value={horaLlegada}
                  onChange={(e) => setHoraLlegada(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">Hora límite</label>
                <input
                  type="text"
                  maxLength={5}
                  value={horaLimite}
                  onChange={(e) => setHoraLimite(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono font-bold"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6007E] px-3.5 py-2 font-bold text-white hover:bg-[#C9006E]"
          >
            <Plus className="h-4 w-4" /> Registrar
          </button>
        </div>
      </form>

      {/* Novedades list */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-extrabold text-slate-900">
          Novedades registradas ({dataset.novedades.length})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                <th className="px-2 py-2">Persona</th>
                <th className="px-2 py-2">Tipo</th>
                <th className="px-2 py-2">Desde</th>
                <th className="px-2 py-2">Hasta</th>
                <th className="px-2 py-2">Detalle</th>
                <th className="px-2 py-2 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {dataset.novedades.map((n) => (
                <tr key={n.id} className="border-t border-slate-100">
                  <td className="px-2 py-2 font-bold text-slate-900">
                    {n.persona_id
                      ? (personaMap.get(n.persona_id) ?? n.persona_id)
                      : 'Toda la empresa'}
                  </td>
                  <td className="px-2 py-2 capitalize font-semibold text-slate-700">
                    {n.tipo.replace(/_/g, ' ')}
                  </td>
                  <td className="px-2 py-2 font-mono">{n.desde}</td>
                  <td className="px-2 py-2 font-mono">{n.hasta}</td>
                  <td className="px-2 py-2 text-slate-500">
                    {n.tipo === 'ingreso_en_cliente'
                      ? `Llegada ${n.hora_llegada ?? '—'} (límite ${n.hora_limite ?? '—'})`
                      : '—'}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        deleteNovedad(n.id);
                        onNotify('Novedad eliminada');
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </button>
                  </td>
                </tr>
              ))}
              {dataset.novedades.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-2 py-6 text-center text-slate-400">
                    No hay novedades registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
