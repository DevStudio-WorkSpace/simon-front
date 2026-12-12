import type { SlideViewConfig } from '../../domain/models';
import type { ScreenTheme } from '../../lib/screenTheme';
import { getSupabase } from './client';
import {
  FRONT_TO_RPTECH_VIEW,
  getScreenLiveState,
  getScreenViewsRemote,
  isScreenPausedNow,
  mapRptechTheme,
  RPTECH_TO_FRONT_VIEW,
  saveScreenViewsRemote,
} from './rptechScreenApi';

/** Estado de control compartido entre el admin y la TV en RP-TECH. */
export interface ScreenControlState {
  isPaused: boolean;
  currentViewId: number | null;
  viewsConfig: SlideViewConfig[];
  theme?: ScreenTheme;
}

export async function getScreenControl(_screenCode: string): Promise<ScreenControlState | null> {
  const [live, views] = await Promise.all([getScreenLiveState(), getScreenViewsRemote()]);
  if (!live && !views) return null;

  const viewsConfig = views ?? [];
  const currentTipo = live?.vista_actual ? RPTECH_TO_FRONT_VIEW[live.vista_actual] : undefined;
  const matchedView = currentTipo ? viewsConfig.find((v) => v.tipo === currentTipo) : undefined;

  return {
    isPaused: live ? isScreenPausedNow(live.en_pausa, live.pausa_hasta) : false,
    currentViewId: matchedView?.id ?? null,
    viewsConfig,
    theme: live?.tema ? mapRptechTheme(live.tema) : undefined,
  };
}

export async function saveScreenControl(
  screenCode: string,
  state: ScreenControlState,
): Promise<void> {
  const db = getSupabase();

  // 1. Pausa o play vía rpc('simon_orden')
  await db.rpc('simon_orden', {
    p_pantalla: screenCode,
    p_accion: state.isPaused ? 'pausa' : 'play',
    p_vista: null,
  });

  // 2. Vista actual si fue seleccionada
  if (state.currentViewId !== null) {
    const view = state.viewsConfig.find((v) => v.id === state.currentViewId);
    const rptechVista = view ? FRONT_TO_RPTECH_VIEW[view.tipo] : undefined;
    if (rptechVista) {
      await db.rpc('simon_orden', {
        p_pantalla: screenCode,
        p_accion: 'ir_a',
        p_vista: rptechVista,
      });
    }
  }

  // 3. Tema vía rpc('simon_ajustar_pantalla')
  if (state.theme) {
    await db.rpc('simon_ajustar_pantalla', {
      p_pantalla: screenCode,
      p_ajustes: { tema: state.theme === 'dark' ? 'oscuro' : 'claro' },
    });
  }

  // 4. Orden / tiempos / activas en simon_pantalla_vistas (solo gerente; ignorar si coordinador sin permiso)
  if (state.viewsConfig.length > 0) {
    try {
      await saveScreenViewsRemote(state.viewsConfig);
    } catch {
      // Un coordinador puede pausar o cambiar vista aunque no tenga permiso de editar simon_pantalla_vistas.
    }
  }
}
