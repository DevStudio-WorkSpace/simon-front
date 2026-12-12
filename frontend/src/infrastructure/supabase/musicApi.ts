import { getSupabase } from './client';
import { getScreenLiveState } from './rptechScreenApi';

/** Estado de la música de fondo, administrado desde /admin vía `simon_ajustar_pantalla`. */
export interface MusicState {
  /** ID de la playlist de YouTube (vacío = sin música). */
  playlistId: string;
  isPlaying: boolean;
  /** Marca de tiempo de la última petición de "siguiente canción". */
  skipRequestedAt: string | null;
}

export async function getMusicState(_screenCode: string): Promise<MusicState | null> {
  const live = await getScreenLiveState();
  if (!live) return null;
  return {
    playlistId: live.musica_lista ?? '',
    isPlaying: Boolean(live.musica_sonando),
    skipRequestedAt: live.musica_saltar_en ?? null,
  };
}

export async function saveMusicPlaylist(screenCode: string, playlistId: string): Promise<void> {
  const { error } = await getSupabase().rpc('simon_ajustar_pantalla', {
    p_pantalla: screenCode,
    p_ajustes: { musica_lista: playlistId || null },
  });
  if (error) throw new Error(error.message);
}

export async function saveMusicPlaying(screenCode: string, isPlaying: boolean): Promise<void> {
  const { error } = await getSupabase().rpc('simon_ajustar_pantalla', {
    p_pantalla: screenCode,
    p_ajustes: { musica_sonando: isPlaying },
  });
  if (error) throw new Error(error.message);
}

export async function requestMusicSkip(screenCode: string): Promise<void> {
  const { error } = await getSupabase().rpc('simon_ajustar_pantalla', {
    p_pantalla: screenCode,
    p_ajustes: { saltar: true },
  });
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
