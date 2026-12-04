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
  const mesInfo = useMemo(() => computeVistaPuntualidadMes(dataset), [dataset]);

  const isPunctualityView =
    currentView.tipo === 'puntualidad' ||
    currentView.tipo === 'puntualidad_semana' ||
    currentView.tipo === 'puntualidad_mes';

  const areaLabel = isPunctualityView ? 'Personal GO Service' : 'Soporte técnico';

  let displayTitle = currentView.title || title;
  if (currentView.tipo === 'servicios') {
    displayTitle = `Servicios de hoy ${formatDateParen(todayISO)}`;
  } else if (currentView.tipo === 'puntualidad') {
    displayTitle = `Puntualidad de hoy ${formatDateParen(todayISO)}`;
  } else if (currentView.tipo === 'puntualidad_semana') {
    displayTitle = 'Puntualidad semanal';
  } else if (currentView.tipo === 'puntualidad_mes') {
    const monthName = MONTHS_FULL[Math.max(0, Math.min(11, mesInfo.mes - 1))];
    const suffix =
      mesInfo.periodo === 'cerrado'
        ? 'Cerrado'
        : `Parcial al ${mesInfo.al ? mesInfo.al.slice(8) : ''} ${MONTHS_SHORT[Math.max(0, Math.min(11, mesInfo.mes - 1))]}`;
    displayTitle = `Puntualidad mensual · ${monthName} ${mesInfo.anio} (${suffix})`;
  }

  const playbackStatus = paused ? 'En pausa' : 'Reproduciendo';

  return (
    <header className="relative z-20 w-full border-b border-slate-200 bg-white backdrop-blur-md">
      <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        {/* Brand section */}
        <div className="flex min-w-0 items-center gap-2 md:gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/go-service-latam.png"
            alt="GO Service LATAM"
            width={1103}
            height={285}
            className="h-auto w-24 shrink-0 sm:w-32 xl:w-40"
          />
          <span className="hidden whitespace-nowrap border-l border-slate-200 pl-3 font-bold text-slate-800 min-[900px]:inline text-[clamp(0.875rem,1.25vw,1.625rem)]">
            {areaLabel}
          </span>
        </div>

        {/* Center View Title (Visible on md and larger) */}
        <div className="hidden min-w-0 text-center md:block">
          <h1 className="truncate font-extrabold tracking-tight text-slate-900 text-[clamp(1.125rem,1.8vw,2.25rem)]">
            {displayTitle}
          </h1>
        </div>

        {/* Right Status & Meta */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3 md:justify-end md:gap-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold text-[clamp(0.75rem,1.05vw,1.35rem)] ${
              paused ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${paused ? 'bg-amber-500' : 'bg-emerald-500'}`}
            />
            {playbackStatus}
          </span>

          <span className="border-l border-slate-200 pl-3 text-base font-black tabular-nums text-slate-900 xl:text-3xl">
            {currentSlide}/{totalSlides}
          </span>

          <span className="hidden border-l border-slate-200 pl-3 text-xs font-bold tabular-nums text-slate-700 sm:inline xl:text-xl">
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
