'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Wrench } from 'lucide-react';
import type {
  PuntualidadSemanaCelda,
  VistaPuntualidadSemanaResponse,
} from '../../../domain/models/sprint2';
import {
  formatTardinessMinutes,
  shortNovedadMotivo,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
// Personas por página: con 9 filas la tabla completa cabe en la TV de 960×540 sin scroll.
const PAGE_ROWS = 9;

const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatWeekRangeLabel(desde: string, hasta: string): string {
  const [y1, m1, d1] = desde.split('-').map(Number);
  const [y2, m2, d2] = hasta.split('-').map(Number);
  const mon1 = MONTHS_SHORT[(m1 || 1) - 1];
  const mon2 = MONTHS_SHORT[(m2 || 1) - 1];
  if (m1 === m2 && y1 === y2) {
    return `${d1}–${d2} ${mon1} ${y1}`;
  }
  return `${d1} ${mon1}–${d2} ${mon2} ${y2}`;
}

function formatDayColHeader(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return `${DAY_SHORT[dt.getUTCDay()]} ${d}`;
}

function CellPill({ celda }: { celda: PuntualidadSemanaCelda }) {
  switch (celda.estado) {
    case 'a_tiempo':
      return (
        <span
          className="flex h-full w-full items-center justify-center rounded-lg bg-emerald-100/80 px-2 py-1 text-emerald-700"
          title="A tiempo"
        >
          <CheckCircle2 className="h-5 w-5 stroke-[2.5] xl:h-7 xl:w-7" aria-label="A tiempo" />
        </span>
      );
    case 'tardanza':
      return (
        <span className="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-amber-100/90 px-1.5 py-1 font-extrabold tabular-nums text-amber-900 text-[clamp(0.68rem,0.98vw,1.15rem)]">
          <AlertTriangle
            className="h-3.5 w-3.5 shrink-0 text-amber-600 xl:h-4 xl:w-4"
            aria-label="Tardanza"
          />
          <span>+{formatTardinessMinutes(celda.minutos, true)}</span>
        </span>
      );
    case 'falta':
      return (
        <span className="flex h-full w-full items-center justify-center whitespace-nowrap rounded-lg bg-red-100 px-1.5 py-1 font-extrabold text-red-700 text-[clamp(0.68rem,0.98vw,1.15rem)]">
          Falta
        </span>
      );
    case 'no_aplica':
      return (
        <span className="flex h-full w-full items-center justify-center truncate whitespace-nowrap rounded-lg bg-slate-100 px-1.5 py-1 font-bold text-slate-500 text-[clamp(0.68rem,0.95vw,1.1rem)]">
          {shortNovedadMotivo(celda.motivo)}
        </span>
      );
    case 'pendiente':
    case 'sin_registro':
    default:
      return (
        <span
          className="flex h-full w-full items-center justify-center whitespace-nowrap rounded-lg bg-slate-200/70 px-1.5 py-1 font-bold text-slate-600 text-[clamp(0.68rem,0.95vw,1.1rem)]"
          title={celda.motivo || 'Sin registro'}
        >
          {celda.motivo ? 'Justificado' : '—'}
        </span>
      );
  }
}

export function PunctualityWeekSlideV2({
  data,
  weeks,
}: {
  data: VistaPuntualidadSemanaResponse;
  /** Páginas semanales (Página 1 = semana actual por defecto, Página 2 = semana pasada por defecto). */
  weeks?: VistaPuntualidadSemanaResponse[];
}) {
  const pageIndex = useScreenPlayerStore((s) => s.pageIndex);
  const setServicesPages = useScreenPlayerStore((s) => s.setServicesPages);
  const setPageIndex = useScreenPlayerStore((s) => s.setPageIndex);
  const setHeaderBadge = useScreenPlayerStore((s) => s.setHeaderBadge);

  const weekList = weeks && weeks.length > 0 ? weeks : [data];

  // Cada semana se parte en páginas de PAGE_ROWS personas; la paginación recorre todas.
  const pages = weekList.flatMap((week) => {
    const count = Math.max(1, Math.ceil(week.personas.length / PAGE_ROWS));
    return Array.from({ length: count }, (_, chunk) => ({
      week,
      offset: chunk * PAGE_ROWS,
      rows: week.personas.slice(chunk * PAGE_ROWS, (chunk + 1) * PAGE_ROWS),
    }));
  });
  const totalPages = pages.length;

  useEffect(() => {
    setServicesPages(totalPages);
  }, [totalPages, setServicesPages]);

  const safeWeekIdx = Math.min(pageIndex, totalPages - 1);
  const activePage = pages[safeWeekIdx];
  const activeWeek = activePage?.week ?? data;
  const currentPage = safeWeekIdx + 1;
  const weekLabel = formatWeekRangeLabel(activeWeek.desde, activeWeek.hasta);

  // El rango de la semana va en el encabezado de la TV, junto al título.
  useEffect(() => {
    setHeaderBadge(weekLabel);
    return () => setHeaderBadge(null);
  }, [weekLabel, setHeaderBadge]);

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-2.5 xl:gap-3.5">
      {/* Weekly Grid Table (solo esta zona hace scroll si hay muchas filas) */}
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white p-2 xl:p-3">
        <table className="w-full min-w-[660px] table-fixed border-separate border-spacing-x-1.5 border-spacing-y-1">
          <colgroup>
            <col className="w-[24%]" />
            {activeWeek.dias.map((d) => (
              <col key={d.fecha} className="w-[10.8%]" />
            ))}
            <col className="w-[11%]" />
          </colgroup>
          <thead>
            <tr className="text-center font-extrabold uppercase tracking-wide text-slate-800 text-[clamp(0.7rem,1.1vw,1.35rem)]">
              <th className="rounded-lg bg-slate-100 px-3 py-2 text-left">
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-[#E6007E]" />
                  Personal
                </span>
              </th>
              {activeWeek.dias.map((d) => (
                <th
                  key={d.fecha}
                  className={`rounded-lg px-2 py-2 ${
                    d.feriado ? 'bg-slate-200 text-slate-600' : 'bg-slate-100 text-slate-900'
                  }`}
                >
                  <div>{formatDayColHeader(d.fecha)}</div>
                  {d.feriado && (
                    <span className="block text-[10px] font-bold uppercase text-slate-500 xl:text-sm">
                      Feriado
                    </span>
                  )}
                </th>
              ))}
              <th className="rounded-lg bg-emerald-100/80 px-2 py-2 text-emerald-950">A tiempo</th>
            </tr>
          </thead>
          <tbody>
            {(activePage?.rows ?? []).map((person, localIdx) => {
              const globalNum = (activePage?.offset ?? 0) + localIdx + 1;
              return (
                <tr
                  key={person.persona_id}
                  className="h-[clamp(2.25rem,4.4vh,3.4rem)] text-[clamp(0.8rem,1.4vw,1.75rem)] leading-tight"
                >
                  <td className="rounded-lg bg-slate-50/80 px-3 py-1.5 font-bold text-slate-900">
                    <div className="flex min-w-0 items-center gap-2.5 xl:gap-3">
                      <span className="min-w-[2.4ch] shrink-0 text-right font-bold tabular-nums text-slate-500">
                        {globalNum}.
                      </span>
                      <span className="truncate">{person.nombre}</span>
                      {person.equipo_tecnico && (
                        <Wrench
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600 xl:h-5 xl:w-5"
                          aria-label="Equipo técnico"
                        />
                      )}
                    </div>
                  </td>

                  {person.celdas.map((celda, colIdx) => {
                    const isHoliday = activeWeek.dias[colIdx]?.feriado;
                    if (isHoliday) {
                      return (
                        <td
                          key={celda.fecha}
                          className="rounded-lg bg-slate-100/90 text-center text-xs font-bold text-slate-500 xl:text-lg"
                        >
                          Feriado
                        </td>
                      );
                    }
                    return (
                      <td key={celda.fecha} className="p-0">
                        <CellPill celda={celda} />
                      </td>
                    );
                  })}

                  <td className="rounded-lg bg-emerald-50/90 px-2 py-1.5 text-center font-black tabular-nums text-slate-900">
                    {person.ingresos > 0 ? `${person.a_tiempo}/${person.ingresos}` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Legend + Pagination */}
      <div className="shrink-0 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold leading-tight whitespace-nowrap text-slate-800 xl:gap-3 xl:px-4 xl:py-2 xl:text-[20px]">
        <div className="flex min-w-0 items-center gap-x-3 xl:gap-x-5">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 xl:h-5 xl:w-5" /> A tiempo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 xl:h-5 xl:w-5" /> Tardanza
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-black text-slate-500">—</span> Sin registro
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-700">Falta</span> Ausencia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-600">
              Vac. / Perm. / Lic.
            </span>{' '}
            No aplica
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 xl:gap-3">
          <span className="inline-flex items-center gap-1.5 text-emerald-800">
            <Wrench className="h-4 w-4 text-emerald-600 xl:h-5 xl:w-5" />
            Soporte técnico
          </span>
          {totalPages > 1 && (
            <>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPageIndex(safeWeekIdx - 1)}
                  disabled={safeWeekIdx <= 0}
                  aria-label="Página anterior"
                  className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-bold tabular-nums text-slate-900">
                  {currentPage}/{totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPageIndex(safeWeekIdx + 1)}
                  disabled={safeWeekIdx >= totalPages - 1}
                  aria-label="Página siguiente"
                  className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
