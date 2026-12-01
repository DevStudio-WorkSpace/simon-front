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
    <div className="glass-panel neumorph-shadow rounded-2xl p-6 border border-slate-200 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Music className="w-5 h-5 text-[#E6007E]" />
          <span>Música de fondo de la TV</span>
        </h2>
        <span
          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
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

      <p className="text-sm text-slate-500">
        La TV no tiene música propia: solo suena la playlist que cargues aquí.
        {playlistId && (
          <span className="block font-mono text-xs text-slate-700 mt-1">
            Playlist actual: {playlistId}
          </span>
        )}
      </p>

      <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
        <input
          type="text"
          value={playlistInput}
          onChange={(e) => setPlaylistInput(e.target.value)}
          placeholder="Link o ID de la playlist de YouTube (vacío para quitar la música)"
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
        />
        <button
          onClick={() => void savePlaylist()}
          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-bold text-sm"
        >
          Guardar playlist
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => void togglePlaying()}
          disabled={!playlistId}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E6007E] hover:bg-[#C9006E] disabled:opacity-50 text-white font-bold text-sm shadow"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isPlaying ? 'Pausar música' : 'Reproducir música'}
        </button>
        <button
          onClick={() => void skip()}
          disabled={!playlistId}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-bold text-sm"
        >
          <SkipForward className="w-4 h-4" /> Siguiente canción
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
      {!error && message && <p className="text-sm font-semibold text-emerald-700">{message}</p>}
    </div>
  );
}
