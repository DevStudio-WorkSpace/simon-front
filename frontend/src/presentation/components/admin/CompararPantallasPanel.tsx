'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompareArrows,
  RefreshCw,
} from 'lucide-react';
import type { CompararFuentesItem, CompararFuentesResponse } from '../../../domain/models/sprint2';
import { supabaseModuleRepository } from '../../../infrastructure/repositories/SupabaseModuleRepository';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';

function formatPriorityLabel(nivel: string | null | undefined): string {
  const n = (nivel ?? '').toLowerCase();
  if (n === 'critica') return 'Crítica';
  if (n === 'alta') return 'Alta';
  if (n === 'media') return 'Media';
  if (n === 'programada') return 'Programada';
  return nivel || '—';
}

function formatDifferences(diff: CompararFuentesItem['diferencias']): string {
  if (!diff) return 'Sin diferencias';
  if (Array.isArray(diff)) return diff.length > 0 ? diff.join(', ') : 'Sin diferencias';
  const entries = Object.entries(diff);
  if (entries.length === 0) return 'Sin diferencias';
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(' · ');
}

function ComparisonTable({
  title,
  subtitle,
  items,
  emptyText,
  badgeClass,
  showDifferences = false,
}: {
  title: string;
  subtitle: string;
  items: CompararFuentesItem[];
  emptyText: string;
  badgeClass: string;
  showDifferences?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${badgeClass}`}>
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-400">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-extrabold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Fecha</th>
                <th className="px-3 py-2">Cliente</th>
                <th className="px-3 py-2">Servicio</th>
                <th className="px-3 py-2">Prioridad</th>
                <th className="px-3 py-2">Estado</th>
                {showDifferences && <th className="px-3 py-2">Diferencias</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {items.map((item, idx) => (
                <tr key={`${item.cliente}-${item.fecha ?? 'sin-fecha'}-${idx}`} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-slate-700">
                    {item.fecha || 'Por agendar'}
                  </td>
                  <td className="px-3 py-2 font-bold text-slate-900">{item.cliente}</td>
                  <td className="px-3 py-2 text-slate-700">{item.servicio || '—'}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold text-slate-700">
                    {formatPriorityLabel(item.prioridad_nivel)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold text-slate-700">
                    {item.estado_texto || '—'}
                  </td>
                  {showDifferences && (
                    <td className="px-3 py-2 text-slate-600">{formatDifferences(item.diferencias)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CompararPantallasPanel() {
  const [data, setData] = useState<CompararFuentesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError('Conecta el proyecto a RP-TECH para comparar fuentes.');
      return;
    }
    setLoading(true);
    try {
      const res = await supabaseModuleRepository.compararFuentes('TV-SALA-01');
      setData(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo comparar las fuentes en RP-TECH');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="space-y-5">
      {/* Encabezado y botón actualizar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E6007E]/10 text-[#E6007E]">
            <GitCompareArrows className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Comparar pantallas (RP-TECH vs Manual)
            </h2>
            <p className="text-xs text-slate-500">
              Verifica qué servicios faltan registrar en RP-TECH antes de aprobar el cambio de monitor (T10).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void reload()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6007E] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#C9006E] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar comparación
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          {/* Estado global: iguales true/false */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-bold ${
              data.iguales
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {data.iguales ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>
                {data.iguales
                  ? 'Las dos fuentes coinciden completamente (iguales = true). Listo para aprobación del coordinador.'
                  : 'Todavía hay diferencias entre RP-TECH y los servicios manuales (iguales = false).'}
              </span>
            </div>
            <span className="font-mono text-[11px] opacity-80">Fecha: {data.fecha}</span>
          </div>

          {/* 4 KPIs resumen */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">En RP-TECH</span>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-900">
                {data.resumen.rptech}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">Manuales</span>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-900">
                {data.resumen.manuales}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">Faltan en RP-TECH</span>
              <p
                className={`mt-1 text-2xl font-black tabular-nums ${
                  data.resumen.faltan_en_rptech > 0 ? 'text-amber-600' : 'text-emerald-600'
                }`}
              >
                {data.resumen.faltan_en_rptech}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">Coinciden</span>
              <p className="mt-1 text-2xl font-black tabular-nums text-emerald-700">
                {data.resumen.coinciden}
                {data.resumen.con_diferencias > 0 && (
                  <span className="ml-1.5 text-xs font-bold text-amber-600">
                    ({data.resumen.con_diferencias} con dif.)
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* 3 tablas comparativas */}
          <ComparisonTable
            title="Faltan registrar en RP-TECH"
            subtitle="Servicios cargados manualmente en SIMON que aún no existen como caso en RP-TECH."
            items={data.faltan_en_rptech}
            emptyText="No falta ningún servicio por registrar en RP-TECH."
            badgeClass="bg-amber-100 text-amber-900"
          />

          <ComparisonTable
            title="Solo en RP-TECH"
            subtitle="Casos registrados en RP-TECH que no están en la tabla manual."
            items={data.solo_en_rptech}
            emptyText="No hay casos exclusivos de RP-TECH."
            badgeClass="bg-sky-100 text-sky-800"
          />

          <ComparisonTable
            title="Coinciden"
            subtitle="Servicios presentes en ambas fuentes (muestra diferencias de estado o prioridad si existen)."
            items={data.coinciden}
            emptyText="Aún no hay servicios coincidentes en ambas fuentes."
            badgeClass="bg-emerald-100 text-emerald-800"
            showDifferences
          />
        </>
      )}
    </div>
  );
}
