'use client';

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  getRotationElapsed,
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import { useCurrentDateTime } from '../../../application/hooks/useCurrentDateTime';
import type { SlideViewType } from '../../../domain/models';
import {
  computeVistaPuntualidadMes,
  limaTodayKey,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';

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

const MONTHS_FULL = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function formatDateParen(iso: string): string {
  const [y, m, d] = iso.split('-');
  const mon = MONTHS_SHORT[Math.max(0, Math.min(11, Number(m) - 1))];
  return `(${d} ${mon} ${y})`;
}

function PlaybackProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let animation: Animation | undefined;

    const syncProgress = (state: ReturnType<typeof useScreenPlayerStore.getState>) => {
      animation?.cancel();
      const { rotationClock, secondsPerSlide } = state;
      const duration = secondsPerSlide * 1000;
      const elapsed = Math.min(duration, getRotationElapsed(rotationClock, performance.now()));
      const transform = `scaleX(${elapsed / duration})`;
      bar.style.transform = transform;
      if (rotationClock.startedAt === null || elapsed >= duration || !bar.animate) return;

      animation = bar.animate([{ transform }, { transform: 'scaleX(1)' }], {
        duration: duration - elapsed,
        fill: 'forwards',
        easing: 'linear',
      });
    };

    const unsubscribe = useScreenPlayerStore.subscribe((state, previous) => {
      if (state.rotationClock !== previous.rotationClock || !bar.animate) syncProgress(state);
    });
    syncProgress(useScreenPlayerStore.getState());

    return () => {
      unsubscribe();
      animation?.cancel();
    };
  }, []);

  return (
    <div className="relative h-1 w-full overflow-hidden bg-slate-100 sm:h-1.5">
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-[#E6007E] shadow-[0_0_8px_#E6007E]"
      />
    </div>
  );
}

interface ScreenHeaderProps {
  title: string;
  /** Vista fija (páginas de prueba). Sin valor, usa la vista que rota en la TV. */
  viewTipo?: SlideViewType;
}

// Orden de las vistas en la TV; se usa para el número de vista en páginas de prueba.
const VIEW_ORDER: SlideViewType[] = [
  'servicios',
  'ranking',
  'puntualidad',
  'puntualidad_semana',
  'puntualidad_mes',
  'meta',
  'anuncio',
  'actividades',
];

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, viewTipo }) => {
  const { storeSlide, storeTotal, storeView, paused } = useScreenPlayerStore(
    useShallow((state) => ({
      storeSlide: state.currentSlide,
      storeTotal: state.totalSlides,
      storeView: selectCurrentView(state),
      paused: state.isPaused || state.isEditingServices,
    })),
  );
  const currentView = viewTipo ? { ...storeView, tipo: viewTipo } : storeView;
  const currentSlide = viewTipo ? VIEW_ORDER.indexOf(viewTipo) + 1 : storeSlide;
  const totalSlides = viewTipo ? VIEW_ORDER.length : storeTotal;
  const dataset = useSimonModuleStore((s) => s.dataset);
  const currentDateTime = useCurrentDateTime();

  const todayISO = limaTodayKey();
  const mesInfo = useMemo(() => {
    const pinned = dataset.configuracion.mes_puntualidad_tv;
    return computeVistaPuntualidadMes(dataset, pinned?.anio, pinned?.mes);
  }, [dataset]);

  const isPunctualityView =
    currentView.tipo === 'puntualidad' ||
    currentView.tipo === 'puntualidad_semana' ||
    currentView.tipo === 'puntualidad_mes';

  const areaLabel = isPunctualityView ? 'Personal GO Service' : 'Soporte técnico';

  let displayTitle = currentView.title || title;
  if (currentView.tipo === 'servicios') {
    displayTitle = `Servicios de hoy · ${formatDateParen(todayISO).slice(1, -1)}`;
  } else if (currentView.tipo === 'puntualidad') {
    displayTitle = `Puntualidad de hoy ${formatDateParen(todayISO)}`;
  } else if (currentView.tipo === 'puntualidad_semana') {
    displayTitle = 'Puntualidad semanal';
  } else if (currentView.tipo === 'puntualidad_mes') {
    const monthName = MONTHS_FULL[Math.max(0, Math.min(11, mesInfo.mes - 1))];
    const suffix = mesInfo.periodo === 'cerrado' ? 'Cerrado' : 'En curso';
    displayTitle = `Puntualidad mensual · ${monthName} ${mesInfo.anio} (${suffix})`;
  }

  const playbackStatus = paused ? 'En pausa' : 'Reproduciendo';

  return (
    <header className="relative z-20 w-full border-b border-slate-200 bg-white backdrop-blur-md">
      <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6">
        {/* Brand section */}
        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/go-service-latam.png"
            alt="GO Service LATAM"
            width={1103}
            height={285}
            className="h-auto w-24 shrink-0 sm:w-28 xl:w-40"
          />
          <span className="hidden whitespace-nowrap border-l border-slate-200 pl-3 font-bold text-slate-800 lg:inline text-[clamp(0.8rem,1.05vw,1.45rem)]">
            {areaLabel}
          </span>
        </div>

        {/* Center View Title (Visible on md and larger, never collides with sides) */}
        <div className="hidden min-w-0 flex-1 px-2 text-center md:block">
          <h1 className="truncate font-extrabold tracking-tight text-slate-900 text-[clamp(1rem,1.55vw,2.1rem)]">
            {displayTitle}
          </h1>
        </div>

        {/* Right Status & Meta (never wraps) */}
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-3 md:gap-4">
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-bold text-[clamp(0.72rem,0.95vw,1.25rem)] ${
              paused ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full xl:h-2.5 xl:w-2.5 ${
                paused ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            {playbackStatus}
          </span>

          <span className="shrink-0 whitespace-nowrap border-l border-slate-200 pl-2.5 font-black tabular-nums text-slate-900 sm:pl-3 text-[clamp(0.95rem,1.45vw,1.9rem)]">
            {currentSlide}/{totalSlides}
          </span>

          <span className="hidden shrink-0 whitespace-nowrap border-l border-slate-200 pl-2.5 font-bold tabular-nums text-slate-700 sm:inline sm:pl-3 text-[clamp(0.72rem,1vw,1.3rem)]">
            {currentDateTime}
          </span>
        </div>
      </div>

      {/* Mobile Title Bar */}
      <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-center md:hidden">
        <h1 className="text-base font-extrabold text-slate-900">{displayTitle}</h1>
      </div>

      <PlaybackProgress />
    </header>
  );
};
