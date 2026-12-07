'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type { SimonArea, SimonPersona } from '../../../../domain/models/sprint2';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { limaTodayKey } from '../../../../infrastructure/mocks/sprint2/attendanceEngine';

const AREAS: Array<{ value: SimonArea; label: string }> = [
  { value: 'soporte_tecnico', label: 'Soporte técnico' },
  { value: 'administracion', label: 'Administración' },
  { value: 'ventas', label: 'Ventas' },
  { value: 'otra', label: 'Otra' },
  { value: 'por_confirmar', label: 'Por confirmar' },
];

export function PersonalAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, upsertPersona, confirmPersona, discardPersona, deletePersona } =
    useSimonModuleStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<SimonPersona | null>(null);

  const pendingPeople = useMemo(
    () => dataset.personas.filter((p) => p.estado === 'por_revisar'),
    [dataset.personas],
  );

  const filteredPeople = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dataset.personas
      .filter((p) => p.estado !== 'por_revisar')
      .filter(
        (p) =>
          !q ||
          p.nombre_mostrar.toLowerCase().includes(q) ||
          (p.codigo_huellero ?? '').toLowerCase().includes(q),
      )
      .sort((a, b) => a.nombre_mostrar.localeCompare(b.nombre_mostrar, 'es'));
  }, [dataset.personas, query]);

  const startNew = () => {
    setEditing({
      id: `per-${Date.now()}`,
      nombre_mostrar: '',
      nombre_corto: '',
      nombre_huellero: null,
      codigo_huellero: '',
      perfil_id: null,
      area: 'soporte_tecnico',
      equipo_tecnico: false,
      hora_entrada: null,
      tolerancia_hasta: null,
      dias_laborables: null,
      desde: limaTodayKey(),
      hasta: null,
      estado: 'activa',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.nombre_mostrar.trim()) return;
    const clean: SimonPersona = {
      ...editing,
      nombre_mostrar: editing.nombre_mostrar.trim(),
      nombre_corto:
        editing.nombre_corto.trim() || editing.nombre_mostrar.trim().split(' ')[0] || '',
      codigo_huellero: editing.codigo_huellero?.trim() || null,
    };
    upsertPersona(clean);
    setEditing(null);
    onNotify(`Personal guardado: ${clean.nombre_mostrar}`);
  };

  return (
    <div className="space-y-4">
      {/* Banner: Personas por revisar arriba */}
      {pendingPeople.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-amber-950">
            <UserCheck className="h-4 w-4 text-amber-700" />
            <span>Personas por revisar ({pendingPeople.length}) — no aparecen en la TV aún</span>
          </div>
          <div className="space-y-2">
            {pendingPeople.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-extrabold text-slate-900">{p.nombre_mostrar}</span>
                  <span className="ml-2 font-mono text-slate-500">
                    Código: {p.codigo_huellero ?? '—'} · Huellero: {p.nombre_huellero ?? '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="rounded-md border border-slate-200 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      confirmPersona(p.id);
                      onNotify(`${p.nombre_mostrar} confirmado como activo`);
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      discardPersona(p.id);
                      onNotify(`${p.nombre_mostrar} descartado`);
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 font-bold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Descartar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search + Add */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre o código..."
            className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs font-semibold text-slate-900"
          />
        </div>

        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6007E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C9006E]"
        >
          <Plus className="h-4 w-4" /> Nueva persona
        </button>
      </div>

      {/* Table + Side Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          className={`rounded-xl border border-slate-200 bg-white p-4 ${editing ? 'lg:col-span-7' : 'lg:col-span-12'}`}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                  <th className="px-2 py-2">Código</th>
                  <th className="px-2 py-2">Nombre mostrar</th>
                  <th className="px-2 py-2">Corto</th>
                  <th className="px-2 py-2">Área</th>
                  <th className="px-2 py-2">Estado</th>
                  <th className="px-2 py-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {filteredPeople.map((p) => (
                  <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                    <td className="px-2 py-2 font-mono font-bold text-slate-600">
                      {p.codigo_huellero ?? '—'}
                    </td>
                    <td className="px-2 py-2 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{p.nombre_mostrar}</span>
                        {p.equipo_tecnico && <Wrench className="h-3.5 w-3.5 text-emerald-600" />}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-slate-700">{p.nombre_corto}</td>
                    <td className="px-2 py-2 capitalize text-slate-600">
                      {p.area.replace('_', ' ')}
                    </td>
                    <td className="px-2 py-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          p.estado === 'activa'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {p.estado}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(p)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `¿Borrar a ${p.nombre_mostrar}? Se borran también sus marcaciones y novedades. No se puede deshacer.`,
                            )
                          ) {
                            deletePersona(p.id);
                          }
                        }}
                        className="ml-1 inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 font-bold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Borrar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-extrabold text-slate-900">Ficha de Personal</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="mb-1 block font-bold text-slate-600">Nombre a mostrar</label>
                <input
                  type="text"
                  required
                  value={editing.nombre_mostrar}
                  onChange={(e) => setEditing({ ...editing, nombre_mostrar: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Nombre corto</label>
                <input
                  type="text"
                  value={editing.nombre_corto}
                  onChange={(e) => setEditing({ ...editing, nombre_corto: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Código huellero</label>
                <input
                  type="text"
                  maxLength={8}
                  value={editing.codigo_huellero ?? ''}
                  onChange={(e) => setEditing({ ...editing, codigo_huellero: e.target.value })}
                  className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Área</label>
                <select
                  value={editing.area}
                  onChange={(e) => setEditing({ ...editing, area: e.target.value as SimonArea })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                >
                  {AREAS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Estado</label>
                <select
                  value={editing.estado}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      estado: e.target.value as SimonPersona['estado'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                >
                  <option value="activa">Activa</option>
                  <option value="por_revisar">Por revisar</option>
                  <option value="inactiva">Inactiva</option>
                </select>
              </div>

              <div className="col-span-2 flex items-center gap-2 pt-1">
                <input
                  id="equipo-tecnico-chk"
                  type="checkbox"
                  checked={editing.equipo_tecnico}
                  onChange={(e) => setEditing({ ...editing, equipo_tecnico: e.target.checked })}
                  className="h-4 w-4 accent-[#E6007E]"
                />
                <label htmlFor="equipo-tecnico-chk" className="font-bold text-slate-800">
                  Pertenece al equipo técnico (muestra ícono de llave)
                </label>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Entrada propia (opcional)
                </label>
                <input
                  type="text"
                  placeholder={dataset.configuracion.hora_entrada}
                  maxLength={5}
                  value={editing.hora_entrada ?? ''}
                  onChange={(e) => setEditing({ ...editing, hora_entrada: e.target.value || null })}
                  className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  Tolerancia propia (opc.)
                </label>
                <input
                  type="text"
                  placeholder={dataset.configuracion.tolerancia_hasta}
                  maxLength={5}
                  value={editing.tolerancia_hasta ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, tolerancia_hasta: e.target.value || null })
                  }
                  className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Fecha ingreso</label>
                <input
                  type="date"
                  value={editing.desde}
                  onChange={(e) => setEditing({ ...editing, desde: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-semibold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-600">Fecha cese (opc.)</label>
                <input
                  type="date"
                  value={editing.hasta ?? ''}
                  onChange={(e) => setEditing({ ...editing, hasta: e.target.value || null })}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-semibold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {dataset.personas.some((p) => p.id === editing.id) ? (
                <button
                  type="button"
                  onClick={() => {
                    const persona = editing;
                    if (
                      window.confirm(
                        `¿Borrar a ${persona.nombre_mostrar}? Se borran también sus marcaciones y novedades. No se puede deshacer.`,
                      )
                    ) {
                      deletePersona(persona.id);
                      setEditing(null);
                      onNotify(`Personal borrado: ${persona.nombre_mostrar}`);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Borrar
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#E6007E] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#C9006E]"
              >
                Guardar ficha
              </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
