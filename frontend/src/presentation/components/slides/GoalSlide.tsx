'use client';

import React from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { MonthlyGoalData, MonthlyGoalStatus } from '../../../domain/models';
import {
  computeDaysRemaining,
  computeMonthlyGoal,
  getCurrentMonthYear,
  resolveGoalItems,
} from '../../../lib/goalStorage';

const milestoneColors = {
  bronce: 'text-amber-800',
  plata: 'text-slate-600',
  oro: 'text-amber-700',
  meta: 'text-emerald-800',
};

const STATUS_BADGE: Record<
  MonthlyGoalStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  iniciado: {
    label: 'Iniciado',
    className: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
    icon: PlayCircle,
  },
  en_progreso: {
    label: 'En progreso',
    className: 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200',
    icon: TrendingUp,
  },
  finalizado: {
    label: 'Finalizado',
    className: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
    icon: CheckCircle2,
  },
  pausado: {
    label: 'Pausado',
    className: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    icon: PauseCircle,
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    icon: XCircle,
  },
};

export function GoalSlide({ data }: { data: MonthlyGoalData }) {
  const current = getCurrentMonthYear();
  const periodLabel = `${current.monthName.charAt(0).toUpperCase()}${current.monthName.slice(1)} ${current.year}`;
  const allItems = resolveGoalItems(data);
  const visibleItems = allItems.filter((item) => item.visible);

  if (visibleItems.length === 0) {
    return (
      <section className="flex min-h-0 w-full flex-1 flex-col items-center justify-center p-8 text-center">
        <p className="text-lg font-semibold text-slate-500 xl:text-2xl">
          No hay metas seleccionadas para mostrar en {periodLabel}.
        </p>
      </section>
    );
  }

  const isSingle = visibleItems.length === 1;

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col justify-between gap-4">
      <div
        className={
          isSingle
            ? 'flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-2 text-center'
            : `grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto ${
                visibleItems.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
              }`
        }
      >
        {visibleItems.map((item) => {
          const computed = computeMonthlyGoal(item.progressPercentage, current.monthName);
          const progress = computed.progressPercentage;
          const statusMeta = STATUS_BADGE[item.status] ?? STATUS_BADGE.iniciado;
          const StatusIcon = statusMeta.icon;
          const daysLeft = computeDaysRemaining(item.deadlineDate);

          return (
            <article
              key={item.id}
              className={
                isSingle
                  ? 'flex w-full max-w-6xl flex-col items-center justify-center gap-3 text-center'
                  : 'flex min-h-0 flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-center shadow-sm xl:p-6'
              }
            >
              {/* Status + Days Remaining pills */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold xl:text-lg ${statusMeta.className}`}
                >
                  <StatusIcon className="h-4 w-4 xl:h-5 xl:w-5" />
                  {statusMeta.label}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200 xl:text-lg">
                  <Clock className="h-4 w-4 text-amber-600 xl:h-5 xl:w-5" />
                  {daysLeft === 1 ? '1 día restante' : `${daysLeft} días restantes`}
                </span>
              </div>

              <h2
                className={
                  isSingle
                    ? 'text-2xl font-extrabold text-slate-900 xl:text-4xl'
                    : 'text-xl font-extrabold text-slate-900 xl:text-3xl'
                }
              >
                {item.title}
              </h2>

              {item.imageDataUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.imageDataUrl}
                  alt={item.title}
                  className={
                    isSingle
                      ? 'max-h-48 w-auto rounded-xl border border-slate-200 object-contain shadow-sm xl:max-h-60'
                      : 'max-h-32 w-auto rounded-xl border border-slate-200 object-contain shadow-sm xl:max-h-40'
                  }
                />
              )}

              <strong
                className={
                  isSingle
                    ? 'my-1 text-7xl font-black leading-none tracking-tight tabular-nums text-slate-900 md:text-[108px] xl:text-[136px]'
                    : 'text-5xl font-black leading-none tracking-tight tabular-nums text-slate-900 xl:text-7xl'
                }
              >
                {progress}%
              </strong>

              <div className="space-y-1">
                <p className="mx-auto w-fit rounded-md bg-emerald-50 px-4 py-1 text-sm font-semibold text-emerald-800 xl:text-xl">
                  {computed.currentMilestone}
                </p>
                <p className="text-sm text-slate-600 xl:text-xl">{computed.nextMilestone}</p>
              </div>

              {/* Milestone Progress Bar */}
              <div className="relative mt-6 mb-7 w-[92%] rounded-full bg-slate-200">
                <div
                  className="h-3.5 rounded-full bg-[#E6007E] transition-all xl:h-4"
                  style={{ width: `${progress}%` }}
                />
                {computed.milestones.map((milestone) => (
                  <div
                    key={milestone.level}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ${milestoneColors[milestone.level]}`}
                    style={{ left: `${milestone.percentage}%` }}
                  >
                    <span
                      className="grid h-4 w-4 place-items-center rounded-full border border-current xl:h-6 xl:w-6"
                      aria-label={milestone.reached ? 'Alcanzado' : 'Pendiente'}
                    >
                      {milestone.reached ? (
                        <Check className="h-3 w-3 xl:h-4 xl:w-4" />
                      ) : (
                        <span className="h-1 w-1 rounded-full bg-current" />
                      )}
                    </span>
                    <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold xl:text-base">
                      {milestone.label}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Footer anchored at bottom */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-2 pt-2 text-xs font-semibold text-slate-600 xl:text-base">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-[#E6007E]" />
          <span>Periodo: {periodLabel}</span>
        </span>
        <span className="tabular-nums text-slate-700">
          {visibleItems.length === 1
            ? '1 meta activa'
            : `${visibleItems.length} metas activas`}
        </span>
      </div>
    </section>
  );
}
