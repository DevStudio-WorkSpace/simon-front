'use client';

import React, { useLayoutEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  getRotationElapsed,
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useCurrentDateTime } from '../../../application/hooks/useCurrentDateTime';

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
    <div className="relative h-1 w-full overflow-hidden bg-slate-200/80 sm:h-1.5">
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-gradient-to-r from-[#E6007E] via-[#f02696] to-[#ff5cb4] shadow-[0_0_10px_rgba(230,0,126,0.45)]"
      />
    </div>
  );
}

interface ScreenHeaderProps {
  title: string;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title }) => {
  const { currentSlide, totalSlides, viewTitle, paused } = useScreenPlayerStore(
    useShallow((state) => ({
      currentSlide: state.currentSlide,
      totalSlides: state.totalSlides,
      viewTitle: selectCurrentView(state).title,
      paused: state.isPaused || state.isEditingServices,
    })),
  );
  const currentDateTime = useCurrentDateTime();
  const displayTitle = viewTitle || title;
  const playbackStatus = paused ? 'En pausa' : 'Reproduciendo';

  return (
    <header className="relative z-20 w-full shrink-0 border-b border-slate-200/90 bg-white/95 shadow-[0_1px_3px_rgba(15,23,42,0.04)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[2560px] items-center justify-between gap-2 px-4 py-2 sm:gap-4 sm:px-6 md:grid md:grid-cols-3 xl:px-10 xl:py-3">
        {/* Brand section */}
        <div className="flex min-w-0 items-center gap-2.5 md:gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/go-service-latam.png"
            alt="GO Service LATAM"
            width={1103}
            height={285}
            className="h-auto w-24 shrink-0 sm:w-32 xl:w-[clamp(9.5rem,11vw,14rem)]"
          />
          <span className="hidden whitespace-nowrap border-l border-slate-200 pl-3 font-semibold text-slate-700 min-[900px]:inline text-[clamp(0.85rem,1.05vw,1.25rem)]">
            Soporte técnico
          </span>
        </div>

        {/* Center View Title (Visible on md and larger) */}
        <div className="hidden min-w-0 text-center md:block">
          <h1 className="truncate font-extrabold tracking-tight text-slate-900 text-[clamp(1.25rem,2.05vw,2.45rem)] leading-tight">
            {displayTitle}
          </h1>
        </div>

        {/* Right Status & Meta */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-4 md:justify-end">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-semibold text-[clamp(0.75rem,0.9vw,1.05rem)] ${
              paused
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
            title={playbackStatus}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full xl:h-2.5 xl:w-2.5 ${paused ? 'bg-amber-500' : 'animate-pulse bg-emerald-500'}`}
            />
            <span>{playbackStatus}</span>
          </span>

          {/* Slide counter + clock */}
          <div className="flex items-center gap-3 border-l border-slate-200/90 pl-3">
            <div className="flex flex-col items-end">
              <span className="min-h-[1rem] whitespace-nowrap font-bold leading-tight tabular-nums text-slate-900 text-[clamp(0.85rem,1.15vw,1.35rem)]">
                {currentDateTime}
              </span>
              <span className="mt-0.5 font-semibold leading-none tabular-nums text-slate-500 text-[clamp(0.7rem,0.9vw,1.05rem)]">
                Vista {currentSlide}/{totalSlides}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Title Bar (Below brand on small screens < md) */}
      <div className="border-t border-slate-100 bg-slate-50/50 px-3 pt-1.5 pb-2 text-center md:hidden">
        <h1 className="text-lg font-black tracking-tight text-slate-900">{displayTitle}</h1>
      </div>

      <PlaybackProgress />
    </header>
  );
};
