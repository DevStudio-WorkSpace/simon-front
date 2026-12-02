import type { PunctualityData, PunctualityPeriodData } from '../../domain/models';
import { getSupabase } from './client';

const TABLE = 'music_control';
const SUFFIX = '__punctuality';

export interface PunctualityPayload {
  punctuality: PunctualityData;
  punctualityWeek: PunctualityPeriodData;
  punctualityMonth: PunctualityPeriodData;
}

function rowCode(screenCode: string): string {
  return `${screenCode}${SUFFIX}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parsePayload(raw: string | null | undefined): PunctualityPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isObject(parsed)) return null;
    if (
      !isObject(parsed.punctuality) ||
      !isObject(parsed.punctualityWeek) ||
      !isObject(parsed.punctualityMonth)
    ) {
      return null;
    }
    return parsed as unknown as PunctualityPayload;
  } catch {
    return null;
  }
}

export async function getPunctualityPayload(
  screenCode: string,
): Promise<PunctualityPayload | null> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('playlist_id')
    .eq('screen_code', rowCode(screenCode))
    .maybeSingle();
  if (error) {
    console.warn('No se pudo leer la puntualidad', error.message);
    return null;
  }
  return parsePayload((data as { playlist_id?: string } | null)?.playlist_id);
}

export async function savePunctualityPayload(
  screenCode: string,
  payload: PunctualityPayload,
): Promise<void> {
  const { error } = await getSupabase()
    .from(TABLE)
    .upsert({
      screen_code: rowCode(screenCode),
      playlist_id: JSON.stringify(payload),
      is_playing: false,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(error.message);
}
