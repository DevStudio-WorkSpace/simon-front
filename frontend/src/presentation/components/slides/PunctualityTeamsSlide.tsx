'use client';

import React from 'react';
import { BarChart3, Target, Wrench } from 'lucide-react';
import type { VistaPuntualidadDiaResponse } from '../../../domain/models/sprint2';

export function PunctualityTeamsSlide({ data }: { data: VistaPuntualidadDiaResponse }) {
  const { equipos, semana, meta } = data;
  const techTeam = equipos.find((e) => e.equipo === 'tecnico');
  const restTeam = equipos.find((e) => e.equipo === 'resto');

  const rows = [
    { label: 'Técnicos', stat: techTeam, color: 'bg-emerald-500' },
    { label: 'Resto del personal', stat: restTeam, color: 'bg-sky-500' },
  ];

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden lg:gap-4 xl:gap-5">
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden lg:grid-cols-2 lg:gap-4 xl:gap-5">
        <div className="flex min-h-0 flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 lg:p-5 xl:p-7">
          <div className="mb-4 flex items-center gap-2 lg:mb-5">
            <span className="h-6 w-1.5 rounded-full bg-[#E6007E] xl:h-8" />
            <h2 className="text-xl font-extrabold text-slate-900 lg:text-2xl xl:text-4xl">
              Comparación por equipo
            </h2>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-6 xl:gap-8">
            {rows.map(({ label, stat, color }) => {
              const pct = stat?.porcentaje ?? null;
              return (
                <div key={label} className="space-y-2 xl:space-y-3">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-extrabold text-slate-900 lg:text-xl xl:text-3xl">{label}</p>
                      <p className="text-sm font-semibold text-slate-600 lg:text-base xl:text-xl">
                        {stat ? `${stat.a_tiempo} a tiempo de ${stat.ingresos} ingresos` : 'Sin datos'}
                      </p>
                    </div>
                    <span className="shrink-0 text-3xl font-black tabular-nums text-slate-900 lg:text-4xl xl:text-6xl">
                      {pct !== null ? `${pct}%` : '—'}
                    </span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-slate-200/80 lg:h-5 xl:h-7">
                    {pct !== null && (
                      <div
                        className={`h-full rounded-full ${color}`}
                        style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-0 flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 lg:p-5 xl:p-7">
          <div className="mb-4 flex items-center justify-between gap-3 lg:mb-5">
            <div className="flex items-center gap-2">
              <span className="h-6 w-1.5 rounded-full bg-[#E6007E] xl:h-8" />
              <h2 className="text-xl font-extrabold text-slate-900 lg:text-2xl xl:text-4xl">
                Semana en curso
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-1 text-sm font-extrabold text-emerald-800 tabular-nums lg:text-base xl:text-xl">
              <BarChart3 className="h-4 w-4 xl:h-5 xl:w-5" />
              Promedio: {semana.promedio !== null ? `${semana.promedio}%` : '—'}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-3 xl:gap-4">
            {semana.dias.map((d) => {
              const hasVal = d.porcentaje !== null;
              const pct = d.porcentaje ?? 0;
              const barColor = pct >= 85 ? 'bg-emerald-500' : pct >= 70 ? 'bg-amber-500' : 'bg-red-500';
              const day = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][new Date(`${d.fecha}T00:00:00Z`).getUTCDay()] ?? d.fecha;
              return (
                <div key={d.fecha} className="flex items-center gap-3">
                  <span className="w-10 shrink-0 text-sm font-extrabold text-slate-700 lg:text-base xl:text-2xl">{day}</span>
                  <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-slate-200/80 lg:h-5 xl:h-7">
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-slate-300/80" />
                    {hasVal && <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} />}
                  </div>
                  <span className="w-14 shrink-0 text-right text-sm font-extrabold tabular-nums text-slate-800 lg:text-base xl:text-2xl">
                    {hasVal ? `${pct}%` : '—'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-100/90 px-4 py-2.5 xl:mt-5 xl:px-5 xl:py-3">
            <Target className="h-5 w-5 shrink-0 text-amber-800 xl:h-6 xl:w-6" />
            <span className="text-sm font-extrabold text-slate-900 lg:text-base xl:text-2xl">{meta}</span>
          </div>
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-2 px-1 text-xs font-semibold text-slate-700 xl:text-lg">
        <Wrench className="h-4 w-4 text-emerald-600 xl:h-5 xl:w-5" />
        <span className="font-bold text-slate-900">Equipo técnico vs. resto del personal</span>
        <span className="text-slate-400">·</span>
        <span>Semana en curso (Lun–Sáb)</span>
      </div>
    </section>
  );
}
