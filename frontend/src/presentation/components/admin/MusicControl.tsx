'use client';

import React, { useEffect, useState } from 'react';
import { Music, Pause, Play, SkipForward } from 'lucide-react';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import {
  getMusicState,
  parsePlaylistId,
  requestMusicSkip,
  saveMusicPlaying,
  saveMusicPlaylist,
} from '../../../infrastructure/supabase/musicApi';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';

const POLL_MS = 3000;

/** Control de la música de fondo de la TV. Solo se maneja desde este panel. */
export function MusicControl() {
  const [playlistId, setPlaylistId] = useState('');
  const [playlistInput, setPlaylistInput] = useState('');
  const [isPlaying, setIsPlaying] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const code = useScreenPlayerStore.getState().screenCode;

    const poll = async () => {
      try {
        const music = await getMusicState(code);
        if (!stopped && music) {
          setPlaylistId(music.playlistId);
          setIsPlaying(music.isPlaying);
          setLoaded(true);
        }
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : 'No se pudo leer la música');
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };
    void poll();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const code = () => useScreenPlayerStore.getState().screenCode;

  const savePlaylist = async () => {
    const id = parsePlaylistId(playlistInput);
    if (id === null) {
      setError('Pegá un link de playlist de YouTube o su ID.');
      return;
    }
    try {
      await saveMusicPlaylist(code(), id);
      setPlaylistId(id);
      setPlaylistInput('');
      setError(null);
      setMessage(id ? 'Playlist guardada: la TV la carga en unos segundos' : 'Música desactivada');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la playlist');
    }
  };

  const togglePlaying = async () => {
    try {
      await saveMusicPlaying(code(), !isPlaying);
      setIsPlaying(!isPlaying);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la música');
    }
  };

  const skip = async () => {
    try {
      await requestMusicSkip(code());
      setError(null);
      setMessage('Siguiente canción enviada a la TV');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar de canción');
    }
  };

  return (
    <div className="glass-panel neumorph-shadow rounded-xl p-4 border border-slate-200 space-y-3 h-full flex flex-col justify-between">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Music className="w-4 h-4 text-[#E6007E]" />
            <span>Música de fondo</span>
          </h2>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
              !loaded
                ? 'bg-slate-100 text-slate-500'
                : !playlistId
                  ? 'bg-slate-100 text-slate-600'
                  : isPlaying
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
            }`}
          >
            {!loaded
              ? 'Cargando…'
              : !playlistId
                ? 'Sin playlist'
                : isPlaying
                  ? 'Sonando'
                  : 'En pausa'}
          </span>
        </div>

        {playlistId && (
          <p className="font-mono text-[11px] text-slate-500 truncate">Playlist: {playlistId}</p>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={playlistInput}
            onChange={(e) => setPlaylistInput(e.target.value)}
            placeholder="Link o ID de playlist de YouTube"
            className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium"
          />
          <button
            onClick={() => void savePlaylist()}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-white font-medium text-xs shrink-0"
          >
            Guardar
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void togglePlaying()}
            disabled={!playlistId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] disabled:opacity-50 text-white font-semibold text-xs"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pausar' : 'Reproducir'}
          </button>
          <button
            onClick={() => void skip()}
            disabled={!playlistId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-medium text-xs"
          >
            <SkipForward className="w-3.5 h-3.5" /> Siguiente
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-red-600">
            {error}
          </p>
        )}
        {!error && message && <p className="text-xs font-semibold text-emerald-700">{message}</p>}
      </div>
    </div>
  );
}
