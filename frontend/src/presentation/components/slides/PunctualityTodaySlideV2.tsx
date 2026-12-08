'use client';

import React from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Target, Wrench } from 'lucide-react';
import type {
  PuntualidadDiaPersona,
  VistaPuntualidadDiaResponse,
} from '../../../domain/models/sprint2';
import { formatTardinessMinutes } from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const ROWS_PER_COLUMN = 10;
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
  const pillBase =
    'inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums lg:px-2.5 lg:py-1 lg:text-xs xl:text-base';

  switch (person.estado) {
    case 'a_tiempo':
      return (
        <span
          className={`${pillBase} bg-emerald-100/90 text-emerald-800`}
          title={person.hora ? `Ingreso: ${person.hora}` : 'A tiempo'}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700 xl:h-4 xl:w-4" />
          <span>A tiempo</span>
        </span>
      );
    case 'tardanza':
      return (
        <span
          className={`${pillBase} bg-amber-100/90 text-amber-900`}
          title={person.hora ? `Ingreso: ${person.hora}` : 'Tardanza'}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 xl:h-4 xl:w-4" />
          <span>+{formatTardinessMinutes(person.minutos, true)}</span>
        </span>
      );
    case 'falta':
      return <span className={`${pillBase} bg-red-100 text-red-700`}>Falta</span>;
    case 'no_aplica':
      return (
        <span
          className={`${pillBase} bg-slate-200/80 text-slate-600`}
          title={person.motivo ?? 'No aplica'}
        >
          {person.motivo ?? 'No aplica'}
        </span>
      );
    case 'pendiente':
    case 'sin_registro':
    default:
      return person.motivo && person.motivo !== 'Sin registro' ? (
        <span
          className={`${pillBase} bg-slate-200/80 text-slate-700`}
          title={person.motivo}
        >
          Justificado
        </span>
      ) : (
        <span className={`${pillBase} bg-slate-200/60 font-bold text-slate-500`}>
          Sin registro
        </span>
      );
  }
}

function PeopleColumn({
  title,
  rows,
  top3OnTimeIds,
}: {
  title: string;
  rows: PuntualidadDiaPersona[];
  top3OnTimeIds: string[];
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-2.5 md:absolute md:inset-0 lg:p-3.5 xl:p-5">
      <div className="mb-2 flex items-center gap-2 lg:mb-2.5 lg:gap-2.5">
        <span className="h-5 w-1.5 rounded-full bg-[#E6007E] lg:h-6 xl:h-8" />
        <h2 className="whitespace-nowrap font-extrabold text-slate-900 text-base lg:text-[clamp(1.05rem,1.65vw,2rem)]">
          {title}
        </h2>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[12%]" />
            <col className="w-[50%] lg:w-[54%]" />
            <col className="w-[38%] lg:w-[34%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-slate-200 text-left font-extrabold uppercase tracking-wide text-slate-500 text-[10px] lg:text-[clamp(0.7rem,0.9vw,1.05rem)]">
              <th className="pb-1 lg:pb-1.5">N.º</th>
              <th className="pb-1 lg:pb-1.5">Personal</th>
              <th className="pb-1 text-right lg:pb-1.5">Hora</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr
                key={p.persona_id}
                className="border-t border-slate-200/60 text-xs leading-tight lg:text-[clamp(0.85rem,1.4vw,1.75rem)]"
              >
                <td className="py-1 lg:py-1.5 xl:py-2.5">
                  <span
                    className={`inline-grid h-5 w-5 place-items-center rounded-full text-[11px] font-extrabold tabular-nums lg:h-6 lg:w-6 lg:text-xs xl:h-9 xl:w-9 xl:text-lg ${getMedalClass(p, top3OnTimeIds)}`}
                  >
                    {p.orden}
                  </span>
                </td>
                <td className="py-1 pr-1.5 lg:py-1.5 lg:pr-2 xl:py-2.5">
                  <div className="flex min-w-0 items-center gap-1 lg:gap-1.5">
                    <span className="truncate font-bold text-slate-900">{p.nombre}</span>
                    {p.equipo_tecnico && (
                      <Wrench
                        className="h-3 w-3 shrink-0 text-emerald-600 lg:h-3.5 lg:w-3.5 xl:h-5 xl:w-5"
                        aria-label="Equipo técnico"
                      />
                    )}
                  </div>
                </td>
                <td className="whitespace-nowrap py-1 text-right lg:py-1.5 xl:py-2.5">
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
  const rowsPerColumn = ROWS_PER_COLUMN;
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
    <section className="flex min-h-0 w-full flex-1 flex-col gap-2 lg:gap-3 xl:gap-4">
      {/* Main 3-column grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto md:grid-cols-12 lg:gap-3 xl:gap-4">
        {/* Column 1: Ingresos de hoy (10 filas) */}
        <div className="relative md:col-span-4">
          <PeopleColumn title="Ingresos de hoy" rows={leftRows} top3OnTimeIds={top3OnTimeIds} />
        </div>

        {/* Column 2: Continuación (10 filas) */}
        <div className="relative md:col-span-4">
          <PeopleColumn title="Continuación" rows={rightRows} top3OnTimeIds={top3OnTimeIds} />
        </div>

        {/* Column 3: compacta solo en TV (< lg / ~960px); tamaño completo en PC (>= lg) */}
        <div className="flex flex-col gap-2 md:col-span-4 lg:gap-3 xl:gap-3.5">
          {/* 1. Resumen de hoy */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-2.5 lg:p-3.5 xl:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 lg:gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 lg:h-5 lg:w-5 xl:h-7 xl:w-7" />
                <h2 className="whitespace-nowrap text-sm font-extrabold text-emerald-950 lg:text-base xl:text-2xl">
                  A tiempo hoy
                </h2>
              </div>
              <span className="shrink-0 whitespace-nowrap text-[11px] font-bold text-emerald-800/80 lg:text-xs xl:text-base">
                Límite {data.tolerancia_hasta}
              </span>
            </div>

            <div className="mt-1 flex items-baseline gap-2 lg:gap-2.5">
              <strong className="text-4xl font-black leading-none text-emerald-800 tabular-nums lg:text-[clamp(2.5rem,4.6vw,5.25rem)]">
                {resumen.a_tiempo}
              </strong>
              <span className="text-sm font-bold text-emerald-900/80 lg:text-[clamp(1rem,1.65vw,2rem)]">
                de {resumen.personal}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-emerald-200/80 pt-1.5 text-[11px] font-bold lg:mt-2 lg:gap-x-3 lg:pt-2 lg:text-[clamp(0.75rem,1.05vw,1.25rem)]">
              <span className="whitespace-nowrap text-amber-800">▲ {resumen.tardanzas} tardanzas</span>
              <span className="text-slate-400">·</span>
              <span className="whitespace-nowrap text-slate-600">— {resumen.sin_registro} sin registro</span>
              <span className="text-slate-400">·</span>
              <span className="whitespace-nowrap text-red-700">{resumen.faltas} faltas</span>
            </div>
          </div>

          {/* 2. Puntualidad de la semana en curso */}
          <div className="flex-1 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-2.5 lg:p-3.5 xl:p-4">
            <div className="mb-1.5 flex flex-nowrap items-center justify-between gap-1.5 lg:mb-2 lg:gap-2">
              <div className="flex min-w-0 items-center gap-1.5 lg:gap-2">
                <span className="h-4 w-1 shrink-0 rounded-full bg-[#E6007E] lg:h-5 lg:w-1.5 xl:h-7" />
                <h2 className="whitespace-nowrap text-sm font-extrabold text-slate-900 lg:text-base xl:text-2xl">
                  Semana en curso
                </h2>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 tabular-nums lg:gap-1.5 lg:px-2.5 lg:py-1 lg:text-xs xl:text-lg">
                <BarChart3 className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                Promedio: {semana.promedio !== null ? `${semana.promedio}%` : '—'}
              </span>
            </div>

            <div className="relative space-y-1.5 lg:space-y-2 xl:space-y-2.5">
              {/* Eje de referencia estadístico 0% / 50% / 100% */}
              <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 lg:text-[10px] xl:text-xs">
                <span className="w-7 shrink-0 lg:w-9" />
                <div className="flex flex-1 justify-between">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
                <span className="w-9 shrink-0 text-right lg:w-11" />
              </div>

              {semana.dias.map((d) => {
                const hasVal = d.porcentaje !== null;
                const pct = d.porcentaje ?? 0;
                const barColor =
                  pct >= 85 ? 'bg-emerald-500' : pct >= 70 ? 'bg-amber-500' : 'bg-red-500';
                return (
                  <div key={d.fecha} className="flex items-center gap-2">
                    <span className="w-7 shrink-0 text-[11px] font-extrabold text-slate-700 lg:w-9 lg:text-xs xl:text-lg">
                      {dayLabelFromISO(d.fecha)}
                    </span>
                    <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 lg:h-3.5 xl:h-5">
                      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-slate-300/80" />
                      {hasVal && (
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                        />
                      )}
                    </div>
                    <span className="w-9 shrink-0 text-right text-[11px] font-extrabold tabular-nums text-slate-800 lg:w-11 lg:text-xs xl:text-lg">
                      {hasVal ? `${pct}%` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Comparación por equipo */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-2.5 lg:p-3.5 xl:p-4">
            <div className="mb-1.5 flex items-center gap-1.5 lg:mb-2 lg:gap-2">
              <span className="h-4 w-1 shrink-0 rounded-full bg-[#E6007E] lg:h-5 lg:w-1.5 xl:h-7" />
              <h2 className="whitespace-nowrap text-sm font-extrabold text-slate-900 lg:text-base xl:text-2xl">
                Comparación por equipo
              </h2>
            </div>

            <div className="space-y-1.5 lg:space-y-2.5">
              {[
                { label: 'Técnicos', stat: techTeam },
                { label: 'Resto del personal', stat: restTeam },
              ].map(({ label, stat }) => {
                const pct = stat?.porcentaje ?? null;
                return (
                  <div key={label} className="flex items-center gap-2 lg:gap-2.5">
                    <span className="w-24 shrink-0 text-[11px] font-bold leading-tight text-slate-800 lg:w-32 lg:text-xs xl:w-44 xl:text-lg">
                      {label}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 lg:h-3.5 xl:h-5">
                      {pct !== null && (
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                        />
                      )}
                    </div>
                    <span className="w-9 shrink-0 text-right text-[11px] font-extrabold tabular-nums text-slate-900 lg:w-12 lg:text-xs xl:text-lg">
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
