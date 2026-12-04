'use client';

import type { PunctualityPeriodData } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const peoplePageSize = 7;

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function DonutChart({
  value,
  label,
  subLabel,
  color,
  trackColor = '#e2e8f0',
}: {
  value: number;
  label: string;
  subLabel: string;
  color: string;
  trackColor?: string;
}) {
  const pct = clampPercent(value);
  const size = 120;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative h-[clamp(6.25rem,18vh,12.5rem)] w-[clamp(6.25rem,18vh,12.5rem)]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <strong className="block font-black leading-none tabular-nums text-slate-900 text-[clamp(1.5rem,2.6vw,3.1rem)]">
            {pct}%
          </strong>
        </div>
      </div>
      <div>
        <span className="block font-extrabold uppercase tracking-wide text-slate-900 text-[clamp(0.9rem,1.2vw,1.45rem)]">
          {label}
        </span>
        <span className="block font-semibold text-slate-600 text-[clamp(0.8rem,1vw,1.2rem)]">
          {subLabel}
        </span>
      </div>
    </div>
  );
}

export function PunctualityPeriodSlide({ data }: { data: PunctualityPeriodData }) {
  const { summary, people, trend } = data;
  const hasData =
    summary.totalScheduled > 0 ||
    summary.onTimeCount > 0 ||
    summary.tardinessCount > 0 ||
    summary.absenceCount > 0 ||
    people.length > 0 ||
    trend.length > 0;
  const maxTrend = Math.max(1, ...trend.map((point) => point.onTime + point.tardy + point.absent));
  const sortedPeople = [...people].sort(
    (a, b) =>
      b.punctualityRate - a.punctualityRate ||
      b.attendanceRate - a.attendanceRate ||
      a.technicianName.localeCompare(b.technicianName),
  );
  const pages = Math.max(1, Math.ceil(sortedPeople.length / peoplePageSize));
  const page = useScreenPlayerStore((state) =>
    Math.min(pages - 1, Math.floor((Math.max(0, state.progressPercent) / 100) * pages)),
  );
  const visiblePeople = sortedPeople.slice(page * peoplePageSize, (page + 1) * peoplePageSize);

  return (
    <section className="grid min-h-0 w-full flex-1 gap-3 overflow-hidden md:grid-cols-[minmax(0,4.5fr)_minmax(0,6.5fr)] xl:gap-5">
      <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm xl:p-5">
        <div className="mb-2.5 flex shrink-0 items-end justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-slate-900 text-[clamp(1.05rem,1.5vw,1.8rem)]">
              Detalle por técnico
            </h2>
            <p className="font-medium text-slate-500 text-[clamp(0.75rem,0.95vw,1.05rem)]">
              {data.periodLabel}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {pages > 1 && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-bold tabular-nums text-slate-700 text-[clamp(0.7rem,0.85vw,1rem)]">
                Página {page + 1}/{pages}
              </span>
            )}
            {sortedPeople.length > 0 && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700 text-[clamp(0.7rem,0.85vw,1rem)]">
                {sortedPeople.length} técnicos
              </span>
            )}
          </div>
        </div>

        {visiblePeople.length > 0 ? (
          <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-slate-200/80">
            <table className="w-full table-fixed border-collapse text-[clamp(0.95rem,1.25vw,1.5rem)]">
              <caption className="sr-only">Puntualidad y asistencia por técnico</caption>
              <thead>
                <tr className="bg-slate-50/80 text-left uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,0.95vw,1.1rem)]">
                  <th scope="col" className="w-[50%] px-3.5 py-2.5">
                    Técnico
                  </th>
                  <th scope="col" className="w-[25%] px-3 py-2.5 text-right">
                    Asistencia
                  </th>
                  <th scope="col" className="w-[25%] px-3.5 py-2.5 text-right">
                    Puntualidad
                  </th>
                </tr>
              </thead>
              <tbody>
                {visiblePeople.map((person) => (
                  <tr
                    key={person.technicianName}
                    className="border-t border-slate-200/60 even:bg-slate-50"
                  >
                    <td className="truncate px-3.5 py-2.5 font-bold text-slate-900 xl:py-3.5 2xl:py-4">
                      {person.technicianName}
                    </td>
                    <td className="px-3 py-2.5 text-right font-extrabold tabular-nums text-teal-700 xl:py-3.5 2xl:py-4">
                      {clampPercent(person.attendanceRate)}%
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-extrabold tabular-nums text-slate-900 xl:py-3.5 2xl:py-4">
                      {clampPercent(person.punctualityRate)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-slate-300 bg-white/50 px-4 py-8 text-center">
            <p className="font-semibold text-slate-600 text-[clamp(0.9rem,1.15vw,1.3rem)]">
              Aún no hay registros de puntualidad en este periodo.
            </p>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-col gap-2 overflow-hidden xl:gap-3">
        {hasData ? (
          <>
            <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4 xl:gap-3">
              <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-emerald-600 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
                <h3 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
                  A tiempo
                </h3>
                <strong className="mt-1 block font-black leading-none tabular-nums text-emerald-700 text-[clamp(1.85rem,3vw,3.5rem)]">
                  {summary.onTimeCount}
                </strong>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-amber-500 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
                <h3 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
                  Tardanzas
                </h3>
                <strong className="mt-1 block font-black leading-none tabular-nums text-amber-600 text-[clamp(1.85rem,3vw,3.5rem)]">
                  {summary.tardinessCount}
                </strong>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-rose-500 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
                <h3 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
                  Ausencias
                </h3>
                <strong className="mt-1 block font-black leading-none tabular-nums text-rose-600 text-[clamp(1.85rem,3vw,3.5rem)]">
                  {summary.absenceCount}
                </strong>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-slate-400 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
                <h3 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
                  Programado
                </h3>
                <strong className="mt-1 block font-black leading-none tabular-nums text-slate-900 text-[clamp(1.85rem,3vw,3.5rem)]">
                  {summary.totalScheduled}
                </strong>
              </div>
            </div>

            <div className="flex min-h-0 flex-[1.15] flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm xl:p-5">
              <h3 className="shrink-0 font-extrabold text-slate-900 text-[clamp(1.05rem,1.4vw,1.65rem)]">
                Indicadores del periodo
              </h3>
              <div className="my-auto grid grid-cols-2 items-center justify-items-center gap-6 py-1 xl:gap-10">
                <DonutChart
                  value={summary.attendanceRate}
                  label="Asistencia"
                  subLabel="días asistidos"
                  color="#0f766e"
                  trackColor="rgba(15,118,110,0.18)"
                />
                <DonutChart
                  value={summary.punctualityRate}
                  label="Puntualidad"
                  subLabel="llegadas a tiempo"
                  color="#E6007E"
                  trackColor="rgba(230,0,126,0.16)"
                />
              </div>
            </div>

            {trend.length > 0 && (
              <div className="flex min-h-0 flex-1 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm xl:p-5">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-slate-900 text-[clamp(1.05rem,1.4vw,1.65rem)]">
                    Tendencia del periodo
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold text-slate-800 text-[clamp(0.85rem,1.15vw,1.35rem)]">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded-full bg-emerald-500 xl:h-4 xl:w-4" /> A
                      tiempo
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded-full bg-amber-400 xl:h-4 xl:w-4" />{' '}
                      Tardanzas
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded-full bg-rose-400 xl:h-4 xl:w-4" />{' '}
                      Ausencias
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex min-h-0 flex-1 items-end justify-between gap-2 xl:mt-3 xl:gap-4">
                  {trend.map((point) => {
                    const total = point.onTime + point.tardy + point.absent;
                    const height = (total / maxTrend) * 100;
                    return (
                      <div
                        key={point.label}
                        className="flex h-full min-w-0 flex-1 flex-col justify-end text-center"
                      >
                        <div className="flex min-h-[60px] max-h-[210px] flex-1 flex-col items-center justify-end">
                          <span className="mb-1 font-extrabold tabular-nums text-slate-800 text-[clamp(0.9rem,1.15vw,1.35rem)]">
                            {total}
                          </span>
                          <div
                            className="flex w-10 flex-col overflow-hidden rounded-t-lg xl:w-16"
                            style={{ height: `${Math.max(10, height * 0.85)}%` }}
                            aria-label={`${point.label}: ${point.onTime} a tiempo, ${point.tardy} tardanzas, ${point.absent} ausencias`}
                          >
                            {point.absent > 0 && (
                              <div
                                className="bg-rose-400"
                                style={{ flexGrow: point.absent }}
                                title={`Ausencias: ${point.absent}`}
                              />
                            )}
                            {point.tardy > 0 && (
                              <div
                                className="bg-amber-400"
                                style={{ flexGrow: point.tardy }}
                                title={`Tardanzas: ${point.tardy}`}
                              />
                            )}
                            {point.onTime > 0 && (
                              <div
                                className="bg-emerald-500"
                                style={{ flexGrow: point.onTime }}
                                title={`A tiempo: ${point.onTime}`}
                              />
                            )}
                          </div>
                        </div>
                        <div className="mt-1.5 shrink-0 font-extrabold text-slate-800 text-[clamp(0.9rem,1.15vw,1.35rem)]">
                          {point.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white/50 px-4 py-10 text-center">
            <p className="font-semibold text-slate-600 text-[clamp(0.9rem,1.15vw,1.3rem)]">
              Sin datos registrados para mostrar indicadores.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
