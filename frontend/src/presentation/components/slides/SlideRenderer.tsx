'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { ServicesData, SlideViewType } from '../../../domain/models';
import type {
  ProgramacionServicioItem,
  SimonAtencionModalidad,
  SimonServicioEstado,
  VistaProgramacionResponse,
  VistaPuntualidadDiaResponse,
  VistaPuntualidadMesResponse,
  VistaPuntualidadSemanaResponse,
} from '../../../domain/models/sprint2';
import {
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useAuthStore } from '../../../application/store/authStore';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import {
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
import { PunctualityTeamsSlide } from './PunctualityTeamsSlide';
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

function subtractDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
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
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { dataset, hydrated, hydrate } = useSimonModuleStore();
  const [rpcProgramacion, setRpcProgramacion] = useState<VistaProgramacionResponse | null>(null);
  const [rpcProgramacionOffline, setRpcProgramacionOffline] = useState(false);
  const [rpcProgramacionError, setRpcProgramacionError] = useState<string | null>(null);
  const [rpcDia, setRpcDia] = useState<VistaPuntualidadDiaResponse | null>(null);
  const [rpcSemanas, setRpcSemanas] = useState<VistaPuntualidadSemanaResponse[] | null>(null);
  const [rpcMes, setRpcMes] = useState<VistaPuntualidadMesResponse | null>(null);

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  const pinnedWeek1 =
    dataset.configuracion.semanas_puntualidad_tv?.primera || mondayOfWeek(limaTodayKey());
  const pinnedWeek2 =
    dataset.configuracion.semanas_puntualidad_tv?.segunda || subtractDaysISO(pinnedWeek1, 7);
  const pinnedMonth = dataset.configuracion.mes_puntualidad_tv;

  // Para "Servicios de hoy" y "Próximos servicios" consulta RP-TECH RPC `simon_vista_programacion`.
  // Contrato v1.2: si RP-TECH falla, conserva los últimos datos y marca sin conexión (nunca datos de ejemplo).
  useEffect(() => {
    if (
      !isSupabaseConfigured ||
      !isAuthenticated ||
      (tipo !== 'servicios' && tipo !== 'proximos_servicios')
    ) {
      return;
    }
    let cancelled = false;
    const fetchProgramacion = () => {
      supabaseModuleRepository
        .getVistaProgramacion(screenCode)
        .then((res) => {
          if (!cancelled && res) {
            setRpcProgramacion(res);
            setRpcProgramacionOffline(false);
            setRpcProgramacionError(null);
          }
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn('[RP-TECH] simon_vista_programacion:', msg);
          if (!cancelled) {
            setRpcProgramacionOffline(true);
            setRpcProgramacionError(msg);
          }
        });
    };
    fetchProgramacion();
    const timer = window.setInterval(fetchProgramacion, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isAuthenticated, tipo, screenCode]);

  // Para "Puntualidad de hoy" y "Puntualidad por equipo" consulta RP-TECH RPC `simon_vista_puntualidad_dia`.
  useEffect(() => {
    if (
      !isSupabaseConfigured ||
      !isAuthenticated ||
      (tipo !== 'puntualidad' && tipo !== 'puntualidad_equipos')
    ) {
      return;
    }
    let cancelled = false;
    const fetchDia = () => {
      supabaseModuleRepository
        .getVistaPuntualidadDia(screenCode)
        .then((res) => {
          if (!cancelled && res) setRpcDia(res);
        })
        .catch((err: unknown) => {
          console.warn('[RP-TECH] simon_vista_puntualidad_dia:', err);
          if (!cancelled) setRpcDia(null);
        });
    };
    fetchDia();
    const timer = window.setInterval(fetchDia, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isAuthenticated, tipo, screenCode]);

  // Para "Puntualidad semanal" consulta RP-TECH RPC `simon_vista_puntualidad_semana` (2 semanas paginadas).
  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated || tipo !== 'puntualidad_semana') return;
    let cancelled = false;
    const Mondays = pinnedWeek2 && pinnedWeek2 !== pinnedWeek1 ? [pinnedWeek1, pinnedWeek2] : [pinnedWeek1];
    Promise.all(
      Mondays.map((lunes) =>
        supabaseModuleRepository.getVistaPuntualidadSemana(screenCode, lunes).catch(() => null),
      ),
    )
      .then((results) => {
        if (cancelled) return;
        const valid = results.filter((item): item is VistaPuntualidadSemanaResponse => Boolean(item));
        setRpcSemanas(valid.length > 0 ? valid : null);
      })
      .catch(() => {
        if (!cancelled) setRpcSemanas(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, tipo, screenCode, pinnedWeek1, pinnedWeek2]);

  // Para "Puntualidad mensual" consulta RP-TECH RPC `simon_vista_puntualidad_mes`.
  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated || tipo !== 'puntualidad_mes') return;
    let cancelled = false;
    supabaseModuleRepository
      .getVistaPuntualidadMes(undefined, pinnedMonth?.anio, pinnedMonth?.mes)
      .then((res) => {
        if (!cancelled && res) setRpcMes(res);
      })
      .catch(() => {
        if (!cancelled) setRpcMes(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, tipo, pinnedMonth?.anio, pinnedMonth?.mes]);

  const programacionData = useMemo<VistaProgramacionResponse>(() => {
    if (rpcProgramacion) return rpcProgramacion;
    if (isSupabaseConfigured) {
      return {
        fecha: limaTodayKey(),
        fuente: 'rptech',
        indicadores: {
          servicios_hoy: 0,
          urgentes: 0,
          atendiendo: 0,
          sin_tecnico: 0,
          por_llamar: 0,
          por_cotizar: 0,
        },
        servicios: [],
      };
    }
    return data?.services
      ? mapLegacyServicesToProgramacion(data.services, limaTodayKey())
      : computeVistaProgramacion(dataset);
  }, [rpcProgramacion, data?.services, dataset]);

  const programacionEsEjemplo = !isSupabaseConfigured && !rpcProgramacion && !data?.services;
  const diaData = useMemo(
    () => rpcDia ?? computeVistaPuntualidadDia(dataset),
    [rpcDia, dataset],
  );
  const semanaPages = useMemo(() => {
    if (rpcSemanas && rpcSemanas.length > 0) return rpcSemanas;
    const pages = [computeVistaPuntualidadSemana(dataset, pinnedWeek1)];
    if (pinnedWeek2 && pinnedWeek2 !== pinnedWeek1) {
      pages.push(computeVistaPuntualidadSemana(dataset, pinnedWeek2));
    }
    return pages;
  }, [rpcSemanas, dataset, pinnedWeek1, pinnedWeek2]);
  const mesData = useMemo(() => {
    const local = computeVistaPuntualidadMes(dataset, pinnedMonth?.anio, pinnedMonth?.mes);
    if (!rpcMes) return local;
    // Si el RPC no trae porcentajes pero el dataset local sí tiene datos, mostrar los datos locales.
    const rpcHasData = rpcMes.personas.some((p) => p.porcentajes.some((v) => v !== null));
    const localHasData = local.personas.some((p) => p.porcentajes.some((v) => v !== null));
    if (!rpcHasData && localHasData) return local;
    return rpcMes;
  }, [rpcMes, dataset, pinnedMonth?.anio, pinnedMonth?.mes]);
  const rankingData = useMemo(
    () => computeRankingMes(dataset, isSupabaseConfigured ? data?.services?.items : undefined),
    [dataset, data?.services?.items],
  );

  if (!data || !currentView) return null;

  switch (tipo) {
    case 'servicios':
      return (
        <ServicesSlideV2
          data={programacionData}
          esEjemplo={programacionEsEjemplo}
          sinConexion={rpcProgramacionOffline}
          sinConexionDetalle={rpcProgramacionError}
        />
      );
    case 'proximos_servicios':
      return <UpcomingServicesSlideV2 data={programacionData} />;
    case 'puntualidad':
      return <PunctualityTodaySlideV2 data={diaData} />;
    case 'puntualidad_semana':
      return <PunctualityWeekSlideV2 data={semanaPages[0]} weeks={semanaPages} />;
    case 'puntualidad_mes':
      return <PunctualityMonthSlideV2 data={mesData} />;
    case 'puntualidad_equipos':
      return <PunctualityTeamsSlide data={diaData} />;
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
      return (
        <ServicesSlideV2
          data={programacionData}
          esEjemplo={programacionEsEjemplo}
          sinConexion={rpcProgramacionOffline}
          sinConexionDetalle={rpcProgramacionError}
        />
      );
  }
};
