'use client';

import React, { useEffect, useState } from 'react';
import { Globe, Monitor, RotateCcw, Save, Sliders } from 'lucide-react';
import type { SimonFuenteServicios } from '../../../../domain/models/sprint2';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { DEFAULT_PREVIEW_URL } from '../../../../infrastructure/mocks/sprint2/fixtures';
import { isSupabaseConfigured } from '../../../../infrastructure/supabase/client';
import {
  getLinkedScreenUser,
  linkScreenUser,
  listScreenUsers,
  type ScreenRoleUserOption,
} from '../../../../infrastructure/supabase/rptechScreenApi';

const WEEKDAYS = [
  { num: 1, label: 'Lun' },
  { num: 2, label: 'Mar' },
  { num: 3, label: 'Mié' },
  { num: 4, label: 'Jue' },
  { num: 5, label: 'Vie' },
  { num: 6, label: 'Sáb' },
];

export function ConfiguracionAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, updateConfiguracion, resetDataset } = useSimonModuleStore();
  const [form, setForm] = useState({
    ...dataset.configuracion,
    url_vista_previa: dataset.configuracion.url_vista_previa ?? DEFAULT_PREVIEW_URL,
  });
  const [screenUsers, setScreenUsers] = useState<ScreenRoleUserOption[]>([]);
  const [selectedScreenUser, setSelectedScreenUser] = useState<string>('');
  const [savingScreenUser, setSavingScreenUser] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    Promise.all([
      listScreenUsers().catch(() => [] as ScreenRoleUserOption[]),
      getLinkedScreenUser('TV-SALA-01').catch(() => null),
    ]).then(([users, linkedId]) => {
      if (cancelled) return;
      setScreenUsers(users);
      setSelectedScreenUser(linkedId ?? '');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLinkScreenUser = async () => {
    if (!selectedScreenUser || savingScreenUser) return;
    setSavingScreenUser(true);
    try {
      const updated = await linkScreenUser('TV-SALA-01', selectedScreenUser);
      if (!updated) {
        onNotify(
          'No tienes permisos de gerencia para cambiar el usuario vinculado a TV-SALA-01.',
        );
        return;
      }
      onNotify('Usuario de pantalla vinculado a TV-SALA-01.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo vincular el usuario.';
      onNotify(`Error al vincular usuario de TV: ${msg}`);
    } finally {
      setSavingScreenUser(false);
    }
  };

  const handleApplyPreviewUrl = () => {
    const cleaned = (form.url_vista_previa ?? '').trim() || DEFAULT_PREVIEW_URL;
    setForm((prev) => ({ ...prev, url_vista_previa: cleaned }));
    updateConfiguracion({ url_vista_previa: cleaned });
    onNotify(`Enlace de vista previa aplicado: ${cleaned}`);
  };

  const toggleDay = (dayNum: number) => {
    const exists = form.dias_laborables.includes(dayNum);
    const next = exists
      ? form.dias_laborables.filter((d) => d !== dayNum)
      : [...form.dias_laborables, dayNum].sort((a, b) => a - b);
    if (next.length > 0) setForm({ ...form, dias_laborables: next });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfiguracion(form);
    onNotify('Configuración de SIMON actualizada');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#E6007E]" />
          <h2 className="text-base font-extrabold text-slate-900">
            Configuración General del Módulo (simon_configuracion)
          </h2>
        </div>

        {!isSupabaseConfigured && (
          <button
            type="button"
            onClick={() => {
              if (
                !window.confirm(
                  '¿Restaurar los datos de ejemplo? Reemplaza el personal, marcaciones, novedades y servicios locales. No se puede deshacer.',
                )
              ) {
                return;
              }
              resetDataset();
              onNotify('Datos de ejemplo restaurados al estado inicial');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar datos de ejemplo
          </button>
        )}
      </div>

      {/* Horarios y límites */}
      <div className="flex flex-wrap gap-4 text-xs">
        <div>
          <label className="mb-1 block font-bold text-slate-600">Hora de entrada</label>
          <input
            type="text"
            maxLength={5}
            value={form.hora_entrada}
            onChange={(e) => setForm({ ...form, hora_entrada: e.target.value })}
            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold"
          />
        </div>

        <div>
          <label className="mb-1 block font-bold text-slate-600">Tolerancia hasta</label>
          <input
            type="text"
            maxLength={5}
            value={form.tolerancia_hasta}
            onChange={(e) => setForm({ ...form, tolerancia_hasta: e.target.value })}
            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold"
          />
        </div>

        <div>
          <label className="mb-1 block font-bold text-slate-600">Ingreso hasta</label>
          <input
            type="text"
            maxLength={5}
            value={form.ingreso_hasta}
            onChange={(e) => setForm({ ...form, ingreso_hasta: e.target.value })}
            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold"
          />
        </div>

        <div>
          <label className="mb-1 block font-bold text-slate-600">Límite en cliente</label>
          <input
            type="text"
            maxLength={5}
            value={form.limite_en_cliente}
            onChange={(e) => setForm({ ...form, limite_en_cliente: e.target.value })}
            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold"
          />
        </div>

        <div>
          <label className="mb-1 block font-bold text-slate-600">Minutos de pausa</label>
          <input
            type="number"
            min={1}
            max={60}
            value={form.minutos_pausa}
            onChange={(e) => setForm({ ...form, minutos_pausa: Number(e.target.value) || 10 })}
            className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold"
          />
        </div>

        <div>
          <label className="mb-1 block font-bold text-slate-600">Fuente de servicios</label>
          <select
            value={form.fuente_servicios}
            onChange={(e) =>
              setForm({ ...form, fuente_servicios: e.target.value as SimonFuenteServicios })
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="ambas">Ambas (RP-TECH + Manual)</option>
            <option value="rptech">Solo RP-TECH</option>
            <option value="manual">Solo Manual</option>
          </select>
        </div>
      </div>

      {/* Días laborables */}
      <div className="text-xs">
        <span className="mb-1.5 block font-bold text-slate-600">Días laborables</span>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const active = form.dias_laborables.includes(d.num);
            return (
              <button
                key={d.num}
                type="button"
                onClick={() => toggleDay(d.num)}
                className={`rounded-lg border px-3 py-1.5 font-bold transition-colors ${
                  active
                    ? 'border-emerald-400 bg-emerald-100 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Usuario de la TV (RP-TECH: simon_pantallas.usuario_id) */}
      {isSupabaseConfigured && (
        <div className="max-w-2xl rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
          <label
            htmlFor="tv-user-select"
            className="flex items-center gap-1.5 font-bold text-slate-700"
          >
            <Monitor className="h-3.5 w-3.5 text-[#E6007E]" />
            <span>Usuario de la TV (TV-SALA-01)</span>
          </label>
          <p className="text-[11px] text-slate-500">
            Selecciona qué cuenta con rol <span className="font-mono font-semibold">pantalla</span>{' '}
            de RP-TECH está autorizada para mostrar la TV. Solo gerencia puede aplicar este cambio.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="tv-user-select"
              value={selectedScreenUser}
              onChange={(e) => setSelectedScreenUser(e.target.value)}
              className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-900"
            >
              <option value="">
                {screenUsers.length > 0
                  ? 'Seleccionar usuario con rol pantalla...'
                  : 'Sin usuarios con rol pantalla disponibles'}
              </option>
              {screenUsers.map((u) => (
                <option key={u.perfilId} value={u.perfilId}>
                  {u.nombreCompleto}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleLinkScreenUser}
              disabled={!selectedScreenUser || savingScreenUser}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              {savingScreenUser ? 'Vinculando...' : 'Vincular usuario'}
            </button>
          </div>
        </div>
      )}

      {/* Enlace de vista previa (iframe de Vistas de prueba) */}
      <div className="max-w-2xl text-xs">
        <label
          htmlFor="preview-url-input"
          className="mb-1 flex items-center gap-1.5 font-bold text-slate-600"
        >
          <Globe className="h-3.5 w-3.5 text-[#E6007E]" />
          <span>Enlace de vista previa (Vistas de prueba)</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="preview-url-input"
            type="url"
            value={form.url_vista_previa ?? ''}
            placeholder={DEFAULT_PREVIEW_URL}
            onChange={(e) => setForm({ ...form, url_vista_previa: e.target.value })}
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 font-mono font-semibold text-slate-900 placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={handleApplyPreviewUrl}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-slate-700"
          >
            Aplicar
          </button>
        </div>
      </div>

      {/* Texto de la meta */}
      <div className="max-w-lg text-xs">
        <label className="mb-1 block font-bold text-slate-600">
          Texto de la meta (franja inferior en Puntualidad de hoy)
        </label>
        <input
          type="text"
          value={form.meta_texto}
          onChange={(e) => setForm({ ...form, meta_texto: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-semibold"
        />
      </div>

      {/* Nombres cortos de servicio */}
      <div className="space-y-2 text-xs">
        <span className="block font-bold text-slate-600">
          Nombres cortos de tipos de servicio (Servicios de hoy)
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(form.nombres_servicio).map(([full, short]) => (
            <div
              key={full}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
            >
              <span className="truncate font-semibold text-slate-700">{full}</span>
              <input
                type="text"
                value={short}
                onChange={(e) =>
                  setForm({
                    ...form,
                    nombres_servicio: { ...form.nombres_servicio, [full]: e.target.value },
                  })
                }
                className="w-28 rounded border border-slate-300 bg-white px-2 py-1 font-bold text-slate-900"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6007E] px-4 py-2 text-xs font-bold text-white hover:bg-[#C9006E]"
        >
          <Save className="h-4 w-4" /> Guardar configuración
        </button>
      </div>
    </form>
  );
}
