'use client';

import React from 'react';
import { CalendarCheck2, Clock, Wrench } from 'lucide-react';
import { RankingContributor } from '../../../domain/models';

interface RankingSlideProps {
  monthName: string;
  contributors: RankingContributor[];
}

export const RankingSlide: React.FC<RankingSlideProps> = ({ monthName, contributors }) => {
  const topThree = [...contributors]
    .sort((a, b) => b.totalPoints - a.totalPoints || a.position - b.position)
    .slice(0, 3);

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col justify-between gap-3 xl:gap-5">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto xl:gap-4">
        {/* Title subtitle row */}
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center gap-3">
            <div className="h-6 w-1.5 rounded-full bg-[#E6007E]" />
            <h2 className="text-lg font-black text-slate-900 xl:text-3xl">
              Los que destacan este mes
            </h2>
          </div>
          <span className="text-sm font-bold capitalize text-slate-500 xl:text-2xl">
            {monthName}
          </span>
        </div>

        {/* Top 3 Contributor Podium Cards */}
        {topThree.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:gap-5">
            {topThree.map((c, idx) => {
              const rank = idx + 1;
              const isFirst = rank === 1;
              const isSecond = rank === 2;

              const topBorderColor = isFirst
                ? 'border-t-[#E6007E]'
                : isSecond
                  ? 'border-t-slate-400'
                  : 'border-t-amber-600';

              const badgeBg = isFirst
                ? 'bg-amber-500 text-white'
                : isSecond
                  ? 'bg-slate-400 text-white'
                  : 'bg-amber-700 text-white';

              const total = c.breakdown.punctuality + c.breakdown.attendance + c.breakdown.services;
              const denom = total || 1;
              const punctualityWidth = (c.breakdown.punctuality / denom) * 100;
              const attendanceWidth = (c.breakdown.attendance / denom) * 100;
              const servicesWidth = (c.breakdown.services / denom) * 100;

              return (
                <div
                  key={`${rank}-${c.technicianName}`}
                  className={`flex min-w-0 flex-col justify-between rounded-b-xl border border-slate-200/80 border-t-[4px] bg-slate-50/90 p-4 shadow-sm xl:p-6 ${topBorderColor}`}
                >
                  <div>
                    {/* Header: Position badge & name */}
                    <div className="mb-2 flex items-center gap-2.5 sm:gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base font-black sm:h-9 sm:w-9 sm:text-lg ${badgeBg}`}
                      >
                        {rank}
                      </span>
                      <span className="truncate text-base font-black text-slate-900 xl:text-3xl">
                        {c.technicianName}
                      </span>
                    </div>

                    {/* Big Score Number */}
                    <div className="my-4 xl:my-5">
                      <div className="text-5xl font-black leading-none tracking-tight tabular-nums text-slate-900 xl:text-7xl">
                        {total.toLocaleString('es-ES', { useGrouping: 'always' })}
                      </div>
                      <span className="mt-1 block text-xs font-semibold text-slate-500 xl:text-base">
                        puntos
                      </span>
                    </div>

                    {/* 3-Segment Stacked Bar (Puntualidad, Asistencia, Servicios) */}
                    <div className="mb-3 flex h-7 w-full overflow-hidden rounded-md bg-slate-200/80 xl:h-9">
                      {c.breakdown.punctuality > 0 && (
                        <div
                          style={{ width: `${punctualityWidth}%` }}
                          className="flex items-center justify-center bg-[#008080] text-[11px] font-bold tabular-nums text-white xl:text-sm"
                          title={`Puntualidad: ${c.breakdown.punctuality} pts`}
                        >
                          {c.breakdown.punctuality}
                        </div>
                      )}
                      {c.breakdown.attendance > 0 && (
                        <div
                          style={{ width: `${attendanceWidth}%` }}
                          className="flex items-center justify-center bg-[#20B2AA] text-[11px] font-bold tabular-nums text-white xl:text-sm"
                          title={`Asistencia: ${c.breakdown.attendance} pts`}
                        >
                          {c.breakdown.attendance}
                        </div>
                      )}
                      {c.breakdown.services > 0 && (
                        <div
                          style={{ width: `${servicesWidth}%` }}
                          className="flex items-center justify-center bg-[#3B82F6] text-[11px] font-bold tabular-nums text-white xl:text-sm"
                          title={`Servicios: ${c.breakdown.services} pts`}
                        >
                          {c.breakdown.services}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Breakdown by criterion */}
                  <div className="space-y-2 border-t border-slate-200/80 pt-3 text-sm xl:text-lg">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-600">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#008080]" />
                        Puntualidad
                      </span>
                      <span className="font-extrabold tabular-nums text-slate-900">
                        {c.breakdown.punctuality} pts
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-600">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#20B2AA]" />
                        Asistencia
                      </span>
                      <span className="font-extrabold tabular-nums text-slate-900">
                        {c.breakdown.attendance} pts
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-600">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6]" />
                        Servicios
                      </span>
                      <span className="font-extrabold tabular-nums text-slate-900">
                        {c.breakdown.services} pts
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                      <span className="text-slate-500">Más pesa</span>
                      <span className="font-extrabold text-slate-900">{c.dominantFactor}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-8 text-center">
            <p className="text-base font-semibold text-slate-500 xl:text-2xl">
              Sin personal activo para calcular el ranking de este mes.
            </p>
          </div>
        )}
      </div>

      {/* Footer: Criteria Legend anchored at bottom */}
      <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 xl:px-5 xl:py-3.5">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-4">
          <div className="flex items-start gap-2.5 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#008080]/15 text-[#008080] xl:h-8 xl:w-8">
              <Clock className="h-4 w-4 xl:h-5 xl:w-5" />
            </span>
            <div className="min-w-0 leading-snug">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 xl:text-base">
                <span className="h-2.5 w-2.5 rounded-full bg-[#008080]" />
                Puntualidad
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-slate-600 xl:text-sm">
                A tiempo (8:45–8:50) <strong className="text-slate-900">+10</strong> · Tardanza{' '}
                <strong className="text-slate-900">+5</strong> · Falta{' '}
                <strong className="text-slate-900">0</strong>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#20B2AA]/15 text-[#0F766E] xl:h-8 xl:w-8">
              <CalendarCheck2 className="h-4 w-4 xl:h-5 xl:w-5" />
            </span>
            <div className="min-w-0 leading-snug">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 xl:text-base">
                <span className="h-2.5 w-2.5 rounded-full bg-[#20B2AA]" />
                Asistencia
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-slate-600 xl:text-sm">
                Asistió ese día (a tiempo o tarde){' '}
                <strong className="text-slate-900">+10</strong> · Ausente{' '}
                <strong className="text-slate-900">0</strong>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#2563EB] xl:h-8 xl:w-8">
              <Wrench className="h-4 w-4 xl:h-5 xl:w-5" />
            </span>
            <div className="min-w-0 leading-snug">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 xl:text-base">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6]" />
                Servicios
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-slate-600 xl:text-sm">
                Terminado sin reapertura <strong className="text-slate-900">+20</strong> · Si se
                reapertura se descuentan
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
