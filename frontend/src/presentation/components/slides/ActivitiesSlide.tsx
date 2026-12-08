'use client';

import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { InternalActivitiesData, ActivityState } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { KpiCard } from '../ui/KpiCard';
import { Badge, BadgeVariant } from '../ui/Badge';

const PAGE_SIZE = 12;

interface ActivitiesSlideProps {
  data: InternalActivitiesData;
}

const activityStateMap: Record<ActivityState, { label: string; variant: BadgeVariant }> = {
  iniciado: { label: 'Iniciado', variant: 'neutral' },
  asignada: { label: 'Asignada', variant: 'neutral' },
  en_curso: { label: 'En curso', variant: 'scheduled' },
  pausada_por_servicio: { label: 'Pausado por servicio', variant: 'waiting' },
  bloqueada: { label: 'Bloqueada', variant: 'alert' },
  lista_para_revision: { label: 'Lista para revisión', variant: 'success' },
  cancelado: { label: 'Cancelado', variant: 'alert' },
  validada: { label: 'Validada', variant: 'success' },
};

export const ActivitiesSlide: React.FC<ActivitiesSlideProps> = ({ data }) => {
  const pageIndex = useScreenPlayerStore((s) => s.pageIndex);
  const setServicesPages = useScreenPlayerStore((s) => s.setServicesPages);
  const setPageIndex = useScreenPlayerStore((s) => s.setPageIndex);

  const visibleActivities = data.activities.filter((item) => item.state !== 'validada');
  const totalItems = visibleActivities.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  useEffect(() => {
    setServicesPages(totalPages);
  }, [totalPages, setServicesPages]);

  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const currentPage = safePageIndex + 1;
  const startIdx = safePageIndex * PAGE_SIZE;
  const pageItems = visibleActivities.slice(startIdx, startIdx + PAGE_SIZE);
  const rangeStart = pageItems.length > 0 ? startIdx + 1 : 0;
  const rangeEnd = startIdx + pageItems.length;

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-2.5 xl:gap-4">
      {/* Subtitle / Header row */}
      <div className="shrink-0 pb-1">
        <h2 className="text-lg font-black text-slate-900 xl:text-3xl">
          Qué avanzar cuando estás disponible
        </h2>
        <span className="text-xs text-slate-600 xl:text-base">
          Coordinación organiza, cada técnico registra su avance
        </span>
      </div>

      {/* 3 KPI Cards */}
      <div className="shrink-0 grid grid-cols-1 gap-2 sm:grid-cols-3 xl:gap-4">
        <KpiCard compact number={data.inProgressCount} label="en curso" variant="scheduled" />
        <KpiCard
          compact
          number={data.pausedByServiceCount}
          label="pausado por servicio"
          variant="waiting"
        />
        <KpiCard
          compact
          number={data.readyForReviewCount}
          label="lista para revisión"
          variant="success"
        />
      </div>

      {/* Activities Table */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto rounded-xl border border-slate-200 bg-white p-2 xl:p-3">
        {pageItems.length > 0 ? (
          <table className="w-full min-w-[580px] table-fixed border-separate border-spacing-y-1 text-left [&_td]:px-2 [&_th]:px-2 xl:[&_td]:px-4 xl:[&_th]:px-4">
            <colgroup>
              <col className="w-[15%]" />
              <col className="w-[31%]" />
              <col className="w-[22%]" />
              <col className="w-[32%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 xl:text-lg">
                <th className="py-2">Técnico</th>
                <th className="py-2">Actividad interna</th>
                <th className="py-2">Estado</th>
                <th className="py-2">Siguiente paso</th>
              </tr>
            </thead>
            <tbody className="text-sm leading-tight text-slate-800 xl:text-lg">
              {pageItems.map((item) => {
                const stateConfig = activityStateMap[item.state] || {
                  label: item.state,
                  variant: 'neutral' as BadgeVariant,
                };

                return (
                  <tr
                    key={item.id}
                    className="h-[clamp(2.4rem,4.8vh,3.4rem)] bg-slate-100/80"
                  >
                    <td className="font-black text-slate-900 truncate">{item.technicianName}</td>
                    <td className="font-semibold text-slate-800 truncate">{item.activityTitle}</td>
                    <td>
                      <Badge
                        variant={stateConfig.variant}
                        size="sm"
                        className="!border-0 !bg-transparent !px-0 !leading-tight"
                      >
                        {stateConfig.label}
                      </Badge>
                    </td>
                    <td className="font-medium text-slate-600 truncate">{item.nextStep}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center">
            <p className="text-base font-semibold text-slate-500 xl:text-2xl">
              No hay actividades internas pendientes.
            </p>
          </div>
        )}
      </div>

      {/* Footer anchored at bottom with available banner + pagination */}
      <div className="shrink-0 space-y-2">
        {data.availableToTake?.title && (
          <div className="rounded-md bg-pink-50 px-3 py-2 text-sm xl:px-4 xl:py-2.5 xl:text-xl">
            <span className="font-extrabold text-[#E6007E]">Disponible para tomar:</span>{' '}
            <span className="font-semibold text-slate-800">{data.availableToTake.title}</span>{' '}
            {data.availableToTake.requirement && (
              <span className="text-slate-500">· {data.availableToTake.requirement}</span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-2 pt-2 font-medium text-slate-700 text-[clamp(0.74rem,1.1vw,1.35rem)]">
          <span>La bitácora detallada se consulta en el sistema.</span>

          <div className="flex flex-wrap items-center gap-3 xl:gap-4">
            {totalPages > 1 && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPageIndex(safePageIndex - 1)}
                  disabled={safePageIndex <= 0}
                  aria-label="Página anterior"
                  className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-bold tabular-nums text-slate-900">
                  Página {currentPage}/{totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPageIndex(safePageIndex + 1)}
                  disabled={safePageIndex >= totalPages - 1}
                  aria-label="Página siguiente"
                  className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="text-slate-300">·</span>
              </div>
            )}
            <span className="tabular-nums text-slate-900">
              {totalPages > 1
                ? `${rangeStart}–${rangeEnd} de ${totalItems} actividades`
                : `${totalItems} de ${totalItems} actividades`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
