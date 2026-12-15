'use client';

import React, { useLayoutEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CalendarDays } from 'lucide-react';
import {
  getRotationElapsed,
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useCurrentDateTime } from '../../../application/hooks/useCurrentDateTime';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import type { SlideViewType } from '../../../domain/models';
import { limaTodayKey } from '../../../infrastructure/mocks/sprint2/attendanceEngine';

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
    // Barra de progreso bajo el encabezado: fondo plomo suave y avance en magenta.
    <div className="relative h-1 w-full overflow-hidden bg-slate-200 sm:h-1.5">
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
  'proximos_servicios',
  'puntualidad',
  'puntualidad_semana',
  'puntualidad_mes',
  'ranking',
  'meta',
  'anuncio',
  'actividades',
];

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, viewTipo }) => {
  const { storeSlide, storeTotal, storeView, paused, serviciosHoyPages, pageIndex, viewsConfig } =
    useScreenPlayerStore(
      useShallow((state) => ({
        storeSlide: state.currentSlide,
        storeTotal: state.totalSlides,
        storeView: selectCurrentView(state),
        paused: state.isPaused || state.isEditingServices,
        serviciosHoyPages: state.serviciosHoyPages,
        pageIndex: state.pageIndex,
        viewsConfig: state.viewsConfig,
      })),
    );
  const currentView = viewTipo ? { ...storeView, tipo: viewTipo } : storeView;

  // Las páginas internas de "Servicios de hoy" cuentan en el indicador global (ej. 1/5 -> 1/6).
  const extraServicePages = Math.max(0, serviciosHoyPages - 1);
  const activeViews = [...viewsConfig]
    .filter((v) => v.active)
    .sort((a, b) => a.order - b.order || a.id - b.id);
  const servicesPos = activeViews.findIndex((v) => v.tipo === 'servicios'); // 0-based
  const currentPos = activeViews.findIndex((v) => v.id === storeView?.id);

  let currentSlide = viewTipo ? VIEW_ORDER.indexOf(viewTipo) + 1 : storeSlide;
  const totalSlides = viewTipo ? VIEW_ORDER.length : storeTotal + extraServicePages;
  if (!viewTipo && extraServicePages > 0 && servicesPos !== -1) {
    if (storeView?.tipo === 'servicios') {
      currentSlide = servicesPos + 1 + pageIndex;
    } else if (currentPos > servicesPos) {
      currentSlide = storeSlide + extraServicePages;
    }
  }

  const currentDateTime = useCurrentDateTime();
  const headerBadge = useScreenPlayerStore((s) => s.headerBadge);

  const todayISO = limaTodayKey();
  const [currentYear, currentMonth] = todayISO.split('-').map(Number);
  const pinnedTvMonth = useSimonModuleStore((s) => s.dataset.configuracion.mes_puntualidad_tv);
  const displayMonth = pinnedTvMonth?.mes ?? currentMonth;
  const displayYear = pinnedTvMonth?.anio ?? currentYear;

  const isPunctualityView =
    currentView.tipo === 'puntualidad' ||
    currentView.tipo === 'puntualidad_semana' ||
    currentView.tipo === 'puntualidad_mes';

  const areaLabel = isPunctualityView ? 'Personal GO Service' : 'Soporte técnico';

  let displayTitle = currentView.title || title;
  if (currentView.tipo === 'servicios') {
    displayTitle = `Servicios de hoy · ${formatDateParen(todayISO).slice(1, -1)}`;
  } else if (currentView.tipo === 'proximos_servicios') {
    displayTitle = 'Próximos servicios y por agendar';
  } else if (currentView.tipo === 'puntualidad') {
    displayTitle = `Puntualidad de hoy ${formatDateParen(todayISO)}`;
  } else if (currentView.tipo === 'puntualidad_semana') {
    displayTitle = 'Puntualidad semanal';
  } else if (currentView.tipo === 'puntualidad_mes') {
    const monthName = MONTHS_FULL[Math.max(0, Math.min(11, (displayMonth || 1) - 1))];
    displayTitle = `Puntualidad mensual · ${monthName} ${displayYear}`;
  }

  // Solo la hora (HH:mm); la fecha ya va en el título.
  const currentTime = currentDateTime.split('·').pop()?.trim() ?? '';

  return (
    <header className="relative z-20 w-full shrink-0 bg-white">
      <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 2xl:py-3">
        {/* Brand section */}
        <div className="flex shrink-0 items-center gap-2.5 md:gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/go-service-latam.png"
            alt="GO Service LATAM"
            width={1103}
            height={285}
            className="h-auto w-20 shrink-0 sm:w-24 xl:w-40"
          />
          <span className="hidden whitespace-nowrap border-l-2 border-slate-300 pl-2.5 font-bold tracking-tight text-slate-900 md:inline md:pl-3 text-[clamp(0.85rem,1.35vw,1.9rem)]">
            {areaLabel}
          </span>
        </div>

        {/* Center View Title, entre separadores verticales */}
        <div className="hidden min-w-0 flex-1 items-center md:flex">
          <span className="hidden h-7 w-0.5 shrink-0 bg-slate-300 md:block xl:h-11" />
          <div className="flex min-w-0 flex-1 items-center justify-center gap-3 px-2">
            <h1 className="min-w-0 truncate text-center font-extrabold tracking-tight text-slate-900 text-[clamp(1rem,1.9vw,2.6rem)]">
              {displayTitle}
            </h1>
            {headerBadge && (
              <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-50 px-3 py-0.5 font-extrabold text-slate-900 ring-1 ring-emerald-200 text-[clamp(0.8rem,1.1vw,1.6rem)]">
                {headerBadge}
              </span>
            )}
          </div>
          <span className="h-7 w-0.5 shrink-0 bg-slate-300 xl:h-11" />
        </div>

        {/* Right: marca de copia (si aplica), hora y número de vista (never wraps) */}
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5 md:gap-3">
          {process.env.NEXT_PUBLIC_SIMON_FUENTE?.trim() && (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-800 text-[clamp(0.66rem,0.85vw,1.05rem)]"
              title={`Fuente forzada: ${process.env.NEXT_PUBLIC_SIMON_FUENTE}`}
            >
              Copia · RP-TECH
            </span>
          )}

          {paused && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-900 text-[clamp(0.72rem,0.95vw,1.25rem)]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500 xl:h-2.5 xl:w-2.5" />
              En pausa
            </span>
          )}

          <span className="inline-flex items-center gap-2 font-bold tabular-nums text-slate-900 text-[clamp(0.95rem,1.5vw,2rem)]">
            <CalendarDays className="h-[1.1em] w-[1.1em] shrink-0 text-[#E6007E]" aria-hidden />
            {currentTime}
          </span>

          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-bold tabular-nums text-slate-800 text-[clamp(0.85rem,1.2vw,1.6rem)]">
            {currentSlide}/{totalSlides}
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
