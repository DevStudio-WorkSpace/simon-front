import type { PunctualityData } from '../../../domain/models';
import { timeToMinutes, todayKey } from '../../../lib/serviceDays';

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

  return (
    <section className="grid w-full gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-8">
      <div className="rounded-lg bg-slate-100/75 p-4 xl:p-6">
        <h2 className="mb-3 text-lg font-extrabold xl:mb-4 xl:text-3xl">Llegaron a tiempo</h2>
        <table className="w-full border-collapse text-sm xl:text-xl">
          <caption className="sr-only">
            Técnicos que llegaron a tiempo hoy, ordenados por hora de llegada
          </caption>
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 xl:text-sm">
              <th scope="col" className="w-8 pb-2 pl-2 xl:w-10">
                N°
              </th>
              <th scope="col" className="pb-2">
                Técnico
              </th>
              <th scope="col" className="pb-2 pr-2 text-right">
                Hora
              </th>
            </tr>
          </thead>
          <tbody>
            {onTimeRows.map(({ position, technicianName, arrivalTime }) => (
              <tr key={`${technicianName}-${arrivalTime}`} className="even:bg-white/70">
                <td className="py-2 pl-2 xl:py-3">
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold xl:h-9 xl:w-9 xl:text-lg ${positions[position - 1] ?? 'bg-slate-200 text-slate-700'}`}
                  >
                    {position}
                  </span>
                </td>
                <td className="break-words py-2 pr-3 font-bold xl:py-3">{technicianName}</td>
                <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums text-slate-600 xl:py-3">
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

      <div className="flex flex-col gap-4 xl:gap-6">
        <div className="grid grid-cols-2 gap-4 xl:gap-6">
          <div className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800 xl:px-6 xl:py-5">
            <h2 className="text-sm font-bold xl:text-xl">A tiempo hoy</h2>
            <strong className="mt-1 block text-[28px] leading-tight xl:text-5xl">
              {data.onTimeCount} de {data.totalTeamCount}
            </strong>
          </div>
          <div className="rounded-lg bg-amber-50 px-4 py-3 text-amber-900 xl:px-6 xl:py-5">
            <h2 className="text-sm font-bold xl:text-xl">Tardanzas hoy</h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <strong className="text-[28px] leading-tight xl:text-5xl">
                {data.tardinessCountToday}
              </strong>
              <span className="text-xs xl:text-lg">{data.totalTardinessMinutes} min en total</span>
            </div>
          </div>
        </div>

        {data.anonymousTardinessBadge > 0 && (
          <p className="text-sm font-bold text-slate-600 xl:text-xl">
            {data.anonymousTardinessBadge} llegadas tarde hoy
          </p>
        )}
      </div>

      <p className="rounded-md bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 md:col-span-2 xl:py-3 xl:text-lg">
        <strong>Por mejorar:</strong> {data.tardinessCountToday} tardanzas hoy. Meta de mañana:{' '}
        {data.improvementNotice.targetTardiness} · Entrada {data.improvementNotice.entryTime}{' '}
        (tolerancia {data.improvementNotice.toleranceTime})
      </p>
    </section>
  );
}
