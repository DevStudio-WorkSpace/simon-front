import type { ScreenTheme } from '../../lib/screenTheme';
import { getSupabase } from './client';
import { getScreenLiveState, mapRptechTheme } from './rptechScreenApi';

/** Lee el tema actual desde `simon_pantalla_estado` en RP-TECH. */
export async function getFallbackScreenTheme(_screenCode: string): Promise<ScreenTheme | null> {
  try {
    const live = await getScreenLiveState();
    if (!live?.tema) return null;
    return mapRptechTheme(live.tema);
  } catch (err) {
    console.warn('No se pudo leer el tema de pantalla', err);
    return null;
  }
}

/** Publica el tema en RP-TECH vía `rpc('simon_ajustar_pantalla')` (Realtime hacia la TV). */
export async function saveScreenTheme(screenCode: string, theme: ScreenTheme): Promise<void> {
  const { error } = await getSupabase().rpc('simon_ajustar_pantalla', {
    p_pantalla: screenCode,
    p_ajustes: { tema: theme === 'dark' ? 'oscuro' : 'claro' },
  });
  if (error) throw new Error(error.message);
}
