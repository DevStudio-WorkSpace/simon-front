'use client';

import React from 'react';
import { Lock, Wrench } from 'lucide-react';
import type {
  PuntualidadMesPersona,
  PuntualidadMesSemanaMeta,
  VistaPuntualidadMesResponse,
} from '../../../domain/models/sprint2';
import { limaTodayKey } from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const PAGE_SIZE = 16;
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

function formatWeekColLabel(desde: string, hasta: string): string {
  const [, m1, d1] = desde.split('-').map(Number);
  const [, m2, d2] = hasta.split('-').map(Number);
  const mon1 = MONTHS_SHORT[(m1 || 1) - 1];
  const mon2 = MONTHS_SHORT[(m2 || 1) - 1];
  if (m1 === m2) return d1 === d2 ? `${d1} ${mon1}` : `${d1}–${d2} ${mon1}`;
  return `${d1} ${mon1}–${d2} ${mon2}`;
}

function getStrokeColor(tipo: PuntualidadMesPersona['evolucion']['tipo']): string {
  if (tipo === 'mejoro') return '#059669'; // emerald-600
  if (tipo === 'empeoro') return '#D97706'; // amber-600
  return '#64748B'; // slate-500
}

/**
 * Gráfico estadístico por fila en escala fija compartida 0–100%,
 * alineado 1:1 con las columnas de semanas de la cabecera en cualquier ancho de pantalla.
 */
function RowTrendAligned({
  porcentajes,
  semanas,
  evolucionTipo,
  todayISO,
}: {
  porcentajes: Array<number | null>;
  semanas: PuntualidadMesSemanaMeta[];
  evolucionTipo: PuntualidadMesPersona['evolucion']['tipo'];
  todayISO: string;
}) {
  const count = Math.max(1, semanas.length);
  const stroke = getStrokeColor(evolucionTipo);

  // Coordenadas en porcentaje (0..100) dentro del área de trazado:
  // Y: 0% => 84% (abajo), 100% => 56% para dejar aire limpio entre la etiqueta % y el círculo.
  const yForPct = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, pct));
    return 84 - (clamped / 100) * 28;
  };

  const points = semanas.map((sem, idx) => {
    const rawVal = porcentajes[idx] ?? null;
    const isFuture = sem.desde > todayISO && rawVal === null;
    const val = isFuture ? null : rawVal;
    const xPct = ((idx + 0.5) / count) * 100;
    return {
      idx,
      isFuture,
      val,
      xPct,
      yPct: val !== null ? yForPct(val) : null,
    };
  });

  // Segmentos continuos que se cortan cuando hay un null o semana futura
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  for (const pt of points) {
    if (pt.yPct !== null) {
      current.push({ x: pt.xPct, y: pt.yPct });
    } else {
      if (current.length >= 2) segments.push(current);
      current = [];
    }
  }
  if (current.length >= 2) segments.push(current);

  const nonFuturePoints = points.filter((p) => !p.isFuture);
  const allNonFutureNull =
    nonFuturePoints.length > 0 && nonFuturePoints.every((p) => p.yPct === null);

  return (
    <div className="relative h-[clamp(2.25rem,4.4vh,3.75rem)] w-full">
      {/* Fondo de columnas futuras bloqueadas */}
      <div
        className="pointer-events-none absolute inset-0 grid"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {points.map((pt) => (
          <div
            key={pt.idx}
            className={
              pt.isFuture
                ? 'flex items-center justify-center border-l border-slate-200/70 bg-slate-100/80'
                : 'border-l border-slate-100 first:border-l-0'
            }
          >
            {pt.isFuture && <Lock className="h-3.5 w-3.5 text-slate-300 xl:h-4 xl:w-4" />}
          </div>
        ))}
      </div>

      {/* Capa SVG solo para las líneas de tendencia (sin texto para que nunca se deforme) */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Guías horizontales sutiles de escala 0% y 100% */}
        <line
          x1={0}
          y1={84}
          x2={100}
          y2={84}
          stroke="#E2E8F0"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />

        {/* Línea punteada gris si todas las semanas pasadas/actuales no tienen datos */}
        {allNonFutureNull && nonFuturePoints.length >= 2 && (
          <line
            x1={nonFuturePoints[0].xPct}
            y1={84}
            x2={nonFuturePoints[nonFuturePoints.length - 1].xPct}
            y2={84}
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Líneas de tendencia entre semanas con datos */}
        {segments.map((seg, i) => (
          <polyline
            key={i}
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            points={seg.map((p) => `${p.x},${p.y}`).join(' ')}
          />
        ))}
      </svg>

      {/* Capa HTML de puntos y porcentajes perfectamente centrados bajo cada columna */}
      <div
        className="relative grid h-full w-full"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {points.map((pt) => {
          if (pt.isFuture) {
            return <div key={pt.idx} className="relative h-full w-full" />;
          }

          if (pt.yPct !== null && pt.val !== null) {
            return (
              <div key={pt.idx} className="relative h-full w-full">
                {/* Etiqueta de porcentaje perfectamente centrada sobre el círculo */}
                <span
                  className="absolute left-1/2 -translate-x-1/2 -translate-y-full pb-2 text-center font-extrabold tabular-nums leading-none text-slate-900 whitespace-nowrap text-[clamp(0.68rem,0.95vw,1.25rem)]"
                  style={{ top: `${pt.yPct}%` }}
                >
                  {pt.val}%
                </span>
                {/* Punto circular perfecto */}
                <span
                  className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white xl:h-3 xl:w-3"
                  style={{ top: `${pt.yPct}%`, backgroundColor: stroke }}
                />
              </div>
            );
          }

          // Sin dato en semana pasada o actual
          return (
            <div key={pt.idx} className="relative h-full w-full">
              <span
                className="absolute left-1/2 -translate-x-1/2 -translate-y-full pb-2 text-center font-extrabold leading-none text-slate-500 text-[clamp(0.75rem,1.05vw,1.25rem)]"
                style={{ top: '84%' }}
              >
                —
              </span>
              <span
                className="absolute left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400 ring-2 ring-white"
                style={{ top: '84%' }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EvolucionBadge({
  evolucion,
  porcentajes,
}: {
  evolucion: PuntualidadMesPersona['evolucion'];
  porcentajes: Array<number | null>;
}) {
  if (evolucion.tipo === 'mejoro') {
    return (
      <span className="inline-flex items-center gap-1.5 font-extrabold tabular-nums text-emerald-700">
        <span>↑</span> Mejoró +{evolucion.pp ?? 0} pp
      </span>
    );
  }
  if (evolucion.tipo === 'empeoro') {
    return (
      <span className="inline-flex items-center gap-1.5 font-extrabold tabular-nums text-amber-700">
        <span>↓</span> Empeoró {evolucion.pp ?? 0} pp
      </span>
    );
  }
  if (evolucion.tipo === 'se_mantuvo') {
    return (
      <span className="inline-flex items-center gap-1.5 font-bold tabular-nums text-slate-600">
        <span>→</span> Se mantuvo {evolucion.pp ?? 0} pp
      </span>
    );
  }
  const loadedWeeks = porcentajes.filter((v): v is number => v !== null);
  if (loadedWeeks.length === 1) {
    const pct = loadedWeeks[0];
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-extrabold tabular-nums ${
          pct >= 80 ? 'text-emerald-700' : 'text-amber-700'
        }`}
      >
        <span>•</span> {pct}% actual
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-bold text-slate-500">
      <span>→</span> Sin datos
    </span>
  );
}

export function PunctualityMonthSlideV2({ data }: { data: VistaPuntualidadMesResponse }) {
  const progressPercent = useScreenPlayerStore((s) => s.progressPercent);
  const totalPages = Math.max(1, Math.ceil(data.personas.length / PAGE_SIZE));
  const currentPage = Math.min(totalPages, Math.floor((progressPercent / 100) * totalPages) + 1);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pagePeople = data.personas.slice(startIdx, startIdx + PAGE_SIZE);
  const todayISO = limaTodayKey();

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col justify-between gap-2 xl:gap-3">
      {/* Main Monthly Evolution Table */}
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[700px] table-fixed border-collapse">
          <colgroup>
            <col className="w-[22%]" />
            <col className="w-[56%]" />
            <col className="w-[22%]" />
          </colgroup>
          <thead>
            <tr className="bg-[#132245] font-extrabold uppercase tracking-wide text-white text-[clamp(0.68rem,0.95vw,1.25rem)]">
              <th className="border-r border-white/15 px-3 py-2 text-left xl:px-4 xl:py-2.5">
                Personal
              </th>
              <th className="border-r border-white/15 p-0">
                <div
                  className="grid items-center text-center"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, data.semanas.length)}, minmax(0, 1fr))`,
                  }}
                >
                  {data.semanas.map((s) => {
                    const isFuture = s.desde > todayISO;
                    return (
                      <div
                        key={s.desde}
                        className={`flex items-center justify-center gap-1 px-1 py-2 xl:py-2.5 ${
                          isFuture ? 'bg-[#1D2F5A] text-slate-300/75' : 'text-white'
                        }`}
                      >
                        <span className="truncate">{formatWeekColLabel(s.desde, s.hasta)}</span>
                        {isFuture && <Lock className="h-3 w-3 shrink-0 opacity-75" />}
                      </div>
                    );
                  })}
                </div>
              </th>
              <th className="px-3 py-2 text-left xl:px-4 xl:py-2.5">Evolución</th>
            </tr>
          </thead>
          <tbody>
            {pagePeople.map((person) => (
              <tr
                key={person.persona_id}
                className="border-t border-slate-200/80 even:bg-slate-50/50 text-[clamp(0.78rem,1.2vw,1.55rem)] leading-tight"
              >
                <td className="border-r border-slate-200/80 px-3 py-0.5 font-bold text-slate-900 xl:px-4">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{person.nombre}</span>
                    {person.equipo_tecnico && (
                      <Wrench
                        className="h-3.5 w-3.5 shrink-0 text-slate-500 xl:h-5 xl:w-5"
                        aria-label="Equipo técnico"
                      />
                    )}
                  </div>
                </td>
                <td className="border-r border-slate-200/80 p-0">
                  <RowTrendAligned
                    porcentajes={person.porcentajes}
                    semanas={data.semanas}
                    evolucionTipo={person.evolucion.tipo}
                    todayISO={todayISO}
                  />
                </td>
                <td className="whitespace-nowrap px-3 py-0.5 text-[clamp(0.72rem,1.08vw,1.35rem)] xl:px-4">
                  <EvolucionBadge evolucion={person.evolucion} porcentajes={person.porcentajes} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer matching approved screenshot */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#E6007E] pt-1.5 pb-0.5 font-semibold text-slate-700 text-[clamp(0.68rem,0.92vw,1.2rem)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-slate-900">Cambio:</strong> última semana con datos vs. primera semana con datos · pp = puntos porcentuales
          </span>
          <span className="hidden text-[#E6007E] sm:inline">|</span>
          <span>Cada fila usa la misma escala de 0 a 100%</span>
          <span className="hidden text-[#E6007E] lg:inline">|</span>
          <span>
            Porcentajes calculados sobre ingresos válidos; ausencias y permisos se muestran aparte.
          </span>
        </div>
        {totalPages > 1 && (
          <span className="shrink-0 font-bold text-slate-900 tabular-nums">
            Página {currentPage}/{totalPages}
          </span>
        )}
      </div>
    </section>
  );
}
