'use client';

import React from 'react';
import { Target, Wrench } from 'lucide-react';
import type { VistaPuntualidadDiaResponse } from '../../../domain/models/sprint2';

export function PunctualityTeamsSlide({ data }: { data: VistaPuntualidadDiaResponse }) {
  const { equipos, meta } = data;
  const techTeam = equipos.find((e) => e.equipo === 'tecnico');
  const restTeam = equipos.find((e) => e.equipo === 'resto');

  const rows = [
    { label: 'Técnicos', stat: techTeam, color: 'bg-emerald-500' },
    { label: 'Resto del personal', stat: restTeam, color: 'bg-sky-500' },
  ];

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden lg:gap-4 xl:gap-5">
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 lg:p-6 xl:p-8">
        <div className="mb-4 flex items-center gap-2 lg:mb-6">
          <span className="h-6 w-1.5 rounded-full bg-[#E6007E] xl:h-8" />
          <h2 className="text-xl font-extrabold text-slate-900 lg:text-2xl xl:text-4xl">
            Comparación por equipo
          </h2>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-8 xl:gap-12">
          {rows.map(({ label, stat, color }) => {
            const pct = stat?.porcentaje ?? null;
            return (
              <div key={label} className="space-y-3 xl:space-y-4">
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-lg font-extrabold text-slate-900 lg:text-2xl xl:text-4xl">
                      {label}
                    </p>
                    <p className="text-sm font-semibold text-slate-600 lg:text-base xl:text-2xl">
                      {stat
                        ? `${stat.a_tiempo} a tiempo de ${stat.ingresos} ingresos`
                        : 'Sin datos'}
                    </p>
                  </div>
                  <span className="shrink-0 text-4xl font-black tabular-nums text-slate-900 lg:text-5xl xl:text-7xl">
                    {pct !== null ? `${pct}%` : '—'}
                  </span>
                </div>
                <div className="h-5 overflow-hidden rounded-full bg-slate-200/80 lg:h-6 xl:h-8">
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

      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-100/90 px-4 py-2.5 xl:px-5 xl:py-3">
        <div className="flex items-center gap-2.5">
          <Target className="h-5 w-5 shrink-0 text-amber-800 xl:h-6 xl:w-6" />
          <span className="text-sm font-extrabold text-slate-900 lg:text-base xl:text-2xl">
            {meta}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 xl:text-lg">
          <Wrench className="h-4 w-4 text-emerald-600 xl:h-5 xl:w-5" />
          <span className="font-bold text-slate-900">Equipo técnico vs. resto del personal</span>
        </div>
      </div>
    </section>
  );
}
