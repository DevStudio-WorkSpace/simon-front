'use client';

import React, { Fragment, useEffect } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Monitor,
  UserX,
  Wrench,
} from 'lucide-react';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const PAGE_SIZE = 12;
import type {
  ProgramacionServicioItem,
  SimonAtencionModalidad,
  VistaProgramacionResponse,
} from '../../../domain/models/sprint2';
import {
  cleanClientName,
  limaTodayKey,
  parseDateUTC,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';

const MONTHS_SHORT_UPPER = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
];

function formatDateHeaderUpper(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const day = parts[2];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${day} ${MONTHS_SHORT_UPPER[monthIdx]}`;
}

function diffDaysFromToday(iso: string, todayISO: string): number {
  const a = parseDateUTC(todayISO).getTime();
  const b = parseDateUTC(iso).getTime();
  return Math.max(0, Math.round((b - a) / 86400000));
}

function ModalityIcon({ atencion }: { atencion: SimonAtencionModalidad }) {
  const cls = 'h-4 w-4 shrink-0 text-slate-500 xl:h-5 xl:w-5';
  if (atencion === 'remoto') return <Monitor className={cls} aria-label="Remoto" />;
  if (atencion === 'local') return <Wrench className={cls} aria-label="Taller" />;
  return <MapPin className={cls} aria-label="Visita" />;
}

/** Número que se muestra en la celda N°: el de la orden si existe, si no el correlativo. */
function orderNumberOf(item: ProgramacionServicioItem): number {
  const m = (item.numero_orden ?? '').match(/d+/);
  return m ? Number(m[0]) : item.n;
}

/**
 * Orden de la agenda: primero la fecha, luego la hora (sin hora va al final del día) y por último
 * el número de servicio, para que dos servicios a la misma hora no cambien de lugar al refrescar.
 */
function compareAgenda(a: ProgramacionServicioItem, b: ProgramacionServicioItem): number {
  return (
    a.fecha.localeCompare(b.fecha) ||
    (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99') ||
    orderNumberOf(a) - orderNumberOf(b)
  );
}

function resolveUpcomingStateMeta(item: ProgramacionServicioItem): {
  label: string;
  classes: string;
} {
  const code = (item.estado_codigo || item.estado || 'programado').toLowerCase();
  const fallbackLabel =
    code === 'atendiendo'
      ? 'Atendiendo'
      : code === 'espera_repuesto' || code === 'en_espera'
        ? item.motivo_espera || 'En espera'
        : code === 'espera_respuesta'
          ? 'Espera de respuesta'
          : code === 'cotizado' || code === 'cotizar'
            ? 'Cotizado'
            : code === 'sin_tecnico'
              ? 'Sin técnico'
              : code === 'terminado'
                ? 'Terminado'
                : 'Programado';

  const label = item.estado_texto?.trim() || fallbackLabel;

  if (code === 'atendiendo') {
    return { label, classes: 'bg-sky-100 text-sky-800' };
  }
  if (code === 'espera_repuesto' || code === 'espera_respuesta' || code === 'en_espera') {
    return { label, classes: 'bg-amber-100 text-amber-900' };
  }
  if (code === 'cotizado' || code === 'cotizar') {
    return { label, classes: 'bg-indigo-100 text-indigo-800' };
  }
  if (code === 'sin_tecnico') {
    return { label, classes: 'bg-purple-100 text-purple-800' };
  }
  if (code === 'terminado') {
    return { label, classes: 'bg-emerald-100 text-emerald-700' };
  }
  return { label, classes: 'bg-slate-200/85 text-slate-800' };
}

export function UpcomingServicesSlideV2({ data }: { data: VistaProgramacionResponse }) {
  const pageIndex = useScreenPlayerStore((s) => s.pageIndex);
  const setServicesPages = useScreenPlayerStore((s) => s.setServicesPages);
  const setPageIndex = useScreenPlayerStore((s) => s.setPageIndex);
  const today = data.fecha || limaTodayKey();

  // Servicios con fecha futura (> hoy) y servicios sin fecha (por agendar)
  const futureItems = data.servicios
    .filter((s) => Boolean(s.fecha) && s.fecha > today && s.estado !== 'terminado')
    .sort(compareAgenda);

  // Por agendar: sin fecha, se ordenan por hora y luego por número.
  const unscheduledItems = data.servicios
    .filter((s) => (!s.fecha || s.fecha.trim() === '') && s.estado !== 'terminado')
    .sort(
      (a, b) =>
        (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99') || orderNumberOf(a) - orderNumberOf(b),
    );

  const totalAgenda = futureItems.length + unscheduledItems.length;
  const totalPages = Math.max(1, Math.ceil(totalAgenda / PAGE_SIZE));

  useEffect(() => {
    setServicesPages(totalPages);
  }, [totalPages, setServicesPages]);

  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const currentPage = safePageIndex + 1;
  const startIdx = safePageIndex * PAGE_SIZE;
  const rangeStart = totalAgenda > 0 ? startIdx + 1 : 0;
  const rangeEnd = Math.min(totalAgenda, startIdx + PAGE_SIZE);

  // Slice combinado respetando el orden: primero futuros, luego por agendar
  const futureSliceStart = Math.min(startIdx, futureItems.length);
  const futureSliceEnd = Math.min(startIdx + PAGE_SIZE, futureItems.length);
  const pageFutureItems = futureItems.slice(futureSliceStart, futureSliceEnd);

  const unschedSliceStart = Math.max(0, startIdx - futureItems.length);
  const unschedSliceEnd = Math.max(0, startIdx + PAGE_SIZE - futureItems.length);
  const pageUnscheduledItems = unscheduledItems.slice(unschedSliceStart, unschedSliceEnd);

  // Agrupamos los futuros de la página actual por fecha
  const groupedFuture: Array<{
    fecha: string;
    daysAway: number;
    items: ProgramacionServicioItem[];
  }> = [];
  for (const item of pageFutureItems) {
    const existing = groupedFuture.find((g) => g.fecha === item.fecha);
    if (existing) {
      existing.items.push(item);
    } else {
      groupedFuture.push({
        fecha: item.fecha,
        daysAway: diffDaysFromToday(item.fecha, today),
        items: [item],
      });
    }
  }

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-3 xl:gap-4">
      {/* 3 KPI Cards matching Screenshot 3 */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 xl:gap-4">
        <div className="flex items-center justify-center gap-2.5 rounded-xl bg-sky-50/90 px-4 py-2.5 xl:py-3.5">
          <span className="font-black leading-none text-slate-900 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {futureItems.length}
          </span>
          <span className="font-bold leading-tight text-slate-800 text-[clamp(0.85rem,1.25vw,1.55rem)]">
            con fecha futura
          </span>
        </div>

        <div className="flex items-center justify-center gap-2.5 rounded-xl bg-amber-50 px-4 py-2.5 xl:py-3.5">
          <span className="font-black leading-none text-amber-700 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {unscheduledItems.length}
          </span>
          <span className="font-bold leading-tight text-amber-800 text-[clamp(0.85rem,1.25vw,1.55rem)]">
            por agendar
          </span>
        </div>

        <div className="flex items-center justify-center gap-2.5 rounded-xl bg-purple-50 px-4 py-2.5 xl:py-3.5">
          <span className="font-black leading-none text-purple-700 tabular-nums text-[clamp(1.75rem,3.6vw,4.5rem)]">
            {totalAgenda}
          </span>
          <span className="font-bold leading-tight text-purple-800 text-[clamp(0.85rem,1.25vw,1.55rem)]">
            solicitudes en agenda
          </span>
        </div>
      </div>

      {/* Main Grouped Table */}
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {totalAgenda > 0 ? (
          <table className="w-full min-w-[700px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[8%]" />
              <col className="w-[21%]" />
              <col className="w-[23%]" />
              <col className="w-[14%]" />
              <col className="w-[11%]" />
              <col className="w-[10%]" />
              <col className="w-[13%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-200 bg-white font-extrabold text-slate-900 text-[clamp(0.75rem,1.15vw,1.4rem)]">
                <th className="px-3 py-2.5 xl:py-3">N°</th>
                <th className="px-2 py-2.5 xl:py-3">Cliente</th>
                <th className="px-2 py-2.5 xl:py-3">Servicio</th>
                <th className="px-2 py-2.5 xl:py-3">Técnico</th>
                <th className="px-2 py-2.5 text-center xl:py-3">Hora</th>
                <th className="px-2 py-2.5 text-center xl:py-3">Prioridad</th>
                <th className="px-3 py-2.5 text-center xl:py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {/* Future dates grouped with "En X días" */}
              {groupedFuture.map((group, groupIdx) => (
                <Fragment key={group.fecha}>
                  {groupIdx > 0 && (
                    <tr aria-hidden="true" className="h-4 bg-white">
                      <td colSpan={7} className="border-0 p-0" />
                    </tr>
                  )}
                  <tr className="bg-slate-100/90">
                    <td colSpan={7} className="border-l-4 border-l-purple-600 px-3 py-1.5 xl:py-2">
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 text-slate-700 xl:h-5 xl:w-5" />
                        <span className="font-black tracking-wide text-slate-900 text-[clamp(0.8rem,1.15vw,1.35rem)]">
                          {formatDateHeaderUpper(group.fecha)} ·
                        </span>
                        <span className="rounded-md bg-slate-200/90 px-2 py-0.5 font-extrabold text-slate-800 text-[clamp(0.7rem,0.95vw,1.1rem)]">
                          {group.daysAway === 1 ? 'En 1 día' : `En ${group.daysAway} días`}
                        </span>
                      </div>
                    </td>
                  </tr>
                  {group.items.map((item) => {
                    const hasTech =
                      Boolean(item.tecnico) &&
                      item.tecnico !== 'Sin asignar' &&
                      item.tecnico !== 'No asignado';
                    const baseService = item.servicio_alias?.trim() || item.servicio;
                    const serviceLabel = item.maquina
                      ? `${baseService} (${item.maquina})`
                      : baseService;
                    const orderCode = item.numero_orden || `#${String(item.n).padStart(4, '0')}`;

                    return (
                      <tr
                        key={`${item.n}-${item.cliente}-${item.fecha}`}
                        className="border-t border-slate-200/70 text-[clamp(0.8rem,1.35vw,1.65rem)] leading-tight even:bg-slate-50/50"
                      >
                        <td className="whitespace-nowrap px-3 py-2 font-extrabold tabular-nums text-slate-900 xl:py-2.5">
                          {orderCode}
                        </td>
                        <td className="px-2 py-2 xl:py-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <ModalityIcon atencion={item.atencion} />
                            <span className="truncate font-semibold text-slate-900">
                              {cleanClientName(item.cliente)}
                            </span>
                          </div>
                        </td>
                        <td className="truncate px-2 py-2 font-medium text-slate-800 xl:py-2.5">
                          {serviceLabel}
                        </td>
                        <td className="px-2 py-2 xl:py-2.5">
                          {hasTech ? (
                            <span className="font-bold text-slate-900">{item.tecnico}</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-purple-100 px-2.5 py-0.5 font-extrabold text-purple-800 text-[clamp(0.7rem,1vw,1.15rem)]">
                              <UserX className="h-3.5 w-3.5 shrink-0" />
                              <span>Sin asignar</span>
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-center font-semibold tabular-nums text-slate-800 xl:py-2.5">
                          {item.hora ? (
                            item.hora
                          ) : (
                            <span className="inline-flex rounded-lg bg-amber-100 px-2 py-0.5 font-bold text-amber-900 text-[clamp(0.68rem,0.95vw,1.1rem)]">
                              Por confirmar
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-center xl:py-2.5">
                          {(() => {
                            const lvl =
                              item.prioridad_nivel ||
                              (item.prioridad === 'urgente' ? 'alta' : 'programada');
                            if (lvl === 'critica') {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-0.5 font-extrabold text-white text-[clamp(0.7rem,1vw,1.15rem)]">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>Crítica</span>
                                </span>
                              );
                            }
                            if (lvl === 'alta') {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-0.5 font-extrabold text-red-700 text-[clamp(0.7rem,1vw,1.15rem)]">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>Alta</span>
                                </span>
                              );
                            }
                            if (lvl === 'media') {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 font-extrabold text-amber-800 text-[clamp(0.7rem,1vw,1.15rem)]">
                                  <span>Media</span>
                                </span>
                              );
                            }
                            return <span className="font-medium text-slate-700">Programada</span>;
                          })()}
                        </td>
                        <td className="px-3 py-2 text-center xl:py-2.5">
                          {(() => {
                            const st = resolveUpcomingStateMeta(item);
                            return (
                              <span
                                className={`inline-flex w-full max-w-[180px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 font-extrabold text-[clamp(0.72rem,1.05vw,1.2rem)] ${st.classes}`}
                              >
                                <CalendarClock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                <span className="truncate">{st.label}</span>
                              </span>
                            );
                          })()}
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}

              {/* Unscheduled section: POR AGENDAR · SIN FECHA */}
              {pageUnscheduledItems.length > 0 && (
                <>
                  {groupedFuture.length > 0 && (
                    <tr aria-hidden="true" className="h-4 bg-white">
                      <td colSpan={7} className="border-0 p-0" />
                    </tr>
                  )}
                  <tr className="bg-amber-50">
                    <td colSpan={7} className="border-t border-amber-200 px-3 py-1.5 xl:py-2">
                      <div className="flex items-center gap-2 font-black tracking-wide text-amber-950 text-[clamp(0.8rem,1.15vw,1.35rem)]">
                        <CalendarClock className="h-4 w-4 text-amber-700 xl:h-5 xl:w-5" />
                        <span>
                          POR AGENDAR · SIN FECHA · {unscheduledItems.length}{' '}
                          {unscheduledItems.length === 1 ? 'solicitud' : 'solicitudes'}
                        </span>
                      </div>
                    </td>
                  </tr>
                  {pageUnscheduledItems.map((item) => {
                    const hasTech =
                      Boolean(item.tecnico) &&
                      item.tecnico !== 'Sin asignar' &&
                      item.tecnico !== 'No asignado';
                    const baseService = item.servicio_alias?.trim() || item.servicio;
                    const serviceLabel = item.maquina
                      ? `${baseService} (${item.maquina})`
                      : baseService;
                    const orderCode = item.numero_orden || `#${String(item.n).padStart(4, '0')}`;

                    return (
                      <tr
                        key={`unsched-${item.n}-${item.cliente}`}
                        className="border-t border-slate-200/70 text-[clamp(0.8rem,1.35vw,1.65rem)] leading-tight even:bg-slate-50/50"
                      >
                        <td className="whitespace-nowrap px-3 py-2 font-extrabold tabular-nums text-slate-900 xl:py-2.5">
                          {orderCode}
                        </td>
                        <td className="px-2 py-2 xl:py-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <ModalityIcon atencion={item.atencion} />
                            <span className="truncate font-semibold text-slate-900">
                              {cleanClientName(item.cliente)}
                            </span>
                          </div>
                        </td>
                        <td className="truncate px-2 py-2 font-medium text-slate-800 xl:py-2.5">
                          {serviceLabel}
                        </td>
                        <td className="px-2 py-2 xl:py-2.5">
                          {hasTech ? (
                            <span className="font-bold text-slate-900">{item.tecnico}</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-purple-100 px-2.5 py-0.5 font-extrabold text-purple-800 text-[clamp(0.7rem,1vw,1.15rem)]">
                              <UserX className="h-3.5 w-3.5 shrink-0" />
                              <span>Sin asignar</span>
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-center xl:py-2.5">
                          <span className="inline-flex rounded-lg bg-amber-100 px-2 py-0.5 font-bold text-amber-900 text-[clamp(0.68rem,0.95vw,1.1rem)]">
                            {item.hora || 'Por definir'}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-center xl:py-2.5">
                          {(() => {
                            const lvl =
                              item.prioridad_nivel ||
                              (item.prioridad === 'urgente' ? 'alta' : 'programada');
                            if (lvl === 'critica') {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-0.5 font-extrabold text-white text-[clamp(0.7rem,1vw,1.15rem)]">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>Crítica</span>
                                </span>
                              );
                            }
                            if (lvl === 'alta') {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-0.5 font-extrabold text-red-700 text-[clamp(0.7rem,1vw,1.15rem)]">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                  <span>Alta</span>
                                </span>
                              );
                            }
                            if (lvl === 'media') {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 font-extrabold text-amber-800 text-[clamp(0.7rem,1vw,1.15rem)]">
                                  <span>Media</span>
                                </span>
                              );
                            }
                            return <span className="font-medium text-slate-700">Programada</span>;
                          })()}
                        </td>
                        <td className="px-3 py-2 text-center xl:py-2.5">
                          <span className="inline-flex w-full max-w-[160px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-100 px-2.5 py-1 font-extrabold text-amber-900 text-[clamp(0.72rem,1.05vw,1.2rem)]">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                            <span>Por agendar</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </>
              )}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full min-h-[240px] items-center justify-center p-8 text-center">
            <p className="font-semibold text-slate-500 text-[clamp(0.95rem,1.4vw,1.6rem)]">
              No hay próximos servicios ni solicitudes por agendar.
            </p>
          </div>
        )}
      </div>

      {/* Footer Legend */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-2 font-semibold text-slate-700 text-[clamp(0.72rem,1.05vw,1.3rem)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-500 xl:h-5 xl:w-5" /> Visita
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="h-4 w-4 text-slate-500 xl:h-5 xl:w-5" /> Remoto
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-slate-500 xl:h-5 xl:w-5" /> Taller
          </span>
        </div>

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
          <span className="font-bold tabular-nums text-slate-800">
            {totalPages > 1
              ? `${rangeStart}–${rangeEnd} de ${totalAgenda} solicitudes`
              : `${totalAgenda} de ${totalAgenda} solicitudes`}
          </span>
        </div>
      </div>
    </section>
  );
}
