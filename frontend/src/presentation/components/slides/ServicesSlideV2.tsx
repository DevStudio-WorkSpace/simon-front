'use client';

import React, { Fragment, useEffect } from 'react';
import { MapPin, Monitor, Wrench } from 'lucide-react';
import type {
  SimonAtencionModalidad,
  SimonServicioEstado,
  VistaProgramacionResponse,
} from '../../../domain/models/sprint2';
import {
  cleanClientName,
  limaTodayKey,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const PAGE_SIZE = 9;

const PILL_BASE =
  'inline-flex w-[7.5em] max-w-full items-center justify-center whitespace-nowrap rounded-lg px-2 py-1 font-extrabold leading-tight text-[clamp(0.72rem,1.15vw,1.4rem)]';

function plural(n: number, singular: string, pluralForm: string) {
  return n === 1 ? singular : pluralForm;
}

function ModalityIcon({ atencion }: { atencion: SimonAtencionModalidad }) {
  const cls = 'h-4 w-4 shrink-0 text-slate-500 xl:h-6 xl:w-6';
  if (atencion === 'remoto') return <Monitor className={cls} aria-label="Remoto" />;
  if (atencion === 'local') return <Wrench className={cls} aria-label="Taller" />;
  return <MapPin className={cls} aria-label="Visita" />;
}

function StatePill({ estado, motivo }: { estado: SimonServicioEstado; motivo: string | null }) {
  switch (estado) {
    case 'atendiendo':
      return <span className={`${PILL_BASE} bg-blue-100 text-blue-700`}>En atención</span>;
    case 'programado':
      return <span className={`${PILL_BASE} bg-slate-200/90 text-slate-800`}>Programado</span>;
    case 'en_espera':
      return (
        <span className={`${PILL_BASE} bg-amber-100 text-amber-900`} title={motivo ?? undefined}>
          En espera
        </span>
      );
    case 'sin_tecnico':
      return <span className={`${PILL_BASE} bg-purple-100 text-purple-700`}>Sin técnico</span>;
    case 'terminado':
      return <span className={`${PILL_BASE} bg-emerald-100 text-emerald-700`}>Finalizado</span>;
  }
}

function KpiCard({
  value,
  label,
  cardClass,
  valueClass,
  labelClass,
}: {
  value: number;
  label: string;
  cardClass: string;
  valueClass: string;
  labelClass: string;
}) {
  return (
    <div
      className={`flex items-center justify-center gap-3 rounded-2xl border px-4 py-2 shadow-sm xl:gap-5 2xl:py-4 ${cardClass}`}
    >
      <span
        className={`font-extrabold leading-none tabular-nums text-[clamp(2.25rem,4.2vw,5.25rem)] ${valueClass}`}
      >
        {value}
      </span>
      <span
        className={`font-bold leading-tight tracking-tight text-[clamp(1rem,1.75vw,2.25rem)] ${labelClass}`}
      >
        {label}
      </span>
    </div>
  );
}

export function ServicesSlideV2({
  data,
  esEjemplo = false,
}: {
  data: VistaProgramacionResponse;
  /** Muestra "Datos de ejemplo" en el pie cuando los datos no vienen de Supabase. */
  esEjemplo?: boolean;
}) {
  const pageIndex = useScreenPlayerStore((s) => s.pageIndex);
  const setServicesPages = useScreenPlayerStore((s) => s.setServicesPages);
  const today = limaTodayKey();
  // Hoy primero; los de otros días (mañana y después) van al final, en su orden.
  const ordered = [...data.servicios].sort(
    (a, b) => Number(a.fecha > today) - Number(b.fecha > today),
  );
  const totalPages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  useEffect(() => {
    setServicesPages(totalPages);
  }, [totalPages, setServicesPages]);
  const currentPage = Math.min(totalPages, pageIndex + 1);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = ordered.slice(startIdx, startIdx + PAGE_SIZE);
  const shownUpTo = startIdx + pageItems.length;
  const onlyToday = ordered.every((s) => s.fecha <= today);

  const { indicadores } = data;

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-3 xl:gap-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 xl:gap-4">
        <KpiCard
          value={indicadores.servicios_hoy}
          label={plural(indicadores.servicios_hoy, 'servicio hoy', 'servicios hoy')}
          cardClass="border-slate-200/80 bg-gradient-to-br from-slate-100 to-blue-50"
          valueClass="text-slate-950"
          labelClass="text-slate-900"
        />
        <KpiCard
          value={indicadores.urgentes}
          label={plural(indicadores.urgentes, 'urgente', 'urgentes')}
          cardClass="border-red-100 bg-gradient-to-br from-red-100/80 to-rose-50"
          valueClass="text-red-600"
          labelClass="text-red-600"
        />
        <KpiCard
          value={indicadores.atendiendo}
          label="en atención"
          cardClass="border-blue-100 bg-gradient-to-br from-blue-100/80 to-sky-50"
          valueClass="text-blue-700"
          labelClass="text-blue-700"
        />
        <KpiCard
          value={indicadores.sin_tecnico}
          label="sin técnico"
          cardClass="border-purple-100 bg-gradient-to-br from-purple-100/80 to-fuchsia-50"
          valueClass="text-purple-700"
          labelClass="text-purple-700"
        />
      </div>

      {/* Main Table */}
      <div className="flex min-h-0 flex-1 flex-col overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {pageItems.length > 0 ? (
          <table className="w-full flex-1 min-w-[660px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[8%]" />
              <col className="w-[21%]" />
              <col className="w-[22%]" />
              <col className="w-[13%]" />
              <col className="w-[9%]" />
              <col className="w-[12%]" />
              <col className="w-[15%]" />
            </colgroup>
            <thead>
              <tr className="border-b-2 border-blue-100 bg-white font-extrabold text-slate-900 text-[clamp(0.8rem,1.35vw,1.65rem)]">
                <th className="px-4 py-2.5 xl:py-3.5">N°</th>
                <th className="px-2 py-2.5 pl-8 xl:py-3.5 xl:pl-12">Cliente</th>
                <th className="px-2 py-2.5 xl:py-3.5">Servicio</th>
                <th className="px-2 py-2.5 text-center xl:py-3.5">Técnico</th>
                <th className="px-2 py-2.5 text-center xl:py-3.5">Hora</th>
                <th className="px-2 py-2.5 text-center xl:py-3.5">Prioridad</th>
                <th className="px-3 py-2.5 text-center xl:py-3.5">Estado</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item, idx) => {
                const prevItem = ordered[startIdx + idx - 1];
                const startsTomorrow = item.fecha > today && (!prevItem || prevItem.fecha <= today);
                const serviceLabel = item.maquina
                  ? `${item.servicio} (${item.maquina})`
                  : item.servicio;

                return (
                  <Fragment key={`${item.n}-${item.cliente}-${item.fecha}`}>
                    {startsTomorrow && (
                      <tr className="bg-blue-100/70">
                        <td
                          colSpan={7}
                          className="px-4 py-1.5 text-left font-extrabold leading-none tracking-wide text-blue-800 text-[clamp(0.85rem,1.1vw,1.35rem)]"
                        >
                          MAÑANA
                        </td>
                      </tr>
                    )}
                    <tr className="border-t border-slate-100 leading-tight even:bg-blue-50/60 text-[clamp(0.8rem,1.4vw,1.7rem)]">
                      <td className="whitespace-nowrap px-4 py-2 font-medium tabular-nums text-slate-900 xl:py-2.5">
                        #{String(item.n).padStart(4, '0')}
                      </td>
                      <td className="px-2 py-2 xl:py-2.5">
                        <div className="flex min-w-0 items-center gap-2 xl:gap-3">
                          <ModalityIcon atencion={item.atencion} />
                          <span className="truncate font-medium text-slate-800">
                            {cleanClientName(item.cliente)}
                          </span>
                        </div>
                      </td>
                      <td className="truncate px-2 py-2 font-medium text-slate-800 xl:py-2.5">
                        {serviceLabel}
                      </td>
                      <td className="px-2 py-2 text-center xl:py-2.5">
                        {item.tecnico ? (
                          <span className="font-extrabold text-slate-900">{item.tecnico}</span>
                        ) : (
                          <span className={`${PILL_BASE} bg-purple-100 text-purple-700`}>
                            Sin asignar
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-center font-medium tabular-nums text-slate-800 xl:py-2.5">
                        {item.hora ?? '—'}
                      </td>
                      <td className="px-2 py-2 text-center xl:py-2.5">
                        {item.prioridad === 'urgente' ? (
                          <span className={`${PILL_BASE} bg-red-100 text-red-600`}>Urgente</span>
                        ) : (
                          <span className="font-medium text-slate-800">Normal</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center xl:py-2.5">
                        <StatePill estado={item.estado} motivo={item.motivo_espera} />
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full min-h-[260px] items-center justify-center p-8 text-center">
            <p className="text-lg font-semibold text-slate-500 xl:text-2xl">
              No hay servicios programados o pendientes para mostrar hoy.
            </p>
          </div>
        )}
      </div>

      {/* Footer: leyenda · datos de ejemplo · urgente · conteo */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-2 pt-2.5 font-medium text-slate-700 text-[clamp(0.75rem,1.2vw,1.45rem)] xl:pt-3">
        <div className="flex flex-wrap items-center gap-3 xl:gap-4">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-600 xl:h-6 xl:w-6" /> Visita
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="h-4 w-4 text-slate-600 xl:h-6 xl:w-6" /> Remoto
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-slate-600 xl:h-6 xl:w-6" /> Taller
          </span>
        </div>

        {esEjemplo && <span className="italic text-slate-700">Datos de ejemplo</span>}

        <div className="flex flex-wrap items-center gap-3 xl:gap-4">
          <span className="italic text-red-600">Urgente = máquina parada</span>
          <span className="text-slate-300">|</span>
          <span className="tabular-nums text-slate-900">
            {totalPages > 1 && `Página ${currentPage}/${totalPages} · `}
            {shownUpTo} de {ordered.length} servicios{onlyToday ? ' de hoy' : ''}
          </span>
        </div>
      </div>
    </section>
  );
}
