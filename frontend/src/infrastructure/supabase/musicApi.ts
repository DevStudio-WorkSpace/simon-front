import { getSupabase } from './client';

const TABLE = 'music_control';

/** Estado de la música de fondo, administrado solo desde /admin. */
export interface MusicState {
  /** ID de la playlist de YouTube (vacío = sin música). */
  playlistId: string;
  isPlaying: boolean;
  /** Marca de tiempo de la última petición de "siguiente canción". */
  skipRequestedAt: string | null;
}

interface MusicRow {
  playlist_id: string;
  is_playing: boolean;
  skip_requested_at: string | null;
}

export async function getMusicState(screenCode: string): Promise<MusicState | null> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('playlist_id, is_playing, skip_requested_at')
    .eq('screen_code', screenCode)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as MusicRow;
  return {
    playlistId: row.playlist_id,
    isPlaying: row.is_playing,
    skipRequestedAt: row.skip_requested_at,
  };
}

export async function saveMusicPlaylist(screenCode: string, playlistId: string): Promise<void> {
  const { error } = await getSupabase().from(TABLE).upsert({
    screen_code: screenCode,
    playlist_id: playlistId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function saveMusicPlaying(screenCode: string, isPlaying: boolean): Promise<void> {
  const { error } = await getSupabase().from(TABLE).upsert({
    screen_code: screenCode,
    is_playing: isPlaying,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function requestMusicSkip(screenCode: string): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await getSupabase()
    .from(TABLE)
    .upsert({ screen_code: screenCode, skip_requested_at: now, updated_at: now });
  if (error) throw new Error(error.message);
}

/** Acepta la URL completa de la playlist o solo el ID; devuelve el ID o null si no sirve. */
export function parsePlaylistId(input: string): string | null {
  const value = input.trim();
  if (!value) return '';
  const fromUrl = /[?&]list=([A-Za-z0-9_-]+)/.exec(value)?.[1];
  if (fromUrl) return fromUrl;
  return /^[A-Za-z0-9_-]{6,}$/.test(value) ? value : null;
}
