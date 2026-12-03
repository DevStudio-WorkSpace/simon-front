import type { PunctualityData } from '../../../domain/models';
import { timeToMinutes, todayKey } from '../../../lib/serviceDays';
import { clampPercent, DonutChart, SplitBar } from './PunctualityCharts';

const positions = [
  'bg-amber-100 text-amber-900',
  'bg-slate-200 text-slate-800',
  'bg-orange-100 text-orange-900',
];

/** Vista "Puntualidad de hoy": solo datos de hoy, sin historial de días o semanas anteriores. */
export function PunctualitySlide({ data }: { data: PunctualityData }) {
  const today = todayKey();
  // Solo llegadas de hoy (un registro sin fecha se considera de hoy), por hora de llegada.
  const onTimeRows = data.onTimeList
    .filter((record) => !record.arrivalDate || record.arrivalDate === today)
    .sort(
      (a, b) =>
        timeToMinutes(a.arrivalTime) - timeToMinutes(b.arrivalTime) || a.position - b.position,
    )
    .map((record, index) => ({ ...record, position: index + 1 }));

  const totalTeam = Math.max(1, data.totalTeamCount);
  const absenceCount = Math.max(
    0,
    data.totalTeamCount - data.onTimeCount - data.tardinessCountToday,
  );
  const attendanceRate = clampPercent(
    ((data.onTimeCount + data.tardinessCountToday) / totalTeam) * 100,
  );
  const punctualityRate = clampPercent((data.onTimeCount / totalTeam) * 100);

  return (
    <section className="grid w-full gap-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-5">
      <div className="flex flex-col rounded-lg bg-slate-100/75 p-3 xl:p-5">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-extrabold xl:text-3xl">Llegaron a tiempo</h2>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-sm xl:text-sm">
            {data.onTimeCount} de {data.totalTeamCount}
          </span>
        </div>
        <div className="flex-1">
          <table className="h-full w-full table-fixed border-collapse text-sm leading-snug xl:text-xl">
            <caption className="sr-only">
              Técnicos que llegaron a tiempo hoy, ordenados por hora de llegada
            </caption>
            <colgroup>
              <col className="w-[10%]" />
              <col className="w-[72%]" />
              <col className="w-[18%]" />
            </colgroup>
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 xl:text-sm">
                <th scope="col" className="pb-1.5 pl-1">
                  N°
                </th>
                <th scope="col" className="pb-1.5 pr-2">
                  Técnico
                </th>
                <th scope="col" className="pb-1.5 pr-1 text-right">
                  Hora
                </th>
              </tr>
            </thead>
            <tbody>
              {onTimeRows.map(({ position, technicianName, arrivalTime }) => (
                <tr
                  key={`${technicianName}-${arrivalTime}`}
                  className="border-t border-slate-200/50 even:bg-white/70"
                >
                  <td className="py-2 pl-1 xl:py-2.5">
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full text-xs font-bold xl:h-8 xl:w-8 xl:text-lg ${positions[position - 1] ?? 'bg-slate-200 text-slate-700'}`}
                    >
                      {position}
                    </span>
                  </td>
                  <td className="break-words py-2 pr-2 font-bold leading-snug xl:py-2.5">
                    {technicianName}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-1 text-right tabular-nums text-slate-600 xl:py-2.5">
                    <time>{arrivalTime}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!onTimeRows.length && (
            <p className="text-sm text-slate-600">Aún no hay llegadas a tiempo registradas hoy.</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 xl:gap-4">
        <div className="grid grid-cols-2 gap-2.5 xl:gap-4">
          <div className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800 xl:px-5 xl:py-4">
            <h2 className="text-sm font-bold xl:text-lg">A tiempo hoy</h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <strong className="text-[32px] leading-none xl:text-5xl">{data.onTimeCount}</strong>
              <span className="text-xs font-semibold xl:text-base">de {data.totalTeamCount}</span>
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 px-4 py-3 text-amber-900 xl:px-5 xl:py-4">
            <h2 className="text-sm font-bold xl:text-lg">Tardanzas hoy</h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <strong className="text-[32px] leading-none xl:text-5xl">
                {data.tardinessCountToday}
              </strong>
              <span className="text-xs font-semibold xl:text-base">
                {data.totalTardinessMinutes} min en total
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/70 bg-white/60 p-3 xl:p-4">
          <h2 className="text-sm font-extrabold text-slate-800 xl:text-xl">Indicadores de hoy</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 xl:mt-4 xl:gap-4">
            <DonutChart
              value={attendanceRate}
              label="Asistencia"
              color="#0f766e"
              trackColor="rgba(15,118,110,0.18)"
            />
            <DonutChart
              value={punctualityRate}
              label="Puntualidad"
              color="#E6007E"
              trackColor="rgba(230,0,126,0.16)"
            />
          </div>
          <div className="mt-3 border-t border-slate-200/70 pt-3 xl:mt-4 xl:pt-4">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 xl:text-sm">
              Puntualidad vs no puntualidad
            </p>
            <SplitBar
              onTime={data.onTimeCount}
              tardy={data.tardinessCountToday}
              absent={absenceCount}
            />
          </div>
        </div>

        {data.anonymousTardinessBadge > 0 && (
          <p className="rounded-md bg-slate-100 px-3 py-2 text-center text-sm font-bold text-slate-600 xl:py-2.5 xl:text-base">
            {data.anonymousTardinessBadge} llegadas tarde sin identificar
          </p>
        )}
      </div>

      <p className="rounded-md bg-amber-50 px-3 py-2 text-sm font-medium leading-relaxed text-amber-900 md:col-span-2 xl:py-2.5 xl:text-lg">
        <strong>Por mejorar:</strong> {data.tardinessCountToday} tardanzas hoy. Meta de mañana:{' '}
        {data.improvementNotice.targetTardiness} · Entrada {data.improvementNotice.entryTime}{' '}
        (tolerancia {data.improvementNotice.toleranceTime})
      </p>
    </section>
  );
}
