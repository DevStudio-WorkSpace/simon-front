import type { PunctualityPeriodData } from '../../../domain/models';
import { clampPercent, DonutChart, SplitBar } from './PunctualityCharts';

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

  return (
    <section className="grid w-full gap-2.5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-5">
      <div className="flex flex-col rounded-lg bg-slate-100/75 p-3 xl:p-5">
        <div className="mb-2 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold xl:text-3xl">Detalle por técnico</h2>
            <p className="text-xs font-medium text-slate-500 xl:text-base">{data.periodLabel}</p>
          </div>
          {sortedPeople.length > 0 && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-sm xl:text-sm">
              {sortedPeople.length} técnicos
            </span>
          )}
        </div>

        {sortedPeople.length > 0 ? (
          <div className="flex-1 overflow-hidden rounded-md border border-slate-200/70 bg-white/60">
            <table className="h-full w-full table-fixed border-collapse text-sm leading-snug xl:text-lg">
              <caption className="sr-only">Puntualidad y asistencia por técnico</caption>
              <colgroup>
                <col className="w-[38%]" />
                <col className="w-[12%]" />
                <col className="w-[10%]" />
                <col className="w-[10%]" />
                <col className="w-[15%]" />
                <col className="w-[15%]" />
              </colgroup>
              <thead>
                <tr className="bg-slate-50/80 text-left text-[11px] uppercase tracking-wide text-slate-500 xl:text-sm">
                  <th scope="col" className="px-2 py-2">
                    Técnico
                  </th>
                  <th scope="col" className="px-2 py-2 text-center">
                    A tiempo
                  </th>
                  <th scope="col" className="px-2 py-2 text-center">
                    Tarde
                  </th>
                  <th scope="col" className="px-2 py-2 text-center">
                    Aus.
                  </th>
                  <th scope="col" className="px-2 py-2 text-right">
                    Asist.
                  </th>
                  <th scope="col" className="px-2 py-2 text-right">
                    Punt.
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedPeople.map((person) => (
                  <tr
                    key={person.technicianName}
                    className="border-t border-slate-200/60 even:bg-white/70"
                  >
                    <td className="break-words px-2 py-2 font-bold leading-snug text-slate-800 xl:py-2.5">
                      {person.technicianName}
                    </td>
                    <td className="px-1 py-2 text-center tabular-nums text-emerald-700 xl:py-2.5">
                      {person.onTimeDays}
                    </td>
                    <td className="px-1 py-2 text-center tabular-nums text-amber-700 xl:py-2.5">
                      {person.tardyDays}
                    </td>
                    <td className="px-1 py-2 text-center tabular-nums text-rose-600 xl:py-2.5">
                      {person.absentDays}
                    </td>
                    <td className="px-1 py-2 text-right tabular-nums font-semibold text-slate-700 xl:py-2.5">
                      {clampPercent(person.attendanceRate)}%
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums font-semibold text-slate-700 xl:py-2.5">
                      {clampPercent(person.punctualityRate)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-slate-300 bg-white/50 px-4 py-8 text-center">
            <p className="text-sm font-semibold text-slate-600 xl:text-lg">
              Aún no hay registros de puntualidad en este periodo.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5 xl:gap-4">
        {hasData ? (
          <>
            <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4 xl:gap-4">
              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800 xl:px-4 xl:py-3">
                <h3 className="text-xs font-bold uppercase tracking-wide xl:text-sm">A tiempo</h3>
                <strong className="block text-[28px] leading-tight xl:text-4xl">
                  {summary.onTimeCount}
                </strong>
                <span className="text-[11px] text-emerald-700/80 xl:text-xs">registros</span>
              </div>
              <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900 xl:px-4 xl:py-3">
                <h3 className="text-xs font-bold uppercase tracking-wide xl:text-sm">Tardanzas</h3>
                <strong className="block text-[28px] leading-tight xl:text-4xl">
                  {summary.tardinessCount}
                </strong>
                <span className="text-[11px] text-amber-800/80 xl:text-xs">registros</span>
              </div>
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-rose-800 xl:px-4 xl:py-3">
                <h3 className="text-xs font-bold uppercase tracking-wide xl:text-sm">Ausencias</h3>
                <strong className="block text-[28px] leading-tight xl:text-4xl">
                  {summary.absenceCount}
                </strong>
                <span className="text-[11px] text-rose-700/80 xl:text-xs">registros</span>
              </div>
              <div className="rounded-lg bg-slate-100 px-3 py-2 text-slate-800 xl:px-4 xl:py-3">
                <h3 className="text-xs font-bold uppercase tracking-wide xl:text-sm">Programado</h3>
                <strong className="block text-[28px] leading-tight xl:text-4xl">
                  {summary.totalScheduled}
                </strong>
                <span className="text-[11px] text-slate-600 xl:text-xs">asistencias</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/70 bg-white/60 p-3 xl:p-4">
              <h3 className="text-sm font-extrabold text-slate-800 xl:text-xl">
                Indicadores del periodo
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-4 xl:mt-4">
                <DonutChart
                  value={summary.attendanceRate}
                  label="Asistencia"
                  color="#0f766e"
                  trackColor="rgba(15,118,110,0.18)"
                />
                <DonutChart
                  value={summary.punctualityRate}
                  label="Puntualidad"
                  color="#E6007E"
                  trackColor="rgba(230,0,126,0.16)"
                />
              </div>
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 xl:text-sm">
                  Puntualidad vs no puntualidad
                </p>
                <SplitBar
                  onTime={summary.onTimeCount}
                  tardy={summary.tardinessCount}
                  absent={summary.absenceCount}
                />
              </div>
            </div>

            {trend.length > 0 && (
              <div className="rounded-lg border border-slate-200/70 bg-white/60 p-3 xl:p-4">
                <h3 className="text-sm font-extrabold text-slate-800 xl:text-xl">
                  Tendencia del periodo
                </h3>
                <div className="mt-3 flex items-end justify-between gap-2 xl:mt-4 xl:gap-3">
                  {trend.map((point) => {
                    const total = point.onTime + point.tardy + point.absent;
                    const height = (total / maxTrend) * 100;
                    return (
                      <div key={point.label} className="min-w-0 flex-1 text-center">
                        <div className="flex h-28 flex-col items-center justify-end xl:h-40">
                          <div
                            className="flex w-8 flex-col overflow-hidden rounded-t-md xl:w-14"
                            style={{ height: `${Math.max(6, height)}%` }}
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
                        <div className="mt-1 text-[11px] font-bold text-slate-600 xl:text-sm">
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
            <p className="text-sm font-semibold text-slate-600 xl:text-lg">
              Sin datos registrados para mostrar indicadores.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
