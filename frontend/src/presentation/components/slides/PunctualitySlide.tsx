'use client';

import { Award, Clock, Trophy } from 'lucide-react';
import type { PunctualityData } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { timeToMinutes } from '../../../lib/serviceDays';

const positions = [
  'bg-amber-100 text-amber-900',
  'bg-slate-200 text-slate-800',
  'bg-orange-100 text-orange-900',
];

const onTimePageSize = 6;

export function PunctualitySlide({ data }: { data: PunctualityData }) {
  // Orden por hora de llegada; el puesto mostrado siempre va de 1 a N.
  const onTimeRows = [...data.onTimeList]
    .sort(
      (a, b) =>
        timeToMinutes(a.arrivalTime) - timeToMinutes(b.arrivalTime) || a.position - b.position,
    )
    .map((record, index) => ({ ...record, position: index + 1 }));

  const parsedEntry = timeToMinutes(data.improvementNotice.entryTime);
  const entryMin = Number.isFinite(parsedEntry) ? parsedEntry : 9 * 60;
  const topThree = onTimeRows.slice(0, 3);
  const totalRegistered = data.onTimeCount + data.tardinessCountToday;

  const pages = Math.max(1, Math.ceil(onTimeRows.length / onTimePageSize));
  const page = useScreenPlayerStore((state) =>
    Math.min(pages - 1, Math.floor((Math.max(0, state.progressPercent) / 100) * pages)),
  );
  const visibleRows = onTimeRows.slice(page * onTimePageSize, (page + 1) * onTimePageSize);

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-2.5 sm:gap-3 xl:gap-4">
      {/* Tarjetas KPI superiores: Registrados hoy, A tiempo hoy y Tardanzas hoy */}
      <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-3 xl:gap-4">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-blue-600 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
          <h2 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
            Registrados hoy
          </h2>
          <strong className="mt-1 block font-black leading-none tabular-nums text-blue-700 text-[clamp(1.85rem,3vw,3.5rem)]">
            {totalRegistered}
          </strong>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-emerald-600 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
          <h2 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
            A tiempo hoy
          </h2>
          <strong className="mt-1 block font-black leading-none tabular-nums text-emerald-700 text-[clamp(1.85rem,3vw,3.5rem)]">
            {data.onTimeCount}
          </strong>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 border-l-amber-500 bg-white px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5">
          <h2 className="font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
            Tardanzas hoy
          </h2>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <strong className="font-black leading-none tabular-nums text-amber-600 text-[clamp(1.85rem,3vw,3.5rem)]">
              {data.tardinessCountToday}
            </strong>
            <span className="font-semibold text-slate-600 text-[clamp(0.85rem,1.05vw,1.25rem)]">
              {data.totalTardinessMinutes} min en total
            </span>
          </div>
        </div>
      </div>

      {/* Contenido principal: Llegaron a tiempo + Tardanzas por semana */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-12 xl:gap-4">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:col-span-6 xl:p-6">
          <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2 xl:mb-3">
            <h2 className="font-extrabold text-slate-900 text-[clamp(1.05rem,1.5vw,1.8rem)]">
              Llegaron a tiempo
            </h2>
            {pages > 1 && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-bold tabular-nums text-slate-700 text-[clamp(0.75rem,0.9vw,1.05rem)]">
                Página {page + 1}/{pages}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            <table className="w-full table-fixed border-collapse text-[clamp(0.9rem,1.2vw,1.45rem)]">
              <caption className="sr-only">
                Técnicos que llegaron a tiempo, ordenados por hora de llegada
              </caption>
              <thead>
                <tr className="border-b border-slate-200/90 text-left uppercase tracking-wide text-slate-500 text-[clamp(0.7rem,0.85vw,1rem)]">
                  <th scope="col" className="w-12 px-2 pb-2 text-center xl:w-16 xl:px-3">
                    N°
                  </th>
                  <th scope="col" className="px-2 pb-2 xl:px-3">
                    Técnico
                  </th>
                  <th scope="col" className="w-24 px-2 pb-2 text-right xl:w-32 xl:px-3">
                    Hora
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map(({ position, technicianName, arrivalTime }) => (
                  <tr
                    key={`${position}-${technicianName}-${arrivalTime}`}
                    className="even:bg-slate-50"
                  >
                    <td className="px-2 py-2.5 text-center align-middle xl:px-3 xl:py-3.5 2xl:py-4">
                      <span
                        className={`mx-auto grid h-7 w-7 place-items-center rounded-full font-bold text-[clamp(0.75rem,1vw,1.2rem)] xl:h-9 xl:w-9 ${positions[position - 1] ?? 'bg-slate-200 text-slate-700'}`}
                      >
                        {position}
                      </span>
                    </td>
                    <td className="truncate px-2 py-2.5 align-middle font-bold text-slate-900 xl:px-3 xl:py-3.5 2xl:py-4">
                      {technicianName}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right align-middle font-semibold tabular-nums text-slate-700 xl:px-3 xl:py-3.5 2xl:py-4">
                      <time>{arrivalTime}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.onTimeList.length && (
            <p className="py-4 text-center text-[clamp(0.9rem,1.1vw,1.25rem)] text-slate-600">
              Aún no hay llegadas a tiempo registradas.
            </p>
          )}
        </div>

        <div className="flex min-h-0 min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:col-span-6 xl:p-6">
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-slate-900 text-[clamp(1.05rem,1.5vw,1.8rem)]">
                Podio de puntualidad hoy
              </h2>
              <p className="font-medium text-slate-500 text-[clamp(0.75rem,0.95vw,1.05rem)]">
                Los primeros en llegar · entrada {data.improvementNotice.entryTime}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 font-bold text-[#E6007E] text-[clamp(0.75rem,0.95vw,1.05rem)]">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Top 3
            </span>
          </div>

          {topThree.length > 0 ? (
            <div className="my-auto mt-4 grid max-h-[420px] min-h-0 flex-1 grid-cols-3 items-end gap-3 sm:gap-4 xl:mt-6 xl:gap-5">
              {topThree.map((entry) => {
                const isFirst = entry.position === 1;
                const isSecond = entry.position === 2;
                const arrivalMin = timeToMinutes(entry.arrivalTime);
                const minsBefore =
                  Number.isFinite(arrivalMin) && arrivalMin < entryMin ? entryMin - arrivalMin : 0;

                const orderClass = isFirst ? 'order-2' : isSecond ? 'order-1' : 'order-3';

                const pedestalHeight = isFirst
                  ? 'h-[clamp(6.5rem,18vh,12rem)]'
                  : isSecond
                    ? 'h-[clamp(4.75rem,13vh,8.75rem)]'
                    : 'h-[clamp(3.75rem,10vh,6.75rem)]';

                const pedestalStyle = isFirst
                  ? 'bg-gradient-to-t from-[#c4006b] via-[#E6007E] to-[#ff4da6] text-white shadow-md'
                  : isSecond
                    ? 'bg-gradient-to-t from-slate-500 to-slate-400 text-white'
                    : 'bg-gradient-to-t from-amber-700 to-amber-500 text-white';

                const medalStyle = isFirst
                  ? 'border-pink-200 bg-pink-50 text-[#E6007E]'
                  : isSecond
                    ? 'border-slate-200 bg-slate-100 text-slate-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800';

                return (
                  <div
                    key={`${entry.position}-${entry.technicianName}`}
                    className={`flex min-w-0 flex-col items-center text-center ${orderClass}`}
                  >
                    {/* Person info above pedestal */}
                    <div className="mb-2.5 flex w-full flex-col items-center gap-1 xl:mb-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-full border xl:h-11 xl:w-11 ${medalStyle}`}
                      >
                        {isFirst ? (
                          <Trophy className="h-4 w-4 xl:h-5 xl:w-5" aria-hidden="true" />
                        ) : (
                          <Award className="h-4 w-4 xl:h-5 xl:w-5" aria-hidden="true" />
                        )}
                      </span>
                      <strong className="w-full truncate font-black text-slate-900 text-[clamp(1rem,1.45vw,1.75rem)]">
                        {entry.technicianName}
                      </strong>
                      <span className="inline-flex items-center gap-1 font-bold tabular-nums text-slate-700 text-[clamp(0.85rem,1.1vw,1.3rem)]">
                        <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        {entry.arrivalTime}
                      </span>
                      <span className="font-semibold text-emerald-700 text-[clamp(0.7rem,0.85vw,1rem)]">
                        {minsBefore > 0 ? `${minsBefore} min antes` : 'En horario'}
                      </span>
                    </div>

                    {/* Stepped podium pedestal */}
                    <div
                      className={`flex w-full flex-col items-center justify-center rounded-t-2xl ${pedestalHeight} ${pedestalStyle}`}
                    >
                      <span className="font-black leading-none tabular-nums text-[clamp(1.75rem,3vw,3.5rem)]">
                        {entry.position}°
                      </span>
                      <span className="mt-1 font-bold uppercase tracking-wider opacity-90 text-[clamp(0.65rem,0.8vw,0.9rem)]">
                        {isFirst ? 'Primero' : isSecond ? 'Segundo' : 'Tercero'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="my-auto py-8 text-center text-[clamp(0.95rem,1.15vw,1.3rem)] text-slate-600">
              Aún no hay llegadas a tiempo registradas hoy.
            </p>
          )}
        </div>
      </div>

      {/* Aviso inferior */}
      <p className="shrink-0 truncate rounded-xl border border-amber-200/80 border-l-4 border-l-amber-500 bg-white px-4 py-2.5 font-medium text-slate-800 shadow-sm text-[clamp(0.85rem,1.1vw,1.3rem)] xl:px-5 xl:py-3">
        <strong className="text-amber-700">Por mejorar:</strong> {data.tardinessCountToday}{' '}
        tardanzas hoy. Meta de mañana: {data.improvementNotice.targetTardiness} · Entrada{' '}
        {data.improvementNotice.entryTime} (tolerancia {data.improvementNotice.toleranceTime})
      </p>
    </section>
  );
}
