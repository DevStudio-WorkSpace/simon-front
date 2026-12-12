import { create } from 'zustand';
import {
  FiltroServicios,
  InternalActivitiesData,
  MonthlyGoalData,
  PunctualityData,
  ScreenAllData,
  ScreenTickerItem,
  SlideViewConfig,
  SlideViewType,
  DEFAULT_VIEWS_CONFIG,
} from '../../domain/models';
import {
  mockActivities,
  mockGoal,
  mockPunctuality,
  mockTickerItems,
} from '../../infrastructure/mocks';
import { ScreenRepositoryFactory } from '../../infrastructure/repositories/ScreenRepositoryFactory';
import { isSupabaseConfigured } from '../../infrastructure/supabase/client';
import {
  getScreenControl,
  saveScreenControl,
  type ScreenControlState,
} from '../../infrastructure/supabase/screenControlApi';
import { saveScreenTheme } from '../../infrastructure/supabase/screenThemeApi';
import {
  clearStoredPunctuality,
  PUNCTUALITY_STORAGE_KEY,
  readStoredPunctuality,
  storePunctuality,
} from '../../lib/punctualityStorage';
import {
  normalizeScreenTheme,
  readStoredScreenTheme,
  SCREEN_THEME_STORAGE_KEY,
  storeScreenTheme,
  type ScreenTheme,
} from '../../lib/screenTheme';
import {
  readStoredTickerItems,
  storeTickerItems,
  TICKER_STORAGE_KEY,
} from '../../lib/tickerStorage';
import { GOAL_STORAGE_KEY, readStoredGoal, storeGoal } from '../../lib/goalStorage';
import {
  ACTIVITIES_STORAGE_KEY,
  readStoredActivities,
  storeActivities,
} from '../../lib/activitiesStorage';

const screenRepository = ScreenRepositoryFactory.getRepository();
const SCREEN_CONTROL_STORAGE_KEY = 'simon-screen-control';

function readStoredControl(): ScreenControlState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SCREEN_CONTROL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ScreenControlState>;
    if (typeof parsed.isPaused !== 'boolean' || !Array.isArray(parsed.viewsConfig)) return null;
    return {
      isPaused: parsed.isPaused,
      currentViewId: typeof parsed.currentViewId === 'number' ? parsed.currentViewId : null,
      viewsConfig: parsed.viewsConfig,
      theme: normalizeScreenTheme(parsed.theme) ?? undefined,
    };
  } catch {
    return null;
  }
}

function storeLocalControl(control: ScreenControlState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCREEN_CONTROL_STORAGE_KEY, JSON.stringify(control));
  } catch {
    // Sin localStorage el control sigue funcionando en memoria.
  }
}

// Mientras se aplica un cambio que llegó de Supabase o de otra pestaña no se vuelve a publicar.
let applyingRemote = false;
// Tras publicar, ignoramos lecturas que podrían ser anteriores a nuestra escritura.
let lastPublishedAt = 0;
const REMOTE_GUARD_MS = 4000;
// Nada se publica hasta cargar el estado remoto, para no pisar la configuración guardada.
let controlLoaded = false;
// Último snapshot recibido de RP-TECH: si el servidor no cambió, el sondeo NO debe pisar
// la navegación local (flechas ←/→ o rotación automática de la TV).
let lastAppliedRemote: ScreenControlState | null = null;

function isAdminPublisher(): boolean {
  if (!isSupabaseConfigured) return true;
  if (typeof window === 'undefined') return false;
  return window.location.pathname.startsWith('/admin');
}

function publishControl(state: ScreenPlayerState) {
  if (!controlLoaded || applyingRemote || !isAdminPublisher()) return;
  lastPublishedAt = Date.now();
  const payload: ScreenControlState = {
    isPaused: state.isPaused,
    currentViewId: selectCurrentView(state).id,
    viewsConfig: state.viewsConfig,
    theme: state.theme,
  };
  storeLocalControl(payload);
  if (!isSupabaseConfigured) return;
  saveScreenControl(state.screenCode, payload).catch((err: unknown) =>
    console.error('No se pudo publicar el control de pantalla', err),
  );
}

function publishTheme(state: ScreenPlayerState) {
  if (!isSupabaseConfigured || !controlLoaded || applyingRemote || !isAdminPublisher()) return;
  lastPublishedAt = Date.now();
  saveScreenTheme(state.screenCode, state.theme).catch((err: unknown) => {
    // El tema ya se aplicó localmente; si el rol no tiene permiso en RP-TECH no bloqueamos la UI.
    console.warn('No se pudo publicar el tema de pantalla', err);
  });
}

interface RotationClock {
  elapsedMs: number;
  startedAt: number | null;
}

function getActiveViews(configs: SlideViewConfig[]) {
  return configs.filter((view) => view.active).sort((a, b) => a.order - b.order);
}

export function selectCurrentView({ viewsConfig, currentViewIndex }: ScreenPlayerState) {
  const active = getActiveViews(viewsConfig);
  return active[currentViewIndex] ?? active[0] ?? viewsConfig[0] ?? DEFAULT_VIEWS_CONFIG[0];
}

export function getRotationElapsed(clock: RotationClock, now: number) {
  return clock.elapsedMs + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
}

interface ScreenPlayerState {
  screenCode: string;
  data: ScreenAllData | null;
  currentSlide: number; // 1-based index among active views
  currentViewIndex: number; // 0-based index in activeViews
  viewsConfig: SlideViewConfig[];
  isPaused: boolean;
  isEditingServices: boolean;
  theme: ScreenTheme;
  totalSlides: number;
  secondsPerSlide: number;
  progressPercent: number; // 0 to 100
  pageIndex: number; // página actual dentro de la vista de servicios (0 = primera)
  headerBadge: string | null; // texto que la vista publica para el encabezado (p. ej. el rango de la semana)
  setHeaderBadge: (badge: string | null) => void;
  servicesPages: number; // cuántas páginas tiene la vista paginada actual
  serviciosHoyPages: number; // páginas de "Servicios de hoy" para el contador global del header
  rotationClock: RotationClock;
  isLoading: boolean;
  error: string | null;

  // Actions
  initialize: (code: string) => Promise<void>;
  nextSlide: () => void;
  setServicesPages: (pages: number) => void;
  setServiciosHoyPages: (pages: number) => void;
  setPageIndex: (pageIndex: number) => void;
  setServicesFilter: (filtro: FiltroServicios) => void;
  prevSlide: () => void;
  togglePause: () => void;
  setPause: (paused: boolean) => void;
  setEditingServices: (editing: boolean) => void;
  setTheme: (theme: ScreenTheme) => void;
  updatePunctuality: (punctuality: PunctualityData) => void;
  resetPunctuality: () => void;
  updateTickerItems: (items: ScreenTickerItem[]) => void;
  updateGoal: (goal: MonthlyGoalData) => void;
  updateActivities: (activities: InternalActivitiesData) => void;
  goToSlide: (index: number) => void;
  goToViewId: (id: number) => void;
  tick: () => void;
  refreshData: () => Promise<void>;
  refreshDemoServices: () => Promise<void>;
  refreshAnnouncements: () => Promise<void>;
  refreshPunctuality: () => Promise<void>;
  syncControl: (initial?: boolean) => Promise<void>;

  // Views & Duration Management
  reorderViews: (sourceId: number, targetId: number) => void;
  moveViewOrder: (id: number, direction: 'up' | 'down') => void;
  updateViewSeconds: (id: number, seconds: number) => void;
  toggleViewActive: (id: number) => void;
  setGlobalSeconds: (seconds: number) => void;
  resetToDefaultViews: () => void;
  getActiveViews: () => SlideViewConfig[];
  getCurrentView: () => SlideViewConfig;
}

export const useScreenPlayerStore = create<ScreenPlayerState>((set, get) => {
  const initialViews = isSupabaseConfigured
    ? DEFAULT_VIEWS_CONFIG.map((view) =>
        view.tipo === 'ranking' ? { ...view, active: false } : view,
      )
    : DEFAULT_VIEWS_CONFIG;
  const initialActive = getActiveViews(initialViews);

  function updatePlayback(patch: Partial<ScreenPlayerState>, restart = false) {
    const state = get();
    // Al cambiar de vista se vuelve a la primera página de esa vista.
    if (
      patch.currentViewIndex !== undefined &&
      patch.currentViewIndex !== state.currentViewIndex &&
      patch.pageIndex === undefined
    ) {
      patch = { ...patch, pageIndex: 0 };
    }
    const next = { ...state, ...patch };
    const secondsPerSlide = selectCurrentView(next).seconds || 10;
    const running = !next.isLoading && !next.isPaused && !next.isEditingServices;
    const runningBefore = state.rotationClock.startedAt !== null;

    if (!restart && secondsPerSlide === state.secondsPerSlide && running === runningBefore) {
      set({ ...patch, secondsPerSlide });
      return;
    }

    const now = performance.now();
    const progress = restart
      ? 0
      : Math.min(1, getRotationElapsed(state.rotationClock, now) / (state.secondsPerSlide * 1000));

    set({
      ...patch,
      secondsPerSlide,
      progressPercent: progress * 100,
      rotationClock: {
        elapsedMs: progress * secondsPerSlide * 1000,
        startedAt: running ? now : null,
      },
    });
  }

  function mergeMissingDefaultViews(remoteViews: SlideViewConfig[]): SlideViewConfig[] {
    const presentTipos = new Set(remoteViews.map((view) => view.tipo));
    const missing = DEFAULT_VIEWS_CONFIG.filter((view) => !presentTipos.has(view.tipo));
    let merged = [...remoteViews].sort((a, b) => a.order - b.order);

    if (missing.length > 0) {
      for (const view of missing) {
        const defaultIndex = DEFAULT_VIEWS_CONFIG.findIndex((item) => item.tipo === view.tipo);
        let insertAt = merged.length;
        for (let i = defaultIndex - 1; i >= 0; i -= 1) {
          const anchorTipo = DEFAULT_VIEWS_CONFIG[i].tipo;
          const anchorIndex = merged.findIndex((item) => item.tipo === anchorTipo);
          if (anchorIndex !== -1) {
            insertAt = anchorIndex + 1;
            break;
          }
        }
        merged.splice(insertAt, 0, { ...view });
      }
    }

    // Garantiza el orden solicitado: hoy -> semana -> mes, consecutivos.
    const punctualityOrder: SlideViewType[] = [
      'puntualidad',
      'puntualidad_semana',
      'puntualidad_mes',
    ];
    const group = punctualityOrder
      .map((tipo) => merged.find((view) => view.tipo === tipo))
      .filter((view): view is SlideViewConfig => Boolean(view));
    if (group.length > 1) {
      const firstIndex = merged.findIndex((view) => punctualityOrder.includes(view.tipo));
      merged = merged.filter((view) => !punctualityOrder.includes(view.tipo));
      merged.splice(firstIndex, 0, ...group);
    }

    const original = [...remoteViews].sort((a, b) => a.order - b.order);
    const normalized = merged.map((view, index) => ({ ...view, order: index + 1 }));
    const changed =
      normalized.length !== original.length ||
      normalized.some(
        (view, index) =>
          view.id !== original[index]?.id ||
          view.order !== original[index]?.order ||
          view.tipo !== original[index]?.tipo,
      );
    return changed ? normalized : remoteViews;
  }

  // Aplica el estado de control remoto sin volver a publicarlo.
  function applyRemoteControl(remote: ScreenControlState) {
    const prevRemote = lastAppliedRemote;
    const remoteUnchanged =
      prevRemote !== null &&
      prevRemote.isPaused === remote.isPaused &&
      prevRemote.currentViewId === remote.currentViewId &&
      prevRemote.theme === remote.theme &&
      JSON.stringify(prevRemote.viewsConfig) === JSON.stringify(remote.viewsConfig);
    if (remoteUnchanged) return;

    lastAppliedRemote = remote;

    const state = get();
    // En RP-TECH la tabla `simon_pantalla_vistas` es la fuente de verdad de las vistas que rotan.
    const viewsConfig =
      isSupabaseConfigured && remote.viewsConfig.length > 0
        ? [...remote.viewsConfig].sort((a, b) => a.order - b.order)
        : mergeMissingDefaultViews(remote.viewsConfig);
    const active = getActiveViews(viewsConfig);

    // Solo saltar a `remote.currentViewId` si es la carga inicial o si el admin cambió la vista en el servidor.
    const serverChangedView =
      remote.currentViewId !== null &&
      (prevRemote === null || prevRemote.currentViewId !== remote.currentViewId);
    const targetIndex = serverChangedView
      ? Math.max(
          0,
          active.findIndex((view) => view.id === remote.currentViewId),
        )
      : Math.min(state.currentViewIndex, Math.max(0, active.length - 1));

    const theme = remote.theme ?? state.theme;
    const unchanged =
      remote.isPaused === state.isPaused &&
      targetIndex === state.currentViewIndex &&
      theme === state.theme &&
      JSON.stringify(viewsConfig) === JSON.stringify(state.viewsConfig);
    if (unchanged) return;

    applyingRemote = true;
    try {
      if (theme !== state.theme) storeScreenTheme(theme);
      updatePlayback(
        {
          viewsConfig,
          totalSlides: active.length || 1,
          isPaused: remote.isPaused,
          currentViewIndex: targetIndex,
          currentSlide: targetIndex + 1,
          theme,
        },
        targetIndex !== state.currentViewIndex,
      );
    } finally {
      applyingRemote = false;
    }
  }

  return {
    screenCode: 'TV-SALA-01',
    data: null,
    currentSlide: 1,
    currentViewIndex: 0,
    viewsConfig: initialViews,
    isPaused: false,
    isEditingServices: false,
    theme: readStoredScreenTheme(),
    totalSlides: initialActive.length || 6,
    secondsPerSlide: initialActive[0]?.seconds || 10,
    progressPercent: 0,
    pageIndex: 0,
    headerBadge: null,
    setHeaderBadge: (badge) => set({ headerBadge: badge }),
    servicesPages: 1,
    serviciosHoyPages: 1,
    rotationClock: { elapsedMs: 0, startedAt: null },
    isLoading: true,
    error: null,

    getActiveViews: () => getActiveViews(get().viewsConfig),

    getCurrentView: () => selectCurrentView(get()),

    initialize: async (code: string) => {
      try {
        updatePlayback({ isLoading: true, screenCode: code });
        const initialData = await screenRepository.getAllScreenData(code);
        const isLocalMode = process.env.NEXT_PUBLIC_DATA_SOURCE !== 'api';
        const storedPunctuality = !isSupabaseConfigured ? readStoredPunctuality() : null;
        const storedTicker = isLocalMode ? readStoredTickerItems() : null;
        const storedGoal = isLocalMode ? readStoredGoal() : null;
        const storedActivities = isLocalMode ? readStoredActivities() : null;
        const mergedData = {
          ...initialData,
          ...(storedPunctuality ? { punctuality: storedPunctuality } : {}),
          ...(storedTicker ? { tickerItems: storedTicker.filter((item) => item.active) } : {}),
          ...(storedGoal ? { goal: storedGoal } : {}),
          ...(storedActivities ? { activities: storedActivities } : {}),
        };

        updatePlayback(
          {
            data: mergedData,
            isLoading: false,
            error: null,
          },
          true,
        );

        // Estado de control (pausa, vista, orden y tiempos) desde Supabase.
        await get().syncControl(true);
      } catch (err: unknown) {
        set({
          isLoading: false,
          error: err instanceof Error ? err.message : 'Error cargando datos de pantalla',
        });
      }
    },

    setServicesPages: (pages: number) => {
      const next = Math.max(1, pages);
      const { servicesPages, pageIndex } = get();
      if (next !== servicesPages || pageIndex >= next) {
        set({ servicesPages: next, pageIndex: Math.min(pageIndex, next - 1) });
      }
    },

    setServiciosHoyPages: (pages: number) => {
      const next = Math.max(1, pages);
      if (get().serviciosHoyPages !== next) set({ serviciosHoyPages: next });
    },

    setServicesFilter: (filtro: FiltroServicios) => {
      const { viewsConfig } = get();
      const updated = viewsConfig.map((v) =>
        v.tipo === 'servicios' ? { ...v, filtroServicios: filtro } : v,
      );
      updatePlayback({ viewsConfig: updated });
    },
    setPageIndex: (targetPageIndex: number) => {
      const { servicesPages } = get();
      const clamped = Math.max(0, Math.min(servicesPages - 1, targetPageIndex));
      updatePlayback({ pageIndex: clamped }, true);
    },

    nextSlide: () => {
      const active = get().getActiveViews();
      if (active.length === 0) return;
      const { currentViewIndex, pageIndex, servicesPages } = get();
      const currentTipo = selectCurrentView(get()).tipo;
      const isPaginated =
        currentTipo === 'servicios' ||
        currentTipo === 'proximos_servicios' ||
        currentTipo === 'puntualidad_semana' ||
        currentTipo === 'actividades';
      // En vistas paginadas, primero se avanza de página; la vista cambia cuando ya no hay más páginas.
      if (isPaginated && pageIndex < servicesPages - 1) {
        updatePlayback({ pageIndex: pageIndex + 1 }, true);
        return;
      }
      const nextIndex = (currentViewIndex + 1) % active.length;
      updatePlayback(
        { currentViewIndex: nextIndex, currentSlide: nextIndex + 1, pageIndex: 0 },
        true,
      );
    },

    prevSlide: () => {
      const active = get().getActiveViews();
      if (active.length === 0) return;
      const { currentViewIndex, pageIndex } = get();
      const currentTipo = selectCurrentView(get()).tipo;
      const isPaginated =
        currentTipo === 'servicios' ||
        currentTipo === 'proximos_servicios' ||
        currentTipo === 'puntualidad_semana' ||
        currentTipo === 'actividades';
      if (isPaginated && pageIndex > 0) {
        updatePlayback({ pageIndex: pageIndex - 1 }, true);
        return;
      }
      const prevIndex = currentViewIndex <= 0 ? active.length - 1 : currentViewIndex - 1;
      updatePlayback(
        { currentViewIndex: prevIndex, currentSlide: prevIndex + 1, pageIndex: 0 },
        true,
      );
    },

    togglePause: () => {
      get().setPause(!get().isPaused);
    },

    setPause: (paused: boolean) => {
      updatePlayback({ isPaused: paused });
    },

    setEditingServices: (editing) => {
      if (editing !== get().isEditingServices) updatePlayback({ isEditingServices: editing });
    },

    setTheme: (theme) => {
      if (theme === get().theme) return;
      storeScreenTheme(theme);
      set({ theme });
    },

    updatePunctuality: (punctuality) => {
      storePunctuality(punctuality);
      const current = get().data;
      if (current) {
        set({ data: { ...current, punctuality } });
      }
    },

    resetPunctuality: () => {
      clearStoredPunctuality();
      const current = get().data;
      if (current) {
        set({ data: { ...current, punctuality: mockPunctuality } });
      }
    },

    updateTickerItems: (items) => {
      storeTickerItems(items);
      const current = get().data;
      if (current) {
        set({ data: { ...current, tickerItems: items.filter((item) => item.active) } });
      }
    },

    updateGoal: (goal) => {
      storeGoal(goal);
      const current = get().data;
      if (current) {
        set({ data: { ...current, goal } });
      }
    },

    updateActivities: (activities) => {
      storeActivities(activities);
      const current = get().data;
      if (current) {
        set({ data: { ...current, activities } });
      }
    },

    goToSlide: (index: number) => {
      const active = get().getActiveViews();
      if (active.length === 0) return;
      const targetIndex = Math.max(0, Math.min(index - 1, active.length - 1));
      updatePlayback({ currentViewIndex: targetIndex, currentSlide: targetIndex + 1 }, true);
    },

    goToViewId: (id: number) => {
      const active = get().getActiveViews();
      const index = active.findIndex((v) => v.id === id);
      if (index !== -1) {
        get().goToSlide(index + 1);
      }
    },

    tick: () => {
      const { rotationClock, secondsPerSlide, progressPercent } = get();
      if (rotationClock.startedAt === null) return;

      const elapsed = getRotationElapsed(rotationClock, performance.now());
      const nextPercent = (elapsed / (secondsPerSlide * 1000)) * 100;
      if (nextPercent >= 100) {
        get().nextSlide();
      } else if (nextPercent !== progressPercent) {
        set({ progressPercent: nextPercent });
      }
    },

    refreshDemoServices: async () => {
      const { screenCode, data } = get();
      if (!data || process.env.NEXT_PUBLIC_DATA_SOURCE === 'api') return;
      const services = await screenRepository.getServices(screenCode);
      const current = get();
      if (!current.data || current.screenCode !== screenCode) return;
      if (JSON.stringify(current.data.services) === JSON.stringify(services)) return;
      set({ data: { ...current.data, services } });
    },

    refreshData: async () => {
      const { screenCode } = get();
      try {
        const refreshed = await screenRepository.getAllScreenData(screenCode);
        set({ data: refreshed });
      } catch (err: unknown) {
        console.error('Error refreshing data:', err);
      }
    },

    refreshAnnouncements: async () => {
      const { screenCode, data } = get();
      if (!data) return;
      try {
        const announcements = await screenRepository.getAnnouncements(screenCode);
        const announcement = announcements[0] ?? data.announcement;
        set({ data: { ...data, announcements, announcement } });
      } catch (err: unknown) {
        console.error('Error refreshing announcements:', err);
      }
    },

    refreshPunctuality: async () => {
      const { screenCode, data } = get();
      if (!data) return;
      try {
        const [remotePunctuality, punctualityWeek, punctualityMonth] = await Promise.all([
          screenRepository.getPunctuality(screenCode),
          screenRepository.getPunctualityWeek(screenCode),
          screenRepository.getPunctualityMonth(screenCode),
        ]);
        const punctuality =
          (!isSupabaseConfigured ? readStoredPunctuality() : null) ?? remotePunctuality;
        const current = get();
        if (!current.data || current.screenCode !== screenCode) return;
        if (
          JSON.stringify(current.data.punctuality) === JSON.stringify(punctuality) &&
          JSON.stringify(current.data.punctualityWeek) === JSON.stringify(punctualityWeek) &&
          JSON.stringify(current.data.punctualityMonth) === JSON.stringify(punctualityMonth)
        ) {
          return;
        }
        set({
          data: {
            ...current.data,
            punctuality,
            punctualityWeek,
            punctualityMonth,
          },
        });
      } catch (err: unknown) {
        console.error('Error refreshing punctuality:', err);
      }
    },

    syncControl: async (initial = false) => {
      if (!isSupabaseConfigured) {
        if (initial || Date.now() - lastPublishedAt >= REMOTE_GUARD_MS) {
          const local = readStoredControl();
          if (local) applyRemoteControl(local);
        }
        if (initial) controlLoaded = true;
        return;
      }
      // Tras publicar, no aplicamos lecturas que podrían ser anteriores a nuestra escritura.
      if (!initial && Date.now() - lastPublishedAt < REMOTE_GUARD_MS) return;
      try {
        const remote = await getScreenControl(get().screenCode);
        if (remote) applyRemoteControl(remote);
        if (initial) controlLoaded = true;
      } catch (err: unknown) {
        console.error('No se pudo leer el control de pantalla', err);
      }
    },

    reorderViews: (sourceId: number, targetId: number) => {
      if (sourceId === targetId) return;
      const { viewsConfig } = get();
      const sorted = [...viewsConfig].sort((a, b) => a.order - b.order);
      const sourceIndex = sorted.findIndex((v) => v.id === sourceId);
      const targetIndex = sorted.findIndex((v) => v.id === targetId);

      if (sourceIndex === -1 || targetIndex === -1) return;

      const [movedItem] = sorted.splice(sourceIndex, 1);
      sorted.splice(targetIndex, 0, movedItem);

      // Re-assign clean sequential order: 1, 2, 3...
      const reordered = sorted.map((item, idx) => ({
        ...item,
        order: idx + 1,
      }));

      const active = getActiveViews(reordered);
      updatePlayback({
        viewsConfig: reordered,
        totalSlides: active.length || 1,
      });
    },

    moveViewOrder: (id: number, direction: 'up' | 'down') => {
      const { viewsConfig } = get();
      const sorted = [...viewsConfig].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((v) => v.id === id);

      if (index === -1) return;
      if (direction === 'up' && index === 0) return;
      if (direction === 'down' && index === sorted.length - 1) return;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      const temp = sorted[index];
      sorted[index] = sorted[targetIndex];
      sorted[targetIndex] = temp;

      // Re-assign clean sequential order: 1, 2, 3...
      const reordered = sorted.map((item, idx) => ({
        ...item,
        order: idx + 1,
      }));

      const active = getActiveViews(reordered);
      updatePlayback({
        viewsConfig: reordered,
        totalSlides: active.length || 1,
      });
    },

    updateViewSeconds: (id: number, seconds: number) => {
      const parsed = Number(seconds);
      const safe = isNaN(parsed) ? 3 : Math.max(0, Math.min(300, Math.round(parsed)));
      const { viewsConfig } = get();
      const updated = viewsConfig.map((v) => (v.id === id ? { ...v, seconds: safe } : v));

      updatePlayback({ viewsConfig: updated });
    },

    toggleViewActive: (id: number) => {
      const { viewsConfig } = get();
      const target = viewsConfig.find((v) => v.id === id);
      if (!target) return;

      // Ensure at least one view remains active
      const currentlyActive = viewsConfig.filter((v) => v.active);
      if (target.active && currentlyActive.length <= 1) {
        return; // Don't allow disabling the only active view
      }

      const updated = viewsConfig.map((v) => (v.id === id ? { ...v, active: !v.active } : v));

      updatePlayback(
        {
          viewsConfig: updated,
          totalSlides: getActiveViews(updated).length || 1,
          currentViewIndex: 0,
          currentSlide: 1,
        },
        true,
      );
    },

    setGlobalSeconds: (seconds: number) => {
      const parsed = Number(seconds);
      const clamped = !parsed || parsed <= 3 ? 3 : Math.min(300, Math.round(parsed));
      const { viewsConfig } = get();
      const updated = viewsConfig.map((v) => ({ ...v, seconds: clamped }));

      updatePlayback({ viewsConfig: updated });
    },

    resetToDefaultViews: () => {
      const defaults = DEFAULT_VIEWS_CONFIG.map((v) => ({ ...v }));
      updatePlayback(
        {
          viewsConfig: defaults,
          totalSlides: getActiveViews(defaults).length,
          currentSlide: 1,
          currentViewIndex: 0,
        },
        true,
      );
    },
  };
});

// Cualquier cambio local de pausa, vista o configuración se publica en Supabase.
useScreenPlayerStore.subscribe((state, previous) => {
  const themeChanged = state.theme !== previous.theme;
  const controlChanged =
    state.isPaused !== previous.isPaused ||
    state.currentViewIndex !== previous.currentViewIndex ||
    state.viewsConfig !== previous.viewsConfig;
  if (!themeChanged && !controlChanged) return;
  if (controlChanged) publishControl(state);
  if (themeChanged) publishTheme(state);
});

// El admin cambia el control, tema o asistencia en otra pestaña: se aplica aquí sin volver a publicarlo.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SCREEN_CONTROL_STORAGE_KEY) {
      void useScreenPlayerStore.getState().syncControl(true);
      return;
    }

    if (event.key === SCREEN_THEME_STORAGE_KEY) {
      const theme = normalizeScreenTheme(event.newValue);
      if (!theme || theme === useScreenPlayerStore.getState().theme) return;
      applyingRemote = true;
      try {
        useScreenPlayerStore.setState({ theme });
      } finally {
        applyingRemote = false;
      }
      return;
    }

    if (event.key === PUNCTUALITY_STORAGE_KEY) {
      const current = useScreenPlayerStore.getState().data;
      if (!current) return;
      const nextPunctuality = readStoredPunctuality() ?? mockPunctuality;
      useScreenPlayerStore.setState({ data: { ...current, punctuality: nextPunctuality } });
      return;
    }

    if (event.key === TICKER_STORAGE_KEY) {
      const current = useScreenPlayerStore.getState().data;
      if (!current) return;
      const nextTicker = (readStoredTickerItems() ?? mockTickerItems).filter((item) => item.active);
      useScreenPlayerStore.setState({ data: { ...current, tickerItems: nextTicker } });
      return;
    }

    if (event.key === GOAL_STORAGE_KEY) {
      const current = useScreenPlayerStore.getState().data;
      if (!current) return;
      const nextGoal = readStoredGoal() ?? mockGoal;
      useScreenPlayerStore.setState({ data: { ...current, goal: nextGoal } });
      return;
    }

    if (event.key === ACTIVITIES_STORAGE_KEY) {
      const current = useScreenPlayerStore.getState().data;
      if (!current) return;
      const nextActivities = readStoredActivities() ?? mockActivities;
      useScreenPlayerStore.setState({ data: { ...current, activities: nextActivities } });
    }
  });
}
