'use client';

import React, { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  getRotationElapsed,
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useRemoteControlKeyboard } from '../../../application/hooks/useRemoteControlKeyboard';
import { formatSimonDateTime } from '../../../application/hooks/useCurrentDateTime';
import { ScreenHeader } from './ScreenHeader';
import { ScreenTicker } from './ScreenTicker';
import { BackgroundPlaylist } from './BackgroundPlaylist';

interface ScreenContainerProps {
  children: React.ReactNode;
  title: string;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({ children, title }) => {
  const {
    initialize,
    tick,
    data,
    isLoading,
    error,
    showTicker,
    refreshDemoServices,
    refreshAnnouncements,
    refreshPunctuality,
    syncControl,
  } = useScreenPlayerStore(
    useShallow((state) => ({
      initialize: state.initialize,
      tick: state.tick,
      data: state.data,
      isLoading: state.isLoading,
      error: state.error,
      showTicker: selectCurrentView(state).tipo !== 'actividades',
      refreshDemoServices: state.refreshDemoServices,
      refreshAnnouncements: state.refreshAnnouncements,
      refreshPunctuality: state.refreshPunctuality,
      syncControl: state.syncControl,
    })),
  );

  const theme = useScreenPlayerStore((state) => state.theme);

  // Listen to remote control and keyboard events
  useRemoteControlKeyboard();

  // El atributo en <html> permite que todo el CSS del tema oscuro aplique a la TV.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-screen-theme', theme);
    return () => {
      root.removeAttribute('data-screen-theme');
    };
  }, [theme]);

  useEffect(() => {
    initialize('TV-SALA-01');

    let rotationTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRotation = () => {
      clearTimeout(rotationTimer);
      const { rotationClock, secondsPerSlide } = useScreenPlayerStore.getState();
      if (rotationClock.startedAt === null) return;

      const remaining =
        secondsPerSlide * 1000 - getRotationElapsed(rotationClock, performance.now());
      rotationTimer = setTimeout(
        () => {
          tick();
          if (useScreenPlayerStore.getState().rotationClock === rotationClock) scheduleRotation();
        },
        Math.min(100, Math.max(1, Math.ceil(remaining))),
      );
    };
    const unsubscribeRotation = useScreenPlayerStore.subscribe((state, previous) => {
      if (state.rotationClock !== previous.rotationClock) scheduleRotation();
    });
    scheduleRotation();
    let stopped = false;
    let pollTimer: ReturnType<typeof setTimeout>;

    if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'api') {
      // Servicios vienen de Supabase: relectura cada 3 s para ver cambios del admin.
      const poll = async () => {
        await refreshDemoServices();
        if (!stopped) pollTimer = setTimeout(poll, 3000);
      };
      pollTimer = setTimeout(poll, 3000);
    }

    // Anuncios vienen de Supabase: la TV los relee cada 5 s para ver cambios del admin.
    // Control remoto (pausa, vista, orden): la TV lo relee cada 2 s para reflejar el admin.
    let controlTimer: ReturnType<typeof setTimeout> | undefined;
    const pollControl = async () => {
      await syncControl();
      if (!stopped) controlTimer = setTimeout(pollControl, 2000);
    };
    void syncControl(true);
    controlTimer = setTimeout(pollControl, 2000);

    let announcementTimer: ReturnType<typeof setTimeout> | undefined;
    const pollAnnouncements = async () => {
      await refreshAnnouncements();
      if (!stopped) announcementTimer = setTimeout(pollAnnouncements, 5000);
    };
    announcementTimer = setTimeout(pollAnnouncements, 5000);

    let punctualityTimer: ReturnType<typeof setTimeout> | undefined;
    const pollPunctuality = async () => {
      await refreshPunctuality();
      if (!stopped) punctualityTimer = setTimeout(pollPunctuality, 5000);
    };
    punctualityTimer = setTimeout(pollPunctuality, 5000);

    return () => {
      stopped = true;
      unsubscribeRotation();
      clearTimeout(rotationTimer);
      clearTimeout(pollTimer);
      clearTimeout(announcementTimer);
      clearTimeout(punctualityTimer);
      clearTimeout(controlTimer);
    };
  }, [
    initialize,
    tick,
    refreshDemoServices,
    refreshAnnouncements,
    refreshPunctuality,
    syncControl,
  ]);

  return (
    <>
      {/* Fixed background playlist: no panel, no user link, always mounted */}
      <BackgroundPlaylist />

      {isLoading ? (
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[var(--background)] text-slate-800">
          <div className="w-12 h-12 border-4 border-[#e6007e] border-t-transparent rounded-full animate-spin mb-4" />
          <h2 className="text-2xl font-bold">Iniciando SIMON...</h2>
          <p className="text-slate-500 mt-2">Cargando vistas y sincronizando con soporte...</p>
        </div>
      ) : error || !data ? (
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[var(--background)] text-slate-800 p-6">
          <div className="glass-panel p-8 rounded-2xl max-w-lg text-center border-red-300 bg-red-50/50">
            <h2 className="text-2xl font-black text-red-600">Error de conexión</h2>
            <p className="mt-2 text-slate-700">{error || 'No se pudieron obtener datos'}</p>
            <span className="block mt-4 text-xs text-slate-500">
              Última sincronización:{' '}
              {data?.lastDataAt ? formatSimonDateTime(new Date(data.lastDataAt)) : 'sin datos'}
            </span>
          </div>
        </div>
      ) : (
        <div className="tv-canvas flex min-h-screen w-full flex-col overflow-x-hidden bg-[#f1f5f9] text-[var(--foreground)] transition-colors duration-300 md:h-dvh md:overflow-hidden">
          {/* Shared Header */}
          <ScreenHeader title={title} />

          {/* Main Slide Content Area (TV safe area + no vertical overflow on TV) */}
          <main className="mx-auto flex min-h-0 w-full max-w-[2560px] flex-1 flex-col px-4 py-3 sm:px-6 md:overflow-hidden xl:px-10 xl:py-5">
            {children}
          </main>

          {showTicker && <ScreenTicker items={data.tickerItems} />}
        </div>
      )}
    </>
  );
};
