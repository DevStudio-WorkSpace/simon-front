'use client';

import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Monitor,
  UserX,
  Wrench,
} from 'lucide-react';
import type {
  ProgramacionServicioItem,
  SimonAtencionModalidad,
  SimonPrioridadNivel,
  VistaProgramacionResponse,
} from '../../../domain/models/sprint2';
import {
  addDaysISO,
  cleanClientName,
  limaTodayKey,
  mondayOfWeek,
  splitClientCity,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import type { FiltroFechaServicios } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

const PAGE_SIZE = 11;

const PILL_BASE =
  'inline-flex min-w-[7.5em] max-w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 font-extrabold leading-tight text-[clamp(0.7rem,1.05vw,1.3rem)]';

const FILTRO_FECHA_LABEL: Record<FiltroFechaServicios, string> = {
  hoy: 'Hoy',
  manana: 'Mañana',
  semana: 'Semana',
  por_agendar: 'Por agendar',
  todas: 'Todas',
};

function plural(n: number, singular: string, pluralForm: string) {
  return n === 1 ? singular : pluralForm;
}

function cleanBlank(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '–') return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'sin asignar' || lower === 'no asignado') return null;
  return trimmed;
}

function matchesFecha(fecha: string, filtro: FiltroFechaServicios, today: string): boolean {
  switch (filtro) {
    case 'hoy':
      return fecha === today;
    case 'manana':
      return fecha === addDaysISO(today, 1);
    case 'semana': {
      const monday = mondayOfWeek(today);
      return Boolean(fecha) && fecha >= monday && fecha <= addDaysISO(monday, 6);
    }
    case 'por_agendar':
      return !fecha;
    case 'todas':
      return true;
  }
}

function parseOrderNum(item: ProgramacionServicioItem): number {
  if (item.numero_orden) {
    const match = item.numero_orden.match(/\d+/);
    if (match) return Number.parseInt(match[0], 10);
  }
  return item.n;
}

function formatOrderBadge(item: ProgramacionServicioItem): string {
  if (item.numero_orden && item.numero_orden.trim().length > 0) {
    return item.numero_orden.trim().startsWith('#')
      ? item.numero_orden.trim()
      : `#${item.numero_orden.trim()}`;
  }
  return `#${String(item.n).padStart(4, '0')}`;
}

function ModalityIcon({ atencion }: { atencion: SimonAtencionModalidad }) {
  const cls = 'h-4 w-4 shrink-0 text-slate-500 xl:h-5 xl:w-5';
  if (atencion === 'remoto') return <Monitor className={cls} aria-label="Remoto" />;
  if (atencion === 'local') return <Wrench className={cls} aria-label="Taller" />;
  return <MapPin className={cls} aria-label="Visita" />;
}

function resolvePriorityLevel(item: ProgramacionServicioItem): SimonPrioridadNivel {
  if (item.prioridad_nivel) return item.prioridad_nivel;
  return item.prioridad === 'urgente' ? 'alta' : 'programada';
}

const PRIORITY_RANK: Record<SimonPrioridadNivel, number> = {
  critica: 0,
  alta: 1,
  media: 2,
  programada: 3,
};

function PriorityPill({ item }: { item: ProgramacionServicioItem }) {
  const level = resolvePriorityLevel(item);
  const iconCls = 'h-[1em] w-[1em] shrink-0';
  switch (level) {
    case 'critica':
      return (
        <span className={`${PILL_BASE} bg-red-600 text-white`}>
          <AlertTriangle className={iconCls} aria-hidden />
          Crítica
        </span>
      );
    case 'alta':
      return (
        <span className={`${PILL_BASE} bg-red-100 text-red-700`}>
          <AlertTriangle className={iconCls} aria-hidden />
          Alta
        </span>
      );
    case 'media':
      return (
        <span className={`${PILL_BASE} bg-amber-100 text-amber-800`}>
          Media
        </span>
      );
    case 'programada':
    default:
      return <span className="font-medium text-slate-700">Programada</span>;
  }
}

function StatePill({ item }: { item: ProgramacionServicioItem }) {
  const iconCls = 'h-[1em] w-[1em] shrink-0';
  const code = (item.estado_codigo || item.estado || 'programado').toLowerCase();
  const label =
    item.estado_texto?.trim() ||
    (code === 'atendiendo'
      ? 'Atendiendo'
      : code === 'espera_repuesto'
        ? 'Espera de repuesto'
        : code === 'espera_respuesta'
          ? 'Espera de respuesta'
          : code === 'en_espera'
            ? item.motivo_espera || 'En espera'
            : code === 'cotizado' || code === 'cotizar'
              ? 'Cotizado'
              : code === 'sin_tecnico'
                ? 'Sin técnico'
                : code === 'terminado'
                  ? 'Terminado'
                  : 'Programado');

  if (code === 'atendiendo') {
    return (
      <span className={`${PILL_BASE} bg-sky-100 text-sky-800`}>
        <Wrench className={iconCls} aria-hidden />
        {label}
      </span>
    );
  }
  if (code === 'espera_repuesto' || code === 'espera_respuesta' || code === 'en_espera') {
    return (
      <span className={`${PILL_BASE} bg-amber-100 text-amber-900`} title={item.motivo_espera ?? undefined}>
        <Clock className={iconCls} aria-hidden />
        {label}
      </span>
    );
  }
  if (code === 'cotizado' || code === 'cotizar') {
    return (
      <span className={`${PILL_BASE} bg-indigo-100 text-indigo-800`}>
        <Clock className={iconCls} aria-hidden />
        {label}
      </span>
    );
  }
  if (code === 'sin_tecnico') {
    return (
      <span className={`${PILL_BASE} bg-purple-100 text-purple-800`}>
        <UserX className={iconCls} aria-hidden />
        {label}
      </span>
    );
  }
  if (code === 'terminado') {
    return (
      <span className={`${PILL_BASE} bg-emerald-100 text-emerald-700`}>
        <CheckCircle2 className={iconCls} aria-hidden />
        {label}
      </span>
    );
  }
  return (
    <span className={`${PILL_BASE} bg-slate-200/90 text-slate-800`}>
      <CalendarClock className={iconCls} aria-hidden />
      {label}
    </span>
  );
}

function getServiceLocation(item: ProgramacionServicioItem): { client: string; location: string | null } {
  const directLocation = cleanBlank(item.ubicacion);
  if (directLocation) {
    return { client: item.cliente, location: directLocation };
  }
  const split = splitClientCity(item.cliente);
  return { client: split.client, location: split.city || null };
}

function KpiCard({
  value,
  label,
  cardClass,
  valueClass,
  labelClass,
}: {
  value: number;
  label: string;
  cardClass: string;
  valueClass: string;
  labelClass: string;
}) {
  return (
    <div
      className={`flex min-w-0 items-center justify-center gap-2 rounded-xl border px-3 py-1.5 shadow-sm md:gap-2.5 md:rounded-2xl md:px-3.5 md:py-2 xl:gap-4 xl:px-5 xl:py-3 ${cardClass}`}
    >
      <span
        className={`shrink-0 font-extrabold leading-none tabular-nums text-[clamp(1.5rem,2.8vw,4.25rem)] ${valueClass}`}
      >
        {value}
      </span>
      <span
        className={`truncate whitespace-nowrap font-bold leading-tight tracking-tight text-[clamp(0.78rem,1.25vw,1.85rem)] ${labelClass}`}
      >
        {label}
      </span>
    </div>
  );
}

export function ServicesSlideV2({
  data,
  esEjemplo = false,
  sinConexion = false,
  sinConexionDetalle = null,
}: {
  data: VistaProgramacionResponse;
  /** Muestra "Datos de ejemplo" en el pie cuando los datos no vienen de Supabase. */
  esEjemplo?: boolean;
  /** Muestra aviso de sin conexión cuando falla la consulta a RP-TECH. */
  sinConexion?: boolean;
  /** Detalle del error devuelto por RP-TECH (p. ej. 42501 o pantalla no vinculada). */
  sinConexionDetalle?: string | null;
}) {
  const pageIndex = useScreenPlayerStore((s) => s.pageIndex);
  const setServicesPages = useScreenPlayerStore((s) => s.setServicesPages);
  const setServiciosHoyPages = useScreenPlayerStore((s) => s.setServiciosHoyPages);
  const setPageIndex = useScreenPlayerStore((s) => s.setPageIndex);

  const today = data.fecha || limaTodayKey();

  // Solo servicios vigentes de hoy (fecha <= hoy). Futuros y sin fecha se muestran en "Próximos servicios y por agendar".
  // Filtro elegido en el admin (Servicios de hoy). Sin filtro guardado = "Hoy", como antes.
  const filtro = useScreenPlayerStore(
    (s) => s.viewsConfig.find((v) => v.tipo === 'servicios')?.filtroServicios,
  );
  const todayServices = data.servicios
    .filter((s) => matchesFecha(s.fecha, filtro?.fecha ?? 'hoy', today))
    .filter((s) => !filtro?.ciudad || getServiceLocation(s).location === filtro.ciudad)
    .sort((a, b) => {
      // 1. Ya atendidos (terminados) siempre al final
      const aDone = a.estado === 'terminado' ? 1 : 0;
      const bDone = b.estado === 'terminado' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;

      // 2. Prioridad v1.4: crítica -> alta -> media -> programada
      const aPrio = PRIORITY_RANK[resolvePriorityLevel(a)];
      const bPrio = PRIORITY_RANK[resolvePriorityLevel(b)];
      if (aPrio !== bPrio) return aPrio - bPrio;

      // 3. Pendientes / sin atender antes que los que ya están en atención
      const aInProgress = a.estado === 'atendiendo' ? 1 : 0;
      const bInProgress = b.estado === 'atendiendo' ? 1 : 0;
      if (aInProgress !== bInProgress) return aInProgress - bInProgress;

      // 4. Por hora del día (más temprana primero; sin hora después)
      const aTime = cleanBlank(a.hora);
      const bTime = cleanBlank(b.hora);
      if (aTime !== bTime) {
        if (!aTime) return 1;
        if (!bTime) return -1;
        return aTime.localeCompare(bTime);
      }

      return parseOrderNum(a) - parseOrderNum(b);
    });

  const totalPages = Math.max(1, Math.ceil(todayServices.length / PAGE_SIZE));

  useEffect(() => {
    setServicesPages(totalPages);
    setServiciosHoyPages(totalPages);
  }, [totalPages, setServicesPages, setServiciosHoyPages]);

  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const startIdx = safePageIndex * PAGE_SIZE;
  const pageItems = todayServices.slice(startIdx, startIdx + PAGE_SIZE);

  const totalToday = todayServices.length;
  const urgentCount = todayServices.filter((s) => {
    const lvl = resolvePriorityLevel(s);
    return lvl === 'critica' || lvl === 'alta';
  }).length;
  const criticasCount =
    data.indicadores.criticas ??
    todayServices.filter((s) => resolvePriorityLevel(s) === 'critica').length;
  const inProgressCount = todayServices.filter((s) => s.estado === 'atendiendo').length;
  const unassignedCount = todayServices.filter((s) => !cleanBlank(s.tecnico)).length;

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-2.5 xl:gap-3.5">
      {/* KPI Cards: 2x2 en celular, 1 sola fila desde 768px (TV y PC) */}
      <div className="shrink-0 grid grid-cols-2 gap-2 md:grid-cols-4 lg:gap-3 xl:gap-4">
        <KpiCard
          value={totalToday}
          label={plural(totalToday, 'servicio hoy', 'servicios hoy')}
          cardClass="border-slate-200/80 bg-gradient-to-br from-slate-100 to-blue-50"
          valueClass="text-slate-950"
          labelClass="text-slate-900"
        />
        <KpiCard
          value={urgentCount}
          label={plural(urgentCount, 'urgente', 'urgentes')}
          cardClass="border-red-100 bg-gradient-to-br from-red-100/80 to-rose-50"
          valueClass="text-red-600"
          labelClass="text-red-600"
        />
        <KpiCard
          value={inProgressCount}
          label="en atención"
          cardClass="border-blue-100 bg-gradient-to-br from-blue-100/80 to-sky-50"
          valueClass="text-blue-700"
          labelClass="text-blue-700"
        />
        <KpiCard
          value={unassignedCount}
          label="sin técnico"
          cardClass="border-purple-100 bg-gradient-to-br from-purple-100/80 to-fuchsia-50"
          valueClass="text-purple-700"
          labelClass="text-purple-700"
        />
      </div>

      {/* Main Table */}
      <div className="flex min-h-0 flex-1 flex-col overflow-auto rounded-xl border border-slate-200 bg-white">
        {pageItems.length > 0 ? (
          <table className="w-full min-w-[660px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[8%]" />
              <col className="w-[21%]" />
              <col className="w-[22%]" />
              <col className="w-[14%]" />
              <col className="w-[10%]" />
              <col className="w-[11%]" />
              <col className="w-[14%]" />
            </colgroup>
            <thead>
              <tr className="border-b-2 border-blue-100 bg-white font-extrabold text-slate-900 text-[clamp(0.78rem,1.25vw,1.5rem)]">
                <th className="px-4 py-1 xl:py-1.5">N°</th>
                <th className="px-2 py-1 pl-8 xl:py-1.5 xl:pl-11">Cliente</th>
                <th className="px-2 py-1 xl:py-1.5">Servicio</th>
                <th className="px-2 py-1 text-center xl:py-1.5">Técnico</th>
                <th className="px-2 py-1 text-center xl:py-1.5">Hora</th>
                <th className="px-2 py-1 text-center xl:py-1.5">Prioridad</th>
                <th className="px-3 py-1 text-center xl:py-1.5">Estado</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item) => {
                const tech = cleanBlank(item.tecnico);
                const machine = cleanBlank(item.maquina);
                const time = cleanBlank(item.hora);
                const baseService = item.servicio_alias?.trim() || item.servicio;
                const serviceLabel = machine ? `${baseService} (${machine})` : baseService;

                return (
                  <tr
                    key={`${item.numero_orden ?? item.n}-${item.cliente}-${item.fecha}`}
                    className="h-[clamp(1.85rem,4.6vh,3.4rem)] border-t border-slate-100 leading-tight even:bg-blue-50/60 text-[clamp(0.75rem,1.2vw,1.45rem)]"
                  >
                    <td className="whitespace-nowrap px-3 py-1 font-bold tabular-nums text-slate-900 xl:px-4 xl:py-1.5">
                      {formatOrderBadge(item)}
                    </td>
                    <td className="px-2 py-1 xl:py-1.5">
                      <div className="flex min-w-0 items-center gap-2 xl:gap-2.5">
                        <ModalityIcon atencion={item.atencion} />
                        <span className="truncate font-medium text-slate-800">
                          {cleanClientName(getServiceLocation(item).client)}
                          {getServiceLocation(item).location && (
                            <span className="font-extrabold text-slate-950">
                              {' '}
                              ({getServiceLocation(item).location})
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="truncate px-2 py-1 font-medium text-slate-800 xl:py-2">
                      {serviceLabel}
                    </td>
                    <td className="px-2 py-1 text-center xl:py-2">
                      {tech ? (
                        <span className="font-extrabold text-slate-900">{tech}</span>
                      ) : (
                        <span className={`${PILL_BASE} bg-purple-100 text-purple-700`}>
                          <UserX className="h-[1em] w-[1em] shrink-0" aria-hidden />
                          Sin asignar
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1 text-center font-medium tabular-nums text-slate-800 xl:py-2">
                      {time ? (
                        time
                      ) : (
                        <span className={`${PILL_BASE} bg-amber-100 text-amber-800`}>
                          <Clock className="h-[1em] w-[1em] shrink-0" aria-hidden />
                          Por confirmar
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1 text-center xl:py-2">
                      <PriorityPill item={item} />
                    </td>
                    <td className="px-3 py-1 text-center xl:py-2">
                      <StatePill item={item} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full min-h-[260px] items-center justify-center p-8 text-center">
            <p className="text-lg font-semibold text-slate-500 xl:text-2xl">
              No hay servicios programados o pendientes para mostrar hoy.
            </p>
          </div>
        )}
      </div>

      {/* Footer: leyenda · datos de ejemplo · urgente · paginación y conteo */}
      <div className="shrink-0 flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap border-t border-slate-200 px-2 pt-2 font-medium text-slate-700 text-[clamp(0.66rem,0.95vw,1.2rem)] xl:pt-2.5">
        <div className="flex flex-nowrap items-center gap-2 xl:gap-3">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-600 xl:h-5 xl:w-5" /> Visita
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="h-4 w-4 text-slate-600 xl:h-5 xl:w-5" /> Remoto
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-slate-600 xl:h-5 xl:w-5" /> Taller
          </span>
        </div>

        {sinConexion && (
          <span
            className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-bold text-amber-800"
            title={sinConexionDetalle ?? undefined}
          >
            Sin conexión con RP-TECH{sinConexionDetalle ? `: ${sinConexionDetalle}` : ''}
          </span>
        )}
        {!sinConexion && esEjemplo && <span className="italic text-slate-700">Datos de ejemplo</span>}
        {criticasCount > 0 && (
          <span className="rounded-md border border-red-300 bg-red-600 px-2 py-0.5 font-bold text-white">
            {criticasCount} {plural(criticasCount, 'crítica', 'críticas')}
          </span>
        )}
        {(data.indicadores.espera_repuesto ?? 0) > 0 && (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
            {data.indicadores.espera_repuesto} esp. repuesto
          </span>
        )}
        {(data.indicadores.espera_respuesta ?? 0) > 0 && (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
            {data.indicadores.espera_respuesta} esp. respuesta
          </span>
        )}
        {(data.indicadores.por_cotizar ?? 0) > 0 && (
          <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-bold text-indigo-800">
            {data.indicadores.por_cotizar} cotizado
          </span>
        )}

        <span className="inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 font-bold text-slate-800">
          Filtro: {FILTRO_FECHA_LABEL[filtro?.fecha ?? 'hoy']}
          {filtro?.ciudad ? ` · ${filtro.ciudad}` : ''}
        </span>

        {urgentCount > 0 ? (
          <span className="animate-pulse rounded-md border border-red-300 bg-red-50 px-2 py-0.5 font-bold text-red-700">
            ⚠ {urgentCount} {plural(urgentCount, 'urgente', 'urgentes')}: máquina parada
          </span>
        ) : (
          <span className="text-slate-500">Sin urgentes</span>
        )}

        <div className="flex flex-nowrap items-center gap-2 xl:gap-3">
          <span className="italic text-red-600">Urgente = máquina parada</span>
          <span className="text-slate-300">|</span>
          {totalPages > 1 && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPageIndex(safePageIndex - 1)}
                disabled={safePageIndex <= 0}
                aria-label="Página anterior"
                className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPageIndex(safePageIndex + 1)}
                disabled={safePageIndex >= totalPages - 1}
                aria-label="Página siguiente"
                className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
