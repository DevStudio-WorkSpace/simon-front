import type { SlideViewConfig } from '../../domain/models';
import { getSupabase } from './client';

const TABLE = 'screen_control';

/** Estado de control compartido entre el admin y la TV. Una fila por pantalla. */
export interface ScreenControlState {
  isPaused: boolean;
  currentViewId: number | null;
  viewsConfig: SlideViewConfig[];
}

interface ScreenControlRow {
  is_paused: boolean;
  current_view_id: number | null;
  views_config: SlideViewConfig[];
}

export async function getScreenControl(screenCode: string): Promise<ScreenControlState | null> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('is_paused, current_view_id, views_config')
    .eq('screen_code', screenCode)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as ScreenControlRow;
  return {
    isPaused: row.is_paused,
    currentViewId: row.current_view_id,
    viewsConfig: row.views_config,
  };
}

export async function saveScreenControl(
  screenCode: string,
  state: ScreenControlState,
): Promise<void> {
  const { error } = await getSupabase().from(TABLE).upsert({
    screen_code: screenCode,
    is_paused: state.isPaused,
    current_view_id: state.currentViewId,
    views_config: state.viewsConfig,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}
