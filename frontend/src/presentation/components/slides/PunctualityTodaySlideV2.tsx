'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Target, Wrench } from 'lucide-react';
import type {
  PuntualidadDiaPersona,
  VistaPuntualidadDiaResponse,
} from '../../../domain/models/sprint2';
import { formatTardinessMinutes } from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const DEFAULT_ROWS_PER_COLUMN = 8;
const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function dayLabelFromISO(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return DAY_SHORT[dt.getUTCDay()] ?? iso;
}

function getMedalClass(person: PuntualidadDiaPersona, top3OnTimeIds: string[]): string {
  const idx = top3OnTimeIds.indexOf(person.persona_id);
  if (idx === 0) return 'bg-amber-200 text-amber-950 ring-1 ring-amber-400';
  if (idx === 1) return 'bg-slate-200 text-slate-900 ring-1 ring-slate-400';
  if (idx === 2) return 'bg-orange-200 text-orange-950 ring-1 ring-orange-400';
  return 'bg-slate-200/80 text-slate-700';
}

function ArrivalStatusCell({ person }: { person: PuntualidadDiaPersona }) {
  switch (person.estado) {
    case 'a_tiempo':
      return (
        <div className="flex flex-col items-end leading-tight">
          <span className="inline-flex items-center gap-1 font-bold tabular-nums text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0 xl:h-5 xl:w-5" />
            {person.hora ?? '—'}
          </span>
        </div>
      );
    case 'tardanza':
      return (
        <div className="flex flex-col items-end leading-tight">
          <span className="inline-flex items-center gap-1 font-extrabold tabular-nums text-amber-700">
            {person.hora ?? '—'}
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 xl:h-5 xl:w-5" />+
            {formatTardinessMinutes(person.minutos, true)}
          </span>
        </div>
      );
    case 'falta':
      return (
        <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-extrabold text-red-700 xl:text-lg">
          Falta
        </span>
      );
    case 'no_aplica':
      return (
        <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-xs font-bold text-slate-600 xl:text-lg">
          {person.motivo ?? 'No aplica'}
        </span>
      );
    case 'pendiente':
      return <span className="font-bold text-slate-400">—</span>;
    case 'sin_registro':
    default:
      return person.motivo && person.motivo !== 'Sin registro' ? (
        <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-xs font-bold text-slate-600 xl:text-lg">
          {person.motivo}
        </span>
      ) : (
        <span className="text-xs font-semibold text-slate-500 xl:text-lg">— Sin registro</span>
      );
  }
}

/**
 * Calcula cuántas filas caben en la columna "Ingresos de hoy" según su altura real,
 * para llenarla antes de pasar el resto a "Continuación". Debajo de `lg` (columnas
 * apiladas) se mantiene el reparto fijo.
 */
function useRowsPerColumn() {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [rowsPerColumn, setRowsPerColumn] = useState(DEFAULT_ROWS_PER_COLUMN);
  // Alto de fila máximo visto para el ancho actual: nunca baja mientras no cambie el
  // ancho, así una fila un poco más alta no hace oscilar el reparto entre columnas.
  const rowHeightRef = useRef({ width: 0, height: 0 });

  const measure = useCallback(() => {
    const body = bodyRef.current;
    if (!body) return;
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      setRowsPerColumn(DEFAULT_ROWS_PER_COLUMN);
      return;
    }
    const thead = body.querySelector('thead');
    const rows = Array.from(body.querySelectorAll<HTMLTableRowElement>('tbody > tr'));
    const width = body.clientWidth;
    if (rowHeightRef.current.width !== width) rowHeightRef.current = { width, height: 0 };
    const measured = rows.length
      ? Math.max(...rows.map((r) => r.getBoundingClientRect().height))
      : 0;
    const rowHeight = Math.max(rowHeightRef.current.height, measured);
    if (!rowHeight) return;
    rowHeightRef.current.height = rowHeight;
    const available = body.clientHeight - (thead?.getBoundingClientRect().height ?? 0);
    const fit = Math.max(1, Math.floor((available + 1) / rowHeight));
    setRowsPerColumn((prev) => (prev === fit ? prev : fit));
  }, []);

  // Re-medir tras cada render (cambian filas/página); solo actualiza si el valor cambia.
  useLayoutEffect(() => {
    measure();
  });

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(body);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  return { bodyRef, rowsPerColumn };
}

function PeopleColumn({
  title,
  rows,
  top3OnTimeIds,
  bodyRef,
}: {
  title: string;
  rows: PuntualidadDiaPersona[];
  top3OnTimeIds: string[];
  bodyRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 lg:absolute lg:inset-0 xl:p-5">
      <div className="mb-2.5 flex items-center gap-2.5">
        <span className="h-6 w-1.5 rounded-full bg-[#E6007E] xl:h-8" />
        <h2 className="font-extrabold text-slate-900 text-[clamp(1.05rem,1.65vw,2rem)]">{title}</h2>
      </div>

      <div ref={bodyRef} className="min-h-0 flex-1 overflow-hidden">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[12%]" />
            <col className="w-[54%]" />
            <col className="w-[34%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-slate-200 text-left font-extrabold uppercase tracking-wide text-slate-500 text-[clamp(0.7rem,0.9vw,1.05rem)]">
              <th className="pb-1.5">N.º</th>
              <th className="pb-1.5">Personal</th>
              <th className="pb-1.5 text-right">Hora</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr
                key={p.persona_id}
                className="border-t border-slate-200/60 text-[clamp(0.85rem,1.4vw,1.75rem)] leading-tight"
              >
                <td className="py-1.5 xl:py-2.5">
                  <span
                    className={`inline-grid h-6 w-6 place-items-center rounded-full text-xs font-extrabold tabular-nums xl:h-9 xl:w-9 xl:text-lg ${getMedalClass(p, top3OnTimeIds)}`}
                  >
                    {p.orden}
                  </span>
                </td>
                <td className="py-1.5 pr-2 xl:py-2.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate font-bold text-slate-900">{p.nombre}</span>
                    {p.equipo_tecnico && (
                      <Wrench
                        className="h-3.5 w-3.5 shrink-0 text-emerald-600 xl:h-5 xl:w-5"
                        aria-label="Equipo técnico"
                      />
                    )}
                  </div>
                </td>
                <td className="whitespace-nowrap py-1.5 text-right xl:py-2.5">
                  <ArrivalStatusCell person={p} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PunctualityTodaySlideV2({ data }: { data: VistaPuntualidadDiaResponse }) {
  const progressPercent = useScreenPlayerStore((s) => s.progressPercent);
  const { bodyRef, rowsPerColumn } = useRowsPerColumn();
  const pageSize = rowsPerColumn * 2;
  const totalPages = Math.max(1, Math.ceil(data.personas.length / pageSize));
  const currentPage = Math.min(totalPages, Math.floor((progressPercent / 100) * totalPages) + 1);
  const startIdx = (currentPage - 1) * pageSize;
  const pagePeople = data.personas.slice(startIdx, startIdx + pageSize);

  const leftRows = pagePeople.slice(0, rowsPerColumn);
  const rightRows = pagePeople.slice(rowsPerColumn, pageSize);

  // Oro, plata y bronce SOLO para los 3 primeros que llegaron a tiempo
  const top3OnTimeIds = data.personas
    .filter((p) => p.estado === 'a_tiempo')
    .slice(0, 3)
    .map((p) => p.persona_id);

  const { resumen, semana, equipos } = data;
  const techTeam = equipos.find((e) => e.equipo === 'tecnico');
  const restTeam = equipos.find((e) => e.equipo === 'resto');

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-3 xl:gap-4">
      {/* Main 3-column grid */}
      <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-12 xl:gap-4">
        {/* Column 1: Ingresos de hoy — se llena según la altura disponible.
            En lg las columnas de personal van en absolute para que la altura de la fila
            la marque la columna de resumen (o la pantalla), no la cantidad de filas. */}
        <div className="relative lg:col-span-4">
          <PeopleColumn
            title="Ingresos de hoy"
            rows={leftRows}
            top3OnTimeIds={top3OnTimeIds}
            bodyRef={bodyRef}
          />
        </div>

        {/* Column 2: Continuación — lo que no cupo en la columna 1 */}
        <div className="relative lg:col-span-4">
          <PeopleColumn title="Continuación" rows={rightRows} top3OnTimeIds={top3OnTimeIds} />
        </div>

        {/* Column 3: Statistical Summary, Weekly Chart & Team Comparison */}
        <div className="flex flex-col gap-3 lg:col-span-4 xl:gap-3.5">
          {/* 1. Resumen de hoy (KPI principal >= 80px en 1080p) */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 xl:p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 xl:h-7 xl:w-7" />
                <h2 className="text-base font-extrabold text-emerald-950 xl:text-2xl">
                  A tiempo hoy
                </h2>
              </div>
              <span className="text-xs font-bold text-emerald-800/80 xl:text-base">
                Límite {data.tolerancia_hasta}
              </span>
            </div>

            <div className="mt-1 flex items-baseline gap-2.5">
              <strong className="font-black leading-none text-emerald-800 tabular-nums text-[clamp(2.5rem,4.6vw,5.25rem)]">
                {resumen.a_tiempo}
              </strong>
              <span className="font-bold text-emerald-900/80 text-[clamp(1rem,1.65vw,2rem)]">
                de {resumen.personal}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-emerald-200/80 pt-2 font-bold text-[clamp(0.75rem,1.05vw,1.25rem)]">
              <span className="text-amber-800">▲ {resumen.tardanzas} tardanzas</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600">— {resumen.sin_registro} sin registro</span>
              <span className="text-slate-400">·</span>
              <span className="text-red-700">{resumen.faltas} faltas</span>
            </div>
          </div>

          {/* 2. Puntualidad de la semana en curso (gráfico estadístico escala 0-100%) */}
          <div className="flex-1 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 xl:p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1.5 rounded-full bg-[#E6007E] xl:h-7" />
                <h2 className="text-base font-extrabold text-slate-900 xl:text-2xl">
                  Semana en curso
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 tabular-nums xl:text-lg">
                <BarChart3 className="h-4 w-4" />
                Promedio: {semana.promedio !== null ? `${semana.promedio}%` : '—'}
              </span>
            </div>

            <div className="relative space-y-2 xl:space-y-2.5">
              {/* Eje de referencia estadístico 0% / 50% / 100% */}
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 xl:text-xs">
                <span className="w-9 shrink-0" />
                <div className="flex flex-1 justify-between">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
                <span className="w-11 shrink-0 text-right" />
              </div>

              {semana.dias.map((d) => {
                const hasVal = d.porcentaje !== null;
                const pct = d.porcentaje ?? 0;
                const barColor =
                  pct >= 85 ? 'bg-emerald-500' : pct >= 70 ? 'bg-amber-500' : 'bg-red-500';
                return (
                  <div key={d.fecha} className="flex items-center gap-2">
                    <span className="w-9 shrink-0 text-xs font-extrabold text-slate-700 xl:text-lg">
                      {dayLabelFromISO(d.fecha)}
                    </span>
                    <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 xl:h-5">
                      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-slate-300/80" />
                      {hasVal && (
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                        />
                      )}
                    </div>
                    <span className="w-11 shrink-0 text-right text-xs font-extrabold tabular-nums text-slate-800 xl:text-lg">
                      {hasVal ? `${pct}%` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Comparación por equipo */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 xl:p-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="h-5 w-1.5 rounded-full bg-[#E6007E] xl:h-7" />
              <h2 className="text-base font-extrabold text-slate-900 xl:text-2xl">
                Comparación por equipo
              </h2>
            </div>

            <div className="space-y-2.5">
              {[
                { label: 'Técnicos', stat: techTeam },
                { label: 'Resto del personal', stat: restTeam },
              ].map(({ label, stat }) => {
                const pct = stat?.porcentaje ?? null;
                return (
                  <div key={label} className="flex items-center gap-2.5">
                    <span className="w-32 shrink-0 text-xs font-bold text-slate-800 xl:w-44 xl:text-lg">
                      {label}
                    </span>
                    <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 xl:h-5">
                      {pct !== null && (
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                        />
                      )}
                    </div>
                    <span className="w-12 shrink-0 text-right text-xs font-extrabold tabular-nums text-slate-900 xl:text-lg">
                      {pct !== null ? `${pct}%` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Legend & Meta Banner */}
      <div className="shrink-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold text-slate-700 xl:text-[22px]">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-emerald-600 xl:h-5 xl:w-5" />
            <span className="font-bold text-slate-900">Equipo técnico</span>
            <span className="text-slate-400">·</span>
            <span>Orden de llegada</span>
          </div>
          {totalPages > 1 && (
            <span className="font-bold text-slate-800 tabular-nums">
              Página {currentPage}/{totalPages}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-100/90 px-4 py-2 xl:px-5 xl:py-2.5">
          <div className="flex items-center gap-2.5">
            <Target className="h-5 w-5 shrink-0 text-amber-800 xl:h-7 xl:w-7" />
            <span className="text-base font-extrabold text-slate-900 xl:text-2xl">{data.meta}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
