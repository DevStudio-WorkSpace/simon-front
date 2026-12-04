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

function ModalityIcon({ atencion }: { atencion: SimonAtencionModalidad }) {
  const cls = 'h-4 w-4 shrink-0 text-slate-500 xl:h-6 xl:w-6';
  if (atencion === 'remoto') return <Monitor className={cls} aria-label="Remoto" />;
  if (atencion === 'local') return <Wrench className={cls} aria-label="Taller" />;
  return <MapPin className={cls} aria-label="Visita" />;
}

function StatePill({ estado, motivo }: { estado: SimonServicioEstado; motivo: string | null }) {
  switch (estado) {
    case 'atendiendo':
      return (
        <span className="inline-flex items-center rounded-lg bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-800 xl:text-lg">
          Atendiendo
        </span>
      );
    case 'programado':
      return (
        <span className="inline-flex items-center rounded-lg bg-slate-200/80 px-2.5 py-1 text-xs font-bold text-slate-800 xl:text-lg">
          Programado
        </span>
      );
    case 'en_espera':
      return (
        <span className="inline-flex items-center rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 xl:text-lg">
          {motivo ? `En espera · ${motivo}` : 'En espera'}
        </span>
      );
    case 'sin_tecnico':
      return (
        <span className="inline-flex items-center rounded-lg bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-800 xl:text-lg">
          Sin técnico
        </span>
      );
    case 'terminado':
      return (
        <span className="inline-flex items-center rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 xl:text-lg">
          Terminado
        </span>
      );
  }
}

export function ServicesSlideV2({ data }: { data: VistaProgramacionResponse }) {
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

  const { indicadores } = data;

  return (
    <section className="flex h-full w-full flex-col gap-3 xl:gap-4">
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 xl:gap-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-100/90 px-4 py-2.5 xl:px-5 xl:py-3.5">
          <span className="text-3xl font-black leading-none text-slate-900 tabular-nums xl:text-6xl">
            {indicadores.servicios_hoy}
          </span>
          <span className="text-sm font-bold leading-tight text-slate-800 xl:text-xl">
            servicios hoy
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-red-50 px-3 py-2 sm:px-4 xl:px-5 xl:py-3.5">
          <span className="font-black leading-none text-red-600 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {indicadores.urgentes}
          </span>
          <span className="font-bold leading-tight text-red-700 text-[clamp(0.8rem,1.2vw,1.5rem)]">
            urgentes
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-blue-50 px-3 py-2 sm:px-4 xl:px-5 xl:py-3.5">
          <span className="font-black leading-none text-blue-700 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {indicadores.atendiendo}
          </span>
          <span className="font-bold leading-tight text-blue-800 text-[clamp(0.8rem,1.2vw,1.5rem)]">
            atendiendo ahora
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-purple-50 px-3 py-2 sm:px-4 xl:px-5 xl:py-3.5">
          <span className="font-black leading-none text-purple-700 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {indicadores.sin_tecnico}
          </span>
          <span className="font-bold leading-tight text-purple-800 text-[clamp(0.8rem,1.2vw,1.5rem)]">
            sin técnico
          </span>
        </div>

        <div className="col-span-2 flex items-center gap-2.5 rounded-xl bg-amber-50 px-3 py-2 sm:col-span-1 sm:px-4 xl:px-5 xl:py-3.5">
          <span className="font-black leading-none text-amber-700 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {indicadores.por_llamar}
          </span>
          <div className="leading-tight">
            <span className="block font-bold text-amber-800 text-[clamp(0.8rem,1.2vw,1.5rem)]">
              por llamar
            </span>
            <span className="block font-medium text-amber-700/90 text-[clamp(0.7rem,0.9vw,1.1rem)]">
              (seguimiento)
            </span>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="flex-1 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {pageItems.length > 0 ? (
          <table className="w-full min-w-[660px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[6%]" />
              <col className="w-[20%]" />
              <col className="w-[27%]" />
              <col className="w-[16%]" />
              <col className="w-[9%]" />
              <col className="w-[10%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-200 bg-white font-extrabold text-slate-900 text-[clamp(0.75rem,1.15vw,1.45rem)]">
                <th className="px-3 py-2.5 xl:py-3.5">N.º</th>
                <th className="px-2 py-2.5 xl:py-3.5">Cliente</th>
                <th className="px-2 py-2.5 xl:py-3.5">Servicio</th>
                <th className="px-2 py-2.5 xl:py-3.5">Técnico</th>
                <th className="px-2 py-2.5 xl:py-3.5">Hora</th>
                <th className="px-2 py-2.5 xl:py-3.5">Prioridad</th>
                <th className="px-3 py-2.5 xl:py-3.5">Estado</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item, idx) => {
                const prevItem = ordered[startIdx + idx - 1];
                const startsTomorrow = item.fecha > today && (!prevItem || prevItem.fecha <= today);
                const isUrgent = item.prioridad === 'urgente' && item.estado !== 'terminado';
                const serviceLabel = item.maquina
                  ? `${item.servicio} (${item.maquina})`
                  : item.servicio;

                return (
                  <Fragment key={`${item.n}-${item.cliente}-${item.fecha}`}>
                    {startsTomorrow && (
                      <tr className="bg-blue-50">
                        <td
                          colSpan={7}
                          className="px-3 py-1.5 text-left font-extrabold leading-none tracking-wide text-blue-800 text-[clamp(0.85rem,1.1vw,1.35rem)]"
                        >
                          MAÑANA
                        </td>
                      </tr>
                    )}
                    <tr
                      className={`border-t border-slate-200/70 text-[clamp(0.8rem,1.45vw,1.75rem)] leading-tight ${
                        isUrgent
                          ? 'border-l-4 border-l-red-600 bg-red-50/40'
                          : 'even:bg-slate-50/70'
                      }`}
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 font-extrabold tabular-nums text-slate-900 xl:py-3">
                        #{String(item.n).padStart(3, '0')}
                      </td>
                      <td className="px-2 py-2.5 xl:py-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <ModalityIcon atencion={item.atencion} />
                          <span className="truncate font-semibold text-slate-800">
                            {cleanClientName(item.cliente)}
                          </span>
                        </div>
                      </td>
                      <td className="truncate px-2 py-2.5 font-medium text-slate-800 xl:py-3">
                        {serviceLabel}
                      </td>
                      <td className="px-2 py-2.5 xl:py-3">
                        {item.tecnico ? (
                          <span className="font-bold text-slate-900">{item.tecnico}</span>
                        ) : (
                          <span className="inline-flex rounded-lg bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800 xl:text-lg">
                            Sin asignar
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5 font-semibold tabular-nums text-slate-800 xl:py-3">
                        {item.hora ?? '—'}
                      </td>
                      <td className="px-2 py-2.5 xl:py-3">
                        {item.prioridad === 'urgente' ? (
                          <span className="inline-flex items-center rounded-lg bg-red-100 px-2.5 py-0.5 text-xs font-extrabold text-red-700 xl:text-lg">
                            Urgente
                          </span>
                        ) : (
                          <span className="font-medium text-slate-700">Normal</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 xl:py-3">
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

      {/* Footer Legend & Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 font-semibold text-slate-700 text-[clamp(0.75rem,1.15vw,1.4rem)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-extrabold text-red-600">Urgente = máquina parada</span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-500 xl:h-5 xl:w-5" /> Visita
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="h-4 w-4 text-slate-500 xl:h-5 xl:w-5" /> Remoto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-slate-500 xl:h-5 xl:w-5" /> Taller
          </span>
        </div>

        <div className="font-bold text-slate-800 tabular-nums">
          Página {currentPage}/{totalPages} · {pageItems.length} de {data.servicios.length}{' '}
          servicios
        </div>
      </div>
    </section>
  );
}
