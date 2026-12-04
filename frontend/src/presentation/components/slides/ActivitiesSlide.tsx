'use client';

import React from 'react';
import { InternalActivitiesData, ActivityState } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { KpiCard } from '../ui/KpiCard';
import { Badge, BadgeVariant } from '../ui/Badge';

interface ActivitiesSlideProps {
  data: InternalActivitiesData;
}

const activityStateMap: Record<ActivityState, { label: string; variant: BadgeVariant }> = {
  asignada: { label: 'Asignada', variant: 'neutral' },
  en_curso: { label: 'En curso', variant: 'scheduled' },
  pausada_por_servicio: { label: 'Pausada por servicio', variant: 'waiting' },
  bloqueada: { label: 'Bloqueada', variant: 'alert' },
  lista_para_revision: { label: 'Lista para revisión', variant: 'success' },
  validada: { label: 'Validada', variant: 'success' },
};

const pageSize = 5;

export const ActivitiesSlide: React.FC<ActivitiesSlideProps> = ({ data }) => {
  const activeItems = data.activities.filter((item) => item.state !== 'validada');
  const pages = Math.max(1, Math.ceil(activeItems.length / pageSize));
  const page = useScreenPlayerStore((state) =>
    Math.min(pages - 1, Math.floor((Math.max(0, state.progressPercent) / 100) * pages)),
  );
  const visibleItems = activeItems.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-2.5 xl:gap-4">
      {/* 3 KPI Cards */}
      <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3 xl:gap-4">
        <KpiCard compact number={data.inProgressCount} label="en curso" variant="scheduled" />
        <KpiCard
          compact
          number={data.readyForReviewCount}
          label="lista para revisión"
          variant="success"
        />
        <KpiCard
          compact
          number={data.pausedByServiceCount}
          label="pausada por servicio"
          variant="waiting"
        />
      </div>

      {/* Activities Table */}
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-3 overflow-hidden">
        <div className="min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          <table className="w-full min-w-[580px] table-fixed border-collapse text-left [&_td]:px-3.5 [&_td]:py-3 [&_th]:px-3.5 [&_th]:py-2.5 xl:[&_td]:px-5 xl:[&_td]:py-4 xl:[&_th]:px-5 xl:[&_th]:py-3.5 2xl:[&_td]:py-5">
            <colgroup>
              <col className="w-[15%]" />
              <col className="w-[33%]" />
              <col className="w-[20%]" />
              <col className="w-[32%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.85rem,1.05vw,1.25rem)]">
                <th>Técnico</th>
                <th>Actividad interna</th>
                <th>Estado</th>
                <th>Siguiente paso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 leading-snug text-slate-900 text-[clamp(1rem,1.35vw,1.6rem)]">
              {visibleItems.map((item) => {
                const stateConfig = activityStateMap[item.state] || {
                  label: item.state,
                  variant: 'neutral' as BadgeVariant,
                };

                return (
                  <tr key={item.id} className="even:bg-slate-50">
                    <td className="truncate font-extrabold text-slate-900">
                      {item.technicianName}
                    </td>
                    <td className="font-bold text-slate-900">
                      <span className="line-clamp-2">{item.activityTitle}</span>
                    </td>
                    <td>
                      <Badge
                        variant={stateConfig.variant}
                        size="sm"
                        className="!rounded-lg !border-0 !px-2.5 !py-1.5 !leading-tight !text-[clamp(0.85rem,1.1vw,1.3rem)]"
                      >
                        {stateConfig.label}
                      </Badge>
                    </td>
                    <td className="font-medium text-slate-700">
                      <span className="line-clamp-2">{item.nextStep}</span>
                    </td>
                  </tr>
                );
              })}
              {visibleItems.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center font-semibold text-slate-600">
                    No hay actividades pendientes en curso.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Banner for Available Activity */}
        <div className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-pink-200/80 border-l-4 border-l-[#E6007E] bg-white px-4 py-2.5 shadow-sm text-[clamp(0.95rem,1.2vw,1.45rem)] xl:px-5 xl:py-3">
          <p className="min-w-0 truncate">
            <span className="font-extrabold text-[#E6007E]">Disponible para tomar:</span>{' '}
            <span className="font-bold text-slate-900">{data.availableToTake.title}</span>{' '}
            <span className="text-slate-600">· {data.availableToTake.requirement}</span>
          </p>
          {pages > 1 && (
            <span className="shrink-0 font-bold tabular-nums text-slate-800">
              Página {page + 1}/{pages}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
