'use client';

import React from 'react';
import { Award, TrendingUp, Trophy } from 'lucide-react';
import { RankingContributor } from '../../../domain/models';

interface RankingSlideProps {
  monthName: string;
  contributors: RankingContributor[];
}

const CATEGORIES = [
  { key: 'punctuality', label: 'Puntualidad', barClass: 'bg-teal-600', dotClass: 'bg-teal-600' },
  {
    key: 'attendance',
    label: 'Asistencia',
    barClass: 'bg-emerald-500',
    dotClass: 'bg-emerald-500',
  },
  { key: 'training', label: 'Capacitación', barClass: 'bg-blue-600', dotClass: 'bg-blue-600' },
  { key: 'services', label: 'Servicios', barClass: 'bg-sky-400', dotClass: 'bg-sky-400' },
] as const;

export const RankingSlide: React.FC<RankingSlideProps> = ({ contributors }) => {
  const podium = [...contributors].sort((a, b) => a.position - b.position).slice(0, 3);

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col justify-between gap-2.5 overflow-hidden 2xl:gap-4">
      {/* Podium Grid: on md+ displays 2nd | 1st (elevated center) | 3rd */}
      <div className="grid min-h-0 flex-1 grid-cols-1 items-end gap-3 overflow-hidden py-0.5 md:grid-cols-3 xl:gap-5">
        {podium.map((c) => {
          const isFirst = c.position === 1;
          const isSecond = c.position === 2;

          const podiumOrder = isFirst
            ? 'md:order-2 md:h-full'
            : isSecond
              ? 'md:order-1 md:h-[94%]'
              : 'md:order-3 md:h-[88%]';

          const cardChrome = isFirst
            ? 'border-pink-200 ring-1 ring-[#E6007E]/20 shadow-md'
            : 'border-slate-200/90 shadow-sm';

          const topAccent = isFirst
            ? 'bg-gradient-to-r from-[#E6007E] via-[#f02696] to-[#ff5cb4]'
            : isSecond
              ? 'bg-slate-400'
              : 'bg-amber-600';

          const badgeBg = isFirst
            ? 'bg-gradient-to-br from-[#E6007E] to-amber-500 text-white shadow-sm'
            : isSecond
              ? 'bg-slate-500 text-white'
              : 'bg-amber-700 text-white';

          const placeLabel = isFirst ? '1.º · Líder' : isSecond ? '2.º lugar' : '3.º lugar';
          const total = c.totalPoints || 1;

          return (
            <div
              key={c.position}
              className={`relative flex min-h-0 min-w-0 flex-col justify-between overflow-hidden rounded-2xl border bg-white px-4 py-3 2xl:p-6 ${podiumOrder} ${cardChrome}`}
            >
              {/* Top accent bar */}
              <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 ${topAccent}`} />

              {/* Subtle glow for 1st place */}
              {isFirst && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-[#E6007E]/[0.07] blur-2xl"
                />
              )}

              {/* Header: position medal + name + badge */}
              <div className="relative flex shrink-0 items-center justify-between gap-2 pt-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-black text-[clamp(1.1rem,1.5vw,1.8rem)] xl:h-12 xl:w-12 2xl:h-14 2xl:w-14 ${badgeBg}`}
                  >
                    {c.position}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate font-black leading-tight text-slate-900 text-[clamp(1.25rem,2.1vw,2.5rem)]">
                      {c.technicianName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wide text-[clamp(0.8rem,1.1vw,1.3rem)] ${
                        isFirst ? 'text-[#E6007E]' : 'text-slate-600'
                      }`}
                    >
                      {isFirst ? (
                        <Trophy className="h-4 w-4 xl:h-5 xl:w-5" aria-hidden="true" />
                      ) : (
                        <Award className="h-4 w-4 xl:h-5 xl:w-5" aria-hidden="true" />
                      )}
                      {placeLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Hero score + growth pill */}
              <div className="relative my-1.5 flex shrink-0 flex-wrap items-end justify-between gap-2 border-b border-slate-100 pb-2.5 2xl:my-3 2xl:pb-4">
                <div className="flex items-baseline gap-2">
                  <strong className="font-black leading-none tracking-tight tabular-nums text-slate-900 text-[clamp(2.35rem,6vh,5rem)]">
                    {c.totalPoints.toLocaleString('es-ES', { useGrouping: 'always' })}
                  </strong>
                  <span className="font-bold text-slate-600 text-[clamp(0.95rem,1.3vw,1.55rem)]">
                    pts
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 font-extrabold text-emerald-700 text-[clamp(0.9rem,1.25vw,1.5rem)]">
                  <TrendingUp className="h-4 w-4 shrink-0 xl:h-5 xl:w-5" aria-hidden="true" />+
                  {c.growthHighlight.gain} {c.growthHighlight.factor}
                </span>
              </div>

              {/* Stacked bar with segment numbers */}
              <div className="relative my-2 flex h-11 w-full overflow-hidden rounded-xl bg-slate-100 xl:h-14 2xl:h-16">
                {CATEGORIES.map((cat) => {
                  const value = c.breakdown[cat.key];
                  const width = (value / total) * 100;
                  return (
                    <div
                      key={cat.key}
                      style={{ width: `${width}%` }}
                      className={`flex items-center justify-center font-extrabold tabular-nums text-white text-[clamp(0.95rem,1.35vw,1.65rem)] ${cat.barClass}`}
                      title={`${cat.label}: ${value}`}
                    >
                      {value}
                    </div>
                  );
                })}
              </div>

              {/* Bottom summary: Actitud/Aptitud + Fuerte */}
              <div className="relative mt-2 flex shrink-0 flex-col gap-2 border-t border-slate-100 pt-3 text-[clamp(0.95rem,1.35vw,1.65rem)] 2xl:pt-4">
                <div className="flex items-center justify-between gap-2 text-slate-700">
                  <span className="font-semibold">Actitud · Aptitud</span>
                  <span className="font-mono font-black text-slate-900">
                    {c.attitudeSubtotal} · {c.aptitudeSubtotal}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-slate-700">
                  <span className="font-semibold">Fuerte del mes</span>
                  <strong className="truncate font-black text-slate-900">{c.dominantFactor}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Single clean color legend */}
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-10 gap-y-2 rounded-xl border border-slate-200/90 bg-white px-6 py-3 shadow-sm text-[clamp(1.05rem,1.45vw,1.75rem)] xl:py-3.5">
        {CATEGORIES.map((cat) => (
          <span
            key={cat.key}
            className="inline-flex items-center gap-3 font-extrabold text-slate-900"
          >
            <span className={`h-4 w-4 rounded-full xl:h-5 xl:w-5 ${cat.dotClass}`} />
            {cat.label}
          </span>
        ))}
      </div>
    </div>
  );
};
