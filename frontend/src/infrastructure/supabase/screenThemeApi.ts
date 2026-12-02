import { normalizeScreenTheme, type ScreenTheme } from '../../lib/screenTheme';
import { getSupabase } from './client';

const TABLE = 'music_control';
const THEME_SUFFIX = '__theme';

/**
 * El tema se guarda en una fila oculta de `music_control` para no necesitar una
 * migración en `screen_control`. `musicApi` consulta el `screen_code` exacto, así
 * que esta fila nunca interfiere con la reproducción de música.
 */
function themeScreenCode(screenCode: string): string {
  return `${screenCode}${THEME_SUFFIX}`;
}

/** Tema compartido guardado en Supabase; null si no hay fila o no es válido. */
export async function getFallbackScreenTheme(screenCode: string): Promise<ScreenTheme | null> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('playlist_id')
    .eq('screen_code', themeScreenCode(screenCode))
    .maybeSingle();
  if (error) {
    // El tema es opcional: si falla la lectura seguimos con el guardado local.
    console.warn('No se pudo leer el tema de pantalla', error.message);
    return null;
  }
  return normalizeScreenTheme((data as { playlist_id?: string } | null)?.playlist_id);
}

/** Publica el tema para que la TV lo vea en su sondeo periódico del control. */
export async function saveScreenTheme(screenCode: string, theme: ScreenTheme): Promise<void> {
  const { error } = await getSupabase()
    .from(TABLE)
    .upsert({
      screen_code: themeScreenCode(screenCode),
      playlist_id: theme,
      is_playing: false,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(error.message);
}
