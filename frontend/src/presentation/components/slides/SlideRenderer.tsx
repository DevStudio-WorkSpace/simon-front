'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { ServicesData, SlideViewType } from '../../../domain/models';
import type {
  ProgramacionServicioItem,
  SimonAtencionModalidad,
  SimonServicioEstado,
  VistaProgramacionResponse,
} from '../../../domain/models/sprint2';
import {
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import {
  addDaysISO,
  computeRankingMes,
  computeVistaProgramacion,
  computeVistaPuntualidadDia,
  computeVistaPuntualidadMes,
  computeVistaPuntualidadSemana,
  limaTodayKey,
  mondayOfWeek,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import { supabaseModuleRepository } from '../../../infrastructure/repositories/SupabaseModuleRepository';
import { ServicesSlideV2 } from './ServicesSlideV2';
import { UpcomingServicesSlideV2 } from './UpcomingServicesSlideV2';
import { PunctualityTodaySlideV2 } from './PunctualityTodaySlideV2';
import { PunctualityWeekSlideV2 } from './PunctualityWeekSlideV2';
import { PunctualityMonthSlideV2 } from './PunctualityMonthSlideV2';
import { RankingSlide } from './RankingSlide';
import { GoalSlide } from './GoalSlide';
import { AnnouncementSlide } from './AnnouncementSlide';
import { ActivitiesSlide } from './ActivitiesSlide';

function cleanOptionalField(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '–') return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'sin asignar' || lower === 'no asignado') return null;
  return trimmed;
}

function parseOrderNum(orderNumber: string | null | undefined): number {
  if (!orderNumber) return Number.MAX_SAFE_INTEGER;
  const match = orderNumber.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
}

function mapLegacyServicesToProgramacion(
  servicesData: ServicesData,
  todayISO: string,
): VistaProgramacionResponse {
  const visible = servicesData.items.filter((item) => !item.closed && !item.cancelled);

  const mapped: Omit<ProgramacionServicioItem, 'n'>[] = visible.map((item) => {
    const cleanTech = cleanOptionalField(item.technicianName);
    const cleanMachine = cleanOptionalField(item.machineModel);
    const cleanTime = cleanOptionalField(item.time);
    // 'cotizar' todavía no existe en la TV: se muestra como programado hasta definir su pantalla.
    const estado: SimonServicioEstado =
      item.state === 'espera_repuesto'
        ? 'en_espera'
        : item.state === 'cotizar'
          ? 'programado'
          : !cleanTech && item.state === 'programado'
            ? 'sin_tecnico'
            : item.state;
    const atencion: SimonAtencionModalidad = item.modality === 'taller' ? 'local' : item.modality;

    return {
      origen: 'rptech',
      numero_orden: item.orderNumber || null,
      cliente: item.clientName,
      atencion,
      servicio: item.serviceDescription,
      maquina: cleanMachine,
      tecnico: cleanTech,
      acompanante: null,
      fecha: item.serviceDate ? item.serviceDate.trim() : '',
      hora: cleanTime,
      prioridad: item.priority === 'urgente' ? 'urgente' : 'normal',
      estado,
      motivo_espera: item.waitReason ?? null,
    };
  });

  mapped.sort((a, b) => {
    const aDone = a.estado === 'terminado' ? 1 : 0;
    const bDone = b.estado === 'terminado' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    const aUrg = a.prioridad === 'urgente' ? 0 : 1;
    const bUrg = b.prioridad === 'urgente' ? 0 : 1;
    if (aUrg !== bUrg) return aUrg - bUrg;
    const aNum = parseOrderNum(a.numero_orden);
    const bNum = parseOrderNum(b.numero_orden);
    if (aNum !== bNum) return aNum - bNum;
    const aHasTime = a.hora ? 0 : 1;
    const bHasTime = b.hora ? 0 : 1;
    if (aHasTime !== bHasTime) return aHasTime - bHasTime;
    if (a.hora && b.hora && a.hora !== b.hora) return a.hora.localeCompare(b.hora);
    return a.fecha.localeCompare(b.fecha);
  });

  const servicios: ProgramacionServicioItem[] = mapped.map((s, i) => ({ n: i + 1, ...s }));
  const todayOnly = servicios.filter((s) => Boolean(s.fecha) && s.fecha <= todayISO);

  return {
    fecha: todayISO,
    fuente: 'rptech',
    indicadores: {
      servicios_hoy: todayOnly.length,
      urgentes: todayOnly.filter((s) => s.prioridad === 'urgente').length,
      atendiendo: todayOnly.filter((s) => s.estado === 'atendiendo').length,
      sin_tecnico: todayOnly.filter((s) => !s.tecnico).length,
      por_llamar: servicesData.metrics.pendingFollowupCount,
    },
    servicios,
  };
}

export function getSlideTitle(_slideIndex?: number): string {
  const store = useScreenPlayerStore.getState();
  const currentView = store.getCurrentView();
  if (currentView) return currentView.title;
  return 'SIMON';
}

interface SlideRendererProps {
  /** Vista fija (pÃ¡ginas de prueba por URL). Sin valor, usa la vista que rota en la TV. */
  viewTipo?: SlideViewType;
}

export const SlideRenderer: React.FC<SlideRendererProps> = ({ viewTipo }) => {
  const { data, currentView, screenCode } = useScreenPlayerStore(
    useShallow((state) => ({
      data: state.data,
      currentView: selectCurrentView(state),
      screenCode: state.screenCode,
    })),
  );
  const tipo = viewTipo ?? currentView?.tipo;
  const { dataset, hydrated, hydrate } = useSimonModuleStore();
  const [rpcProgramacion, setRpcProgramacion] = useState<VistaProgramacionResponse | null>(null);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  // Para "Servicios de hoy" y "Próximos servicios" consulta Supabase RPC si está disponible.
  useEffect(() => {
    if (!isSupabaseConfigured || (tipo !== 'servicios' && tipo !== 'proximos_servicios')) return;
    let cancelled = false;
    supabaseModuleRepository
      .getVistaProgramacion(screenCode)
      .then((res) => {
        if (!cancelled && res) setRpcProgramacion(res);
      })
      .catch(() => {
        // Si la funciÃ³n RPC simon_vista_programacion aÃºn no existe, usa la tabla services de Supabase.
        if (!cancelled) setRpcProgramacion(null);
      });
    return () => {
      cancelled = true;
    };
  }, [tipo, screenCode]);

  const programacionData = useMemo(() => {
    if (rpcProgramacion) return rpcProgramacion;
    if (isSupabaseConfigured && data?.services) {
      return mapLegacyServicesToProgramacion(data.services, limaTodayKey());
    }
    return computeVistaProgramacion(dataset);
  }, [rpcProgramacion, data?.services, dataset]);

  const programacionEsEjemplo = !rpcProgramacion && !(isSupabaseConfigured && data?.services);
  const diaData = useMemo(() => computeVistaPuntualidadDia(dataset), [dataset]);
  const semanaPages = useMemo(() => {
    const currentMon = mondayOfWeek(limaTodayKey());
    const prevMon = addDaysISO(currentMon, -7);
    const pinned = dataset.configuracion.semanas_puntualidad_tv;
    const firstMon = pinned?.primera || currentMon;
    const secondMon = pinned?.segunda || prevMon;
    const first = computeVistaPuntualidadSemana(dataset, firstMon);
    // Desde el admin se puede ocultar la segunda semana para acortar la rotación.
    if (dataset.configuracion.mostrar_semana_anterior_tv === false) return [first];
    return [first, computeVistaPuntualidadSemana(dataset, secondMon)];
  }, [dataset]);
  const mesData = useMemo(() => {
    const pinned = dataset.configuracion.mes_puntualidad_tv;
    return computeVistaPuntualidadMes(dataset, pinned?.anio, pinned?.mes);
  }, [dataset]);
  const rankingData = useMemo(
    () => computeRankingMes(dataset, isSupabaseConfigured ? data?.services?.items : undefined),
    [dataset, data?.services?.items],
  );

  if (!data || !currentView) return null;

  switch (tipo) {
    case 'servicios':
      return <ServicesSlideV2 data={programacionData} esEjemplo={programacionEsEjemplo} />;
    case 'proximos_servicios':
      return <UpcomingServicesSlideV2 data={programacionData} />;
    case 'puntualidad':
      return <PunctualityTodaySlideV2 data={diaData} />;
    case 'puntualidad_semana':
      return <PunctualityWeekSlideV2 data={semanaPages[0]} weeks={semanaPages} />;
    case 'puntualidad_mes':
      return <PunctualityMonthSlideV2 data={mesData} />;
    case 'ranking':
      return (
        <RankingSlide monthName={rankingData.monthName} contributors={rankingData.contributors} />
      );
    case 'meta':
      return <GoalSlide data={data.goal} />;
    case 'anuncio':
      return <AnnouncementSlide announcements={data.announcements} />;
    case 'actividades':
      return <ActivitiesSlide data={data.activities} />;
    default:
      return <ServicesSlideV2 data={programacionData} esEjemplo={programacionEsEjemplo} />;
  }
};
