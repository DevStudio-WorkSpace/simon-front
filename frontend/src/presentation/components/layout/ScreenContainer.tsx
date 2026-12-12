'use client';

import React, { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  getRotationElapsed,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { useAuthStore } from '../../../application/store/authStore';
import { useRemoteControlKeyboard } from '../../../application/hooks/useRemoteControlKeyboard';
import { formatSimonDateTime } from '../../../application/hooks/useCurrentDateTime';
import { ScreenHeader } from './ScreenHeader';
import { ScreenLogin } from './ScreenLogin';
import { BackgroundPlaylist } from './BackgroundPlaylist';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import { subscribeAnnouncements } from '../../../infrastructure/supabase/announcementsApi';
import {
  getMonthlyGoalRemote,
  getScreenLiveState,
  listActivitiesRemote,
  listTickerRemote,
  subscribeScreenLiveState,
  subscribeTickerRemote,
} from '../../../infrastructure/supabase/rptechScreenApi';

// Asistencia pesa más que el control de pantalla (que se sondea cada 2 s); 10 s basta.
const SIMON_REFRESH_MS = 10_000;

interface ScreenContainerProps {
  children: React.ReactNode;
  title: string;
  screenCode?: string;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  title,
  screenCode = 'TV-SALA-01',
}) => {
  const { isAuthenticated, checkAuth } = useAuthStore(
    useShallow((state) => ({
      isAuthenticated: state.isAuthenticated,
      checkAuth: state.checkAuth,
    })),
  );
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthChecked(true);
      return;
    }
    let cancelled = false;
    checkAuth().finally(() => {
      if (!cancelled) setAuthChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [checkAuth]);

  const canRunScreen = !isSupabaseConfigured || (authChecked && isAuthenticated);

  const {
    initialize,
    tick,
    data,
    isLoading,
    error,
    refreshDemoServices,
    refreshAnnouncements,
    refreshPunctuality,
    syncControl,
    updateGoal,
    updateActivities,
    updateTickerItems,
  } = useScreenPlayerStore(
    useShallow((state) => ({
      initialize: state.initialize,
      tick: state.tick,
      data: state.data,
      isLoading: state.isLoading,
      error: state.error,
      refreshDemoServices: state.refreshDemoServices,
      refreshAnnouncements: state.refreshAnnouncements,
      refreshPunctuality: state.refreshPunctuality,
      syncControl: state.syncControl,
      updateGoal: state.updateGoal,
      updateActivities: state.updateActivities,
      updateTickerItems: state.updateTickerItems,
    })),
  );

  // Listen to remote control and keyboard events
  useRemoteControlKeyboard();

  const theme = useScreenPlayerStore((state) => state.theme);

  useEffect(() => {
    if (!canRunScreen) return;
    useSimonModuleStore.getState().hydrate();
  }, [canRunScreen]);

  // La TV está siempre abierta: relee asistencia y su configuración para que
  // los cambios del admin (p. ej. mostrar u ocultar la semana anterior) lleguen sin recargar.
  useEffect(() => {
    if (!isSupabaseConfigured || !canRunScreen) return;
    const timer = window.setInterval(
      () => useSimonModuleStore.getState().refreshFromRemote(),
      SIMON_REFRESH_MS,
    );
    return () => window.clearInterval(timer);
  }, [canRunScreen]);

  // Realtime de RP-TECH: estado en vivo de pantalla, anuncios y cinta.
  useEffect(() => {
    if (!isSupabaseConfigured || !canRunScreen) return;
    let disposed = false;
    let unsubLiveState: (() => void) | null = null;

    const syncAuxTables = async () => {
      try {
        const [goal, activities, ticker] = await Promise.all([
          getMonthlyGoalRemote().catch(() => null),
          listActivitiesRemote().catch(() => null),
          listTickerRemote().catch(() => null),
        ]);
        if (disposed) return;
        if (goal) updateGoal(goal);
        if (activities) updateActivities(activities);
        if (ticker) updateTickerItems(ticker);
      } catch {
        // Mantiene los últimos datos disponibles si falla un sondeo.
      }
    };

    void syncAuxTables();
    const auxTimer = window.setInterval(() => void syncAuxTables(), 30_000);

    getScreenLiveState()
      .then((estado) => {
        if (disposed || !estado?.pantalla_id) return;
        unsubLiveState = subscribeScreenLiveState(estado.pantalla_id, () => {
          void syncControl(false);
        });
      })
      .catch(() => {
        // Si Realtime no logra suscribirse, el sondeo de control sigue activo.
      });

    const unsubAnnouncements = subscribeAnnouncements(() => {
      void refreshAnnouncements();
    });

    const unsubTicker = subscribeTickerRemote(() => {
      listTickerRemote()
        .then((items) => {
          if (!disposed) updateTickerItems(items);
        })
        .catch(() => {
          // Mantiene los últimos items en pantalla si falla la relectura.
        });
    });

    return () => {
      disposed = true;
      window.clearInterval(auxTimer);
      unsubLiveState?.();
      unsubAnnouncements();
      unsubTicker();
    };
  }, [
    canRunScreen,
    syncControl,
    refreshAnnouncements,
    updateGoal,
    updateActivities,
    updateTickerItems,
  ]);

  // El tema se aplica al <html> para que globals.css pinte toda la pantalla.
  // Se sincroniza con el store, que recibe los cambios del admin por Supabase,
  // localStorage o la fila de control remoto.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-screen-theme', theme);
    return () => {
      root.removeAttribute('data-screen-theme');
    };
  }, [theme]);

  useEffect(() => {
    if (!canRunScreen) return;
    initialize(screenCode);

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

    if (!isSupabaseConfigured && process.env.NEXT_PUBLIC_DATA_SOURCE !== 'api') {
      // Modo local: relectura de servicios mock cada 3 s.
      const poll = async () => {
        await refreshDemoServices();
        if (!stopped) pollTimer = setTimeout(poll, 3000);
      };
      pollTimer = setTimeout(poll, 3000);
    }

    // Control remoto (pausa, vista, orden): además de Realtime, sondeo de respaldo cada 5 s.
    let controlTimer: ReturnType<typeof setTimeout> | undefined;
    const pollControl = async () => {
      await syncControl();
      if (!stopped) controlTimer = setTimeout(pollControl, isSupabaseConfigured ? 5000 : 2000);
    };
    void syncControl(true);
    controlTimer = setTimeout(pollControl, isSupabaseConfigured ? 5000 : 2000);

    let announcementTimer: ReturnType<typeof setTimeout> | undefined;
    const pollAnnouncements = async () => {
      await refreshAnnouncements();
      if (!stopped) announcementTimer = setTimeout(pollAnnouncements, 15000);
    };
    announcementTimer = setTimeout(pollAnnouncements, 15000);

    let punctualityTimer: ReturnType<typeof setTimeout> | undefined;
    if (!isSupabaseConfigured) {
      const pollPunctuality = async () => {
        await refreshPunctuality();
        if (!stopped) punctualityTimer = setTimeout(pollPunctuality, 5000);
      };
      punctualityTimer = setTimeout(pollPunctuality, 5000);
    }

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
    canRunScreen,
    screenCode,
    initialize,
    tick,
    refreshDemoServices,
    refreshAnnouncements,
    refreshPunctuality,
    syncControl,
  ]);

  if (isSupabaseConfigured && !authChecked) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-950 text-white">
        <div className="w-12 h-12 border-4 border-[#e6007e] border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold">Verificando sesión de pantalla...</h2>
      </div>
    );
  }

  if (isSupabaseConfigured && !isAuthenticated) {
    return <ScreenLogin screenCode={screenCode} />;
  }

  return (
    <>
      {/* La música de fondo debe seguir montada aunque la TV esté cargando o muestre un error. */}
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
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-white text-slate-900">
          {/* Shared Header (siempre visible) */}
          <ScreenHeader title={title} />

          {/* Main Slide Content Area */}
          <main className="mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 flex-col overflow-hidden px-3 py-2 sm:px-6 xl:py-3">
            {children}
          </main>
        </div>
      )}
    </>
  );
};
