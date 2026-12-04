'use client';

import React, { useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import type {
  SimonAtencionModalidad,
  SimonPrioridad,
  SimonServicioManual,
} from '../../../../domain/models/sprint2';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { RPTECH_CATALOGS } from '../../../../infrastructure/mocks/sprint2/fixtures';
import { limaTodayKey } from '../../../../infrastructure/mocks/sprint2/attendanceEngine';

export function ServiciosManualesAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, upsertServicio, deleteServicio } = useSimonModuleStore();
  const techs = dataset.personas
    .filter((p) => p.estado === 'activa' && p.equipo_tecnico)
    .sort((a, b) => a.nombre_mostrar.localeCompare(b.nombre_mostrar, 'es'));

  const [cliente, setCliente] = useState(RPTECH_CATALOGS.clientes[0]);
  const [atencion, setAtencion] = useState<SimonAtencionModalidad>('visita');
  const [tipoServicio, setTipoServicio] = useState(RPTECH_CATALOGS.tiposServicio[2]);
  const [maquina, setMaquina] = useState(RPTECH_CATALOGS.lineasMaquina[0]);
  const [tecnicoId, setTecnicoId] = useState<string>(techs[0]?.id ?? '');
  const [fecha, setFecha] = useState(limaTodayKey());
  const [hora, setHora] = useState('09:00');
  const [prioridad, setPrioridad] = useState<SimonPrioridad>('normal');
  const [estado, setEstado] = useState<SimonServicioManual['estado']>('programado');
  const [motivoEspera, setMotivoEspera] = useState<string>('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliente.trim()) return;
    upsertServicio({
      id: `srv-man-${Date.now()}`,
      origen: 'manual',
      numero_orden: null,
      fecha,
      hora: hora.trim() || null,
      cliente_id: null,
      cliente_texto: cliente.trim(),
      atencion,
      tipo_servicio: tipoServicio,
      maquina: maquina || null,
      tecnico_id: tecnicoId || null,
      acompanante_id: null,
      prioridad,
      estado,
      motivo_espera: estado === 'en_espera' ? motivoEspera || RPTECH_CATALOGS.motivosEspera[0] : null,
      posventa_pendiente: estado === 'terminado',
    });
    onNotify('Servicio agregado a la programación');
  };

  return (
    <div className="space-y-4">
      {dataset.configuracion.fuente_servicios === 'rptech' && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            La fuente de servicios está configurada en &quot;Solo RP-TECH&quot;. Los servicios
            manuales no aparecerán en la TV hasta cambiar la fuente a &quot;Manual&quot; o
            &quot;Ambas&quot; en Configuración.
          </span>
        </div>
      )}

      {/* Compact Add Form */}
      <form
        onSubmit={handleAdd}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
      >
        <h2 className="text-base font-extrabold text-slate-900">Agregar Servicio Manual</h2>

        <div className="flex flex-wrap items-end gap-2.5 text-xs">
          <div className="min-w-[200px]">
            <label className="mb-1 block font-bold text-slate-600">Cliente (catálogo o texto)</label>
            <input
              list="rptech-clientes-list"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
            />
            <datalist id="rptech-clientes-list">
              {RPTECH_CATALOGS.clientes.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Atención</label>
            <select
              value={atencion}
              onChange={(e) => setAtencion(e.target.value as SimonAtencionModalidad)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
            >
              <option value="visita">Visita</option>
              <option value="remoto">Remoto</option>
              <option value="local">Taller (local)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Servicio</label>
            <select
              value={tipoServicio}
              onChange={(e) => setTipoServicio(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
            >
              {RPTECH_CATALOGS.tiposServicio.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Línea</label>
            <select
              value={maquina}
              onChange={(e) => setMaquina(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
            >
              <option value="">(Sin línea)</option>
              {RPTECH_CATALOGS.lineasMaquina.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Técnico</label>
            <select
              value={tecnicoId}
              onChange={(e) => setTecnicoId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
            >
              <option value="">Sin asignar</option>
              {techs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre_corto}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Fecha</label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Hora</label>
            <input
              type="text"
              maxLength={5}
              placeholder="09:00"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono font-bold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Prioridad</label>
            <select
              value={prioridad}
              onChange={(e) => setPrioridad(e.target.value as SimonPrioridad)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
            >
              <option value="normal">Normal</option>
              <option value="urgente">Urgente</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-600">Estado</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as SimonServicioManual['estado'])}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
            >
              <option value="programado">Programado</option>
              <option value="atendiendo">Atendiendo</option>
              <option value="en_espera">En espera</option>
              <option value="terminado">Terminado</option>
            </select>
          </div>

          {estado === 'en_espera' && (
            <div>
              <label className="mb-1 block font-bold text-slate-600">Motivo espera</label>
              <select
                value={motivoEspera}
                onChange={(e) => setMotivoEspera(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold"
              >
                {RPTECH_CATALOGS.motivosEspera.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-[#E6007E] px-3.5 py-2 font-bold text-white hover:bg-[#C9006E]"
          >
            <Plus className="h-4 w-4" /> Agregar
          </button>
        </div>
      </form>

      {/* Compact Editable Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-2 text-sm font-extrabold text-slate-900">
          Servicios registrados ({dataset.servicios.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                <th className="px-2 py-2">Origen</th>
                <th className="px-2 py-2">Cliente</th>
                <th className="px-2 py-2">Servicio</th>
                <th className="px-2 py-2">Técnico</th>
                <th className="px-2 py-2">Fecha / Hora</th>
                <th className="px-2 py-2">Prioridad</th>
                <th className="px-2 py-2">Estado</th>
                <th className="px-2 py-2 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {dataset.servicios.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-2 py-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        s.origen === 'rptech'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {s.origen}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 font-bold text-slate-900">{s.cliente_texto}</td>
                  <td className="px-2 py-1.5 text-slate-700">
                    {s.tipo_servicio} {s.maquina ? `(${s.maquina})` : ''}
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={s.tecnico_id ?? ''}
                      onChange={(e) =>
                        upsertServicio({ ...s, tecnico_id: e.target.value || null })
                      }
                      className="rounded border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold"
                    >
                      <option value="">Sin asignar</option>
                      {techs.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nombre_corto}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5 font-mono text-slate-600">
                    {s.fecha} {s.hora ?? '—'}
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      disabled={s.origen === 'rptech'}
                      value={s.prioridad}
                      onChange={(e) =>
                        upsertServicio({ ...s, prioridad: e.target.value as SimonPrioridad })
                      }
                      className="rounded border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold disabled:opacity-50"
                    >
                      <option value="normal">Normal</option>
                      <option value="urgente">Urgente</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={s.estado}
                      onChange={(e) =>
                        upsertServicio({
                          ...s,
                          estado: e.target.value as SimonServicioManual['estado'],
                        })
                      }
                      className="rounded border border-slate-200 bg-white px-1.5 py-1 text-xs font-semibold"
                    >
                      <option value="programado">Programado</option>
                      <option value="atendiendo">Atendiendo</option>
                      <option value="en_espera">En espera</option>
                      <option value="terminado">Terminado</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        deleteServicio(s.id);
                        onNotify('Servicio eliminado');
                      }}
                      className="inline-flex items-center rounded bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                      title="Eliminar servicio"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
