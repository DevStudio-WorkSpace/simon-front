import type { SlideViewConfig } from '../../domain/models';
import { normalizeScreenTheme, type ScreenTheme } from '../../lib/screenTheme';
import { getSupabase } from './client';
import { getFallbackScreenTheme } from './screenThemeApi';

const TABLE = 'screen_control';

/** Estado de control compartido entre el admin y la TV. Una fila por pantalla. */
export interface ScreenControlState {
  isPaused: boolean;
  currentViewId: number | null;
  viewsConfig: SlideViewConfig[];
  /** Tema visual de la pantalla principal. */
  theme?: ScreenTheme;
}

interface ScreenControlRow {
  is_paused: boolean;
  current_view_id: number | null;
  views_config: SlideViewConfig[];
  theme?: string | null;
}

// Proyectos sin la migración de tema: recordamos que la columna no existe para
// no intentar escribirla en cada cambio.
let themeColumnSupported: boolean | null = null;

export async function getScreenControl(screenCode: string): Promise<ScreenControlState | null> {
  const [rowResult, fallbackTheme] = await Promise.all([
    getSupabase().from(TABLE).select('*').eq('screen_code', screenCode).maybeSingle(),
    getFallbackScreenTheme(screenCode),
  ]);
  const { data, error } = rowResult;
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as ScreenControlRow;
  if (Object.prototype.hasOwnProperty.call(row, 'theme')) themeColumnSupported = true;
  return {
    isPaused: row.is_paused,
    currentViewId: row.current_view_id,
    viewsConfig: row.views_config,
    theme: normalizeScreenTheme(row.theme) ?? fallbackTheme ?? undefined,
  };
}

function isMissingThemeColumn(error: { message?: string }): boolean {
  const message = error.message?.toLowerCase() ?? '';
  return (
    message.includes('theme') && (message.includes('column') || message.includes('schema cache'))
  );
}

export async function saveScreenControl(
  screenCode: string,
  state: ScreenControlState,
): Promise<void> {
  const supabase = getSupabase();
  const baseRow = {
    screen_code: screenCode,
    is_paused: state.isPaused,
    current_view_id: state.currentViewId,
    views_config: state.viewsConfig,
    updated_at: new Date().toISOString(),
  };
  const includeTheme = Boolean(state.theme) && themeColumnSupported !== false;

  const { error } = await supabase.from(TABLE).upsert({
    ...baseRow,
    ...(includeTheme ? { theme: state.theme } : {}),
  });
  if (!error) {
    if (includeTheme) themeColumnSupported = true;
    return;
  }

  // Proyectos sin la migración de tema: guardamos el control igual. El tema se
  // publica por separado en una fila oculta de `music_control`.
  if (includeTheme && isMissingThemeColumn(error)) {
    themeColumnSupported = false;
    const retry = await supabase.from(TABLE).upsert(baseRow);
    if (retry.error) throw new Error(retry.error.message);
    return;
  }

  throw new Error(error.message);
}
