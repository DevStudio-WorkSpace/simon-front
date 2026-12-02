import type { PunctualityData } from '../../../domain/models';
import { dateParts, timeToMinutes, todayKey } from '../../../lib/serviceDays';

const positions = [
  'bg-amber-100 text-amber-900',
  'bg-slate-200 text-slate-800',
  'bg-orange-100 text-orange-900',
];

export function PunctualitySlide({ data }: { data: PunctualityData }) {
  const weeks = data.weeklyTardinessHistory.slice(-3);
  const maxTardiness = Math.max(1, ...weeks.map((week) => week.count));
  const today = todayKey();
  // Orden por hora de llegada; el puesto mostrado siempre va de 1 a N.
  const onTimeRows = [...data.onTimeList]
    .sort(
      (a, b) =>
        timeToMinutes(a.arrivalTime) - timeToMinutes(b.arrivalTime) || a.position - b.position,
    )
    .map((record, index) => ({ ...record, position: index + 1 }));

  return (
    <section className="grid w-full gap-2.5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-5">
      <div className="rounded-lg bg-slate-100/75 p-3 xl:p-5">
        <h2 className="mb-2 text-lg font-extrabold xl:text-3xl">Llegaron a tiempo</h2>
        <table className="w-full border-collapse text-sm xl:text-xl">
          <caption className="sr-only">
            Técnicos que llegaron a tiempo, ordenados por hora de llegada
          </caption>
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 xl:text-sm">
              <th scope="col" className="w-6 pb-1 pl-2 xl:w-8">
                N°
              </th>
              <th scope="col" className="pb-1">
                Técnico
              </th>
              <th scope="col" className="pb-1">
                Día
              </th>
              <th scope="col" className="pb-1">
                Fecha
              </th>
              <th scope="col" className="pb-1">
                Mes
              </th>
              <th scope="col" className="pb-1 pr-2 text-right">
                Hora
              </th>
            </tr>
          </thead>
          <tbody>
            {onTimeRows.map(({ position, technicianName, arrivalTime, arrivalDate }) => {
              const { weekday, day, month } = dateParts(arrivalDate, today);
              return (
                <tr key={`${technicianName}-${arrivalTime}`} className="even:bg-white/70">
                  <td className="py-1.5 pl-2 xl:py-2">
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full text-xs font-bold xl:h-8 xl:w-8 xl:text-lg ${positions[position - 1] ?? 'bg-slate-200 text-slate-700'}`}
                    >
                      {position}
                    </span>
                  </td>
                  <td className="max-w-0 break-words py-1.5 pr-2 font-bold xl:py-2">
                    {technicianName}
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-slate-600 xl:py-2">
                    {weekday}
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-slate-600 xl:py-2">{day}</td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-slate-600 xl:py-2">{month}</td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-right tabular-nums text-slate-600 xl:py-2">
                    <time>{arrivalTime}</time>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!data.onTimeList.length && (
          <p className="text-sm text-slate-600">Aún no hay llegadas a tiempo registradas.</p>
        )}
      </div>

      <div className="flex flex-col gap-2.5 xl:gap-4">
        <div className="grid grid-cols-2 gap-2.5 xl:gap-4">
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800 xl:px-5 xl:py-4">
            <h2 className="text-sm font-bold xl:text-xl">A tiempo hoy</h2>
            <strong className="block text-[28px] leading-tight xl:text-5xl">
              {data.onTimeCount} de {data.totalTeamCount}
            </strong>
          </div>
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900 xl:px-5 xl:py-4">
            <h2 className="text-sm font-bold xl:text-xl">Tardanzas hoy</h2>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <strong className="text-[28px] leading-tight xl:text-5xl">
                {data.tardinessCountToday}
              </strong>
              <span className="text-xs xl:text-lg">{data.totalTardinessMinutes} min en total</span>
            </div>
          </div>
        </div>

        <div className="min-w-0 px-2 xl:px-4">
          <h2 className="text-base font-extrabold xl:text-2xl">Tardanzas del equipo por semana</h2>
          <div className="mt-3 flex items-end justify-between gap-2 xl:mt-4 xl:gap-4">
            {weeks.map((week, index) => (
              <div key={week.weekLabel} className="min-w-0 flex-1 text-center">
                <div className="flex h-32 flex-col items-center justify-end xl:h-44">
                  <strong className="mb-0.5 text-base xl:text-2xl">{week.count}</strong>
                  <div
                    className={`w-10 rounded-t-sm xl:w-20 ${week.isCurrentWeek ? 'bg-emerald-700' : index === 0 ? 'bg-slate-300' : 'bg-blue-200'}`}
                    style={{ height: `${Math.max(3, (week.count / maxTardiness) * 72)}%` }}
                  />
                </div>
                <div className="mt-1 text-xs font-bold xl:text-lg">{week.weekLabel}</div>
                <div className="min-h-4 text-[11px] text-slate-600 xl:text-base">
                  {week.isCurrentWeek ? 'esta semana' : index === 0 ? 'marcha blanca' : ''}
                </div>
              </div>
            ))}
            {data.anonymousTardinessBadge > 0 && (
              <span
                className="mb-8 shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-600 xl:text-xl"
                aria-label={`${data.anonymousTardinessBadge} llegadas tarde`}
              >
                +{data.anonymousTardinessBadge}
              </span>
            )}
          </div>
          {!weeks.length && <p className="text-sm text-slate-600">Aún no hay historial semanal.</p>}
        </div>
        <p className="rounded-md bg-emerald-50 px-3 py-1.5 text-center text-sm font-bold text-emerald-800 xl:py-2 xl:text-xl">
          Racha más larga: {data.longestStreak.technicianName} ·{' '}
          {data.longestStreak.consecutiveDays} días puntual
        </p>
      </div>

      <p className="rounded-md bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-900 md:col-span-2 xl:py-2.5 xl:text-lg">
        <strong>Por mejorar:</strong> {data.tardinessCountToday} tardanzas hoy. Meta de mañana:{' '}
        {data.improvementNotice.targetTardiness} · Entrada {data.improvementNotice.entryTime}{' '}
        (tolerancia {data.improvementNotice.toleranceTime})
      </p>
    </section>
  );
}
