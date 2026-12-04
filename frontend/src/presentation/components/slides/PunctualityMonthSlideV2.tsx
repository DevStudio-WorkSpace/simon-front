'use client';

import React from 'react';
import { Wrench } from 'lucide-react';
import type {
  PuntualidadMesPersona,
  VistaPuntualidadMesResponse,
} from '../../../domain/models/sprint2';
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
  if (m1 === m2) return `${d1}–${d2} ${mon1}`;
  return `${d1} ${mon1}–${d2} ${mon2}`;
}

function getStrokeColor(tipo: PuntualidadMesPersona['evolucion']['tipo']): string {
  if (tipo === 'mejoro') return '#059669'; // emerald-600
  if (tipo === 'empeoro') return '#D97706'; // amber-600
  return '#64748B'; // slate-500
}

/**
 * Gráfico estadístico de evolución mensual por persona en escala fija 0–100%.
 * Si una semana no tiene dato (null), muestra "—" y corta la línea (nunca cae a cero).
 */
function RowTrendChart({
  porcentajes,
  evolucionTipo,
}: {
  porcentajes: Array<number | null>;
  evolucionTipo: PuntualidadMesPersona['evolucion']['tipo'];
}) {
  const count = Math.max(1, porcentajes.length);
  const width = 600;
  const height = 46;
  const topPad = 20;
  const bottomPad = 8;
  const usableH = height - topPad - bottomPad;
  const colW = width / count;
  const stroke = getStrokeColor(evolucionTipo);

  const points = porcentajes.map((val, idx) => {
    const x = colW * idx + colW / 2;
    if (val === null) return { x, y: null, val: null };
    const clamped = Math.max(0, Math.min(100, val));
    const y = topPad + usableH * (1 - clamped / 100);
    return { x, y, val: clamped };
  });

  // Segmentos continuos que se cortan cuando hay un null
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  for (const pt of points) {
    if (pt.y !== null) {
      current.push({ x: pt.x, y: pt.y });
    } else {
      if (current.length >= 2) segments.push(current);
      current = [];
    }
  }
  if (current.length >= 2) segments.push(current);

  const allNull = points.every((p) => p.y === null);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-10 w-full overflow-visible xl:h-12"
      role="img"
      aria-label="Evolución semanal en escala 0 a 100 por ciento"
    >
      {/* Líneas guía sutiles 0%, 50%, 100% (escala fija compartida) */}
      <line
        x1={12}
        y1={topPad}
        x2={width - 12}
        y2={topPad}
        stroke="#E2E8F0"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <line
        x1={12}
        y1={topPad + usableH / 2}
        x2={width - 12}
        y2={topPad + usableH / 2}
        stroke="#E2E8F0"
        strokeWidth="1"
      />
      <line
        x1={12}
        y1={topPad + usableH}
        x2={width - 12}
        y2={topPad + usableH}
        stroke="#CBD5E1"
        strokeWidth="1"
      />

      {allNull && (
        <line
          x1={colW / 2}
          y1={topPad + usableH}
          x2={width - colW / 2}
          y2={topPad + usableH}
          stroke="#94A3B8"
          strokeWidth="1.5"
          strokeDasharray="6 5"
        />
      )}

      {/* Trazos de evolución */}
      {segments.map((seg, i) => (
        <polyline
          key={i}
          fill="none"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={seg.map((p) => `${p.x},${p.y}`).join(' ')}
        />
      ))}

      {/* Puntos y etiquetas */}
      {points.map((pt, idx) =>
        pt.y !== null ? (
          <g key={idx}>
            <circle cx={pt.x} cy={pt.y} r="4.5" fill={stroke} />
            <text
              x={pt.x}
              y={Math.max(12, pt.y - 7)}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="13"
              fontWeight="800"
            >
              {pt.val}%
            </text>
          </g>
        ) : (
          <g key={idx}>
            <circle cx={pt.x} cy={topPad + usableH} r="3.5" fill="#94A3B8" />
            <text
              x={pt.x}
              y={topPad + usableH - 7}
              textAnchor="middle"
              fill="#64748B"
              fontSize="14"
              fontWeight="800"
            >
              —
            </text>
          </g>
        ),
      )}
    </svg>
  );
}

function EvolucionBadge({ evolucion }: { evolucion: PuntualidadMesPersona['evolucion'] }) {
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

  return (
    <section className="flex h-full w-full flex-col gap-2.5 xl:gap-3.5">
      {/* Main Monthly Evolution Table */}
      <div className="flex-1 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="h-full w-full min-w-[660px] table-fixed border-collapse">
          <colgroup>
            <col className="w-[23%]" />
            <col className="w-[54%]" />
            <col className="w-[23%]" />
          </colgroup>
          <thead>
            <tr className="bg-[#132245] font-extrabold uppercase tracking-wide text-white text-[clamp(0.7rem,1.1vw,1.35rem)]">
              <th className="px-4 py-2.5 text-left">Personal</th>
              <th className="px-2 py-2.5">
                <div
                  className="grid items-center text-center"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, data.semanas.length)}, minmax(0, 1fr))`,
                  }}
                >
                  {data.semanas.map((s) => (
                    <span key={s.desde} className="truncate px-1">
                      {formatWeekColLabel(s.desde, s.hasta)}
                    </span>
                  ))}
                </div>
              </th>
              <th className="px-4 py-2.5 text-left">Evolución</th>
            </tr>
          </thead>
          <tbody>
            {pagePeople.map((person) => (
              <tr
                key={person.persona_id}
                className="border-t border-slate-200/80 even:bg-slate-50/60 text-[clamp(0.8rem,1.4vw,1.75rem)] leading-tight"
              >
                <td className="px-4 py-1.5 font-bold text-slate-900">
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
                <td className="px-2 py-1">
                  <RowTrendChart
                    porcentajes={person.porcentajes}
                    evolucionTipo={person.evolucion.tipo}
                  />
                </td>
                <td className="whitespace-nowrap px-4 py-1.5 text-[clamp(0.75rem,1.25vw,1.5rem)]">
                  <EvolucionBadge evolucion={person.evolucion} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Exact Footer from SIMON.md */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#E6007E] pt-2 font-semibold text-slate-700 text-[clamp(0.75rem,1.15vw,1.4rem)]">
        <p>
          Porcentaje de llegadas a tiempo sobre los días con ingreso registrado. Faltas, permisos y
          días sin registro no entran en el porcentaje. Cambio: última semana frente a la primera;
          pp = puntos porcentuales.
        </p>
        {totalPages > 1 && (
          <span className="shrink-0 font-bold text-slate-900 tabular-nums">
            Página {currentPage}/{totalPages}
          </span>
        )}
      </div>
    </section>
  );
}
