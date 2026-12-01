'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { getMusicState } from '../../../infrastructure/supabase/musicApi';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';

// La playlist, el play/pausa y el "siguiente" los controla solo el panel de admin (Supabase).
const VOLUME = 60;
const AUTO_UNMUTE_DELAY_MS = 1200;
const PLAY_RETRY_MS = 1000;
const MAX_PLAY_RETRIES = 60;
const MUSIC_POLL_MS = 2000;

type YTPlayer = {
  mute(): void;
  unMute(): void;
  setVolume(volume: number): void;
  playVideo(): void;
  pauseVideo(): void;
  setLoop(loop: boolean): void;
  getPlayerState(): number;
  destroy(): void;
};

type YTPlayerEvent = { target: YTPlayer };

type YTNamespace = {
  Player: new (
    target: HTMLElement,
    options: {
      events: {
        onReady: (event: YTPlayerEvent) => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
        onAutoplayBlocked?: () => void;
      };
    },
  ) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const buildEmbedUrl = (playlistId: string): string => {
  const url = new URL('https://www.youtube.com/embed');
  url.search = new URLSearchParams({
    listType: 'playlist',
    list: playlistId,
    autoplay: '1',
    controls: '0',
    loop: '1',
    playlist: playlistId,
    playsinline: '1',
    disablekb: '1',
    rel: '0',
    fs: '0',
    enablejsapi: '1',
    origin: window.location.origin,
    widget_referrer: window.location.href,
  }).toString();
  return url.toString();
};

// The IFrame API uses these messages internally; sending them directly keeps
// playback alive in kiosk WebViews where window.YT may never be available.
const sendCommand = (
  iframe: HTMLIFrameElement | null,
  func: string,
  args: string | number | object = '',
) => {
  const target = iframe?.contentWindow;
  if (!target) return;
  target.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
};

const INTERACTION_EVENTS = ['keydown', 'pointerdown', 'touchstart', 'click'] as const;

export const BackgroundPlaylist: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const interactedRef = useRef(false);
  const autoUnmuteRef = useRef(false);
  const mountedRef = useRef(true);
  const endedRef = useRef(false);
  const wantPlayingRef = useRef(true);
  const lastSkipRef = useRef<string | null | undefined>(undefined);
  const playlistRef = useRef('');
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playlistId, setPlaylistId] = useState('');
  const [isPlaying, setIsPlaying] = useState(true);
  const [skipTick, setSkipTick] = useState(0);
  const [showSkipNotice, setShowSkipNotice] = useState(false);
  const [src, setSrc] = useState('');

  // Lee la música desde Supabase: lo que cambie el admin llega a la TV en pocos segundos.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const code = useScreenPlayerStore.getState().screenCode;

    const poll = async () => {
      try {
        const music = await getMusicState(code);
        if (!stopped && music) {
          playlistRef.current = music.playlistId;
          setPlaylistId(music.playlistId);
          setIsPlaying(music.isPlaying);
          // La primera lectura solo fija la referencia; un cambio posterior es un "siguiente".
          if (lastSkipRef.current !== undefined && music.skipRequestedAt !== lastSkipRef.current) {
            setSkipTick((tick) => tick + 1);
          }
          lastSkipRef.current = music.skipRequestedAt;
        }
      } catch (err: unknown) {
        console.error('No se pudo leer la música de fondo', err);
      }
      if (!stopped) timer = setTimeout(poll, MUSIC_POLL_MS);
    };
    void poll();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Sin playlist configurada no hay iframe: la TV funciona sin música.
  useEffect(() => {
    setSrc(playlistId ? buildEmbedUrl(playlistId) : '');
  }, [playlistId]);

  // Play/pausa desde el admin.
  useEffect(() => {
    wantPlayingRef.current = isPlaying;
    const player = playerRef.current;
    if (readyRef.current && player) {
      if (isPlaying) player.playVideo();
      else player.pauseVideo();
    }
    sendCommand(iframeRef.current, isPlaying ? 'playVideo' : 'pauseVideo');
  }, [isPlaying]);

  // "Siguiente canción" desde el admin.
  useEffect(() => {
    if (skipTick === 0) return;

    if (endedRef.current) {
      // The last song finished: start the playlist again from the first one.
      sendCommand(iframeRef.current, 'loadPlaylist', {
        listType: 'playlist',
        list: playlistRef.current,
        index: 0,
      });
      endedRef.current = false;
    } else {
      sendCommand(iframeRef.current, 'nextVideo');
    }

    // The admin request is a deliberate action, so sound can be restored here.
    sendCommand(iframeRef.current, 'setVolume', VOLUME);
    sendCommand(iframeRef.current, 'unMute');
    if (wantPlayingRef.current) sendCommand(iframeRef.current, 'playVideo');

    setShowSkipNotice(true);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setShowSkipNotice(false), 2000);
  }, [skipTick]);

  useEffect(
    () => () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!src) return;
    mountedRef.current = true;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let unmuteTimer: ReturnType<typeof setTimeout> | null = null;
    let retryTimer: ReturnType<typeof setInterval> | null = null;
    let retries = 0;

    const unmute = () => {
      const player = playerRef.current;
      if (!player || !readyRef.current || !wantPlayingRef.current) return;
      player.unMute();
      player.setVolume(VOLUME);
      player.playVideo();
    };

    const keepPlaying = () => {
      const player = playerRef.current;
      if (!player || !readyRef.current || !wantPlayingRef.current) return;
      if (player.getPlayerState() !== 1) player.playVideo();
      if (interactedRef.current || autoUnmuteRef.current) unmute();
      retries += 1;
      if (retries >= MAX_PLAY_RETRIES && retryTimer) {
        clearInterval(retryTimer);
        retryTimer = null;
      }
    };

    const onFirstInteraction = () => {
      interactedRef.current = true;
      autoUnmuteRef.current = true;
      unmute();
      INTERACTION_EVENTS.forEach((event) => window.removeEventListener(event, onFirstInteraction));
    };

    // Fallback state tracking when window.YT is unavailable in the TV WebView.
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow || typeof event.data !== 'string') return;
      try {
        const data = JSON.parse(event.data) as { event?: string; info?: number };
        if (data.event === 'onStateChange' && typeof data.info === 'number') {
          endedRef.current = data.info === 0;
        }
      } catch {
        // Ignore messages that are not from the player.
      }
    };

    const createPlayer = () => {
      if (!mountedRef.current || playerRef.current || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(iframe, {
        events: {
          onReady: (event) => {
            readyRef.current = true;
            endedRef.current = false;
            event.target.setLoop(true);
            event.target.mute();
            event.target.setVolume(VOLUME);
            if (wantPlayingRef.current) event.target.playVideo();
            else event.target.pauseVideo();

            // En kiosco no siempre llega una tecla: se intenta activar el sonido
            // automáticamente y se reintentan play/unmute si el navegador frena.
            unmuteTimer = setTimeout(() => {
              autoUnmuteRef.current = true;
              unmute();
            }, AUTO_UNMUTE_DELAY_MS);
            retryTimer = setInterval(keepPlaying, PLAY_RETRY_MS);

            if (interactedRef.current) unmute();
          },
          onStateChange: (event) => {
            endedRef.current = event.data === 0;
          },
          onError: () => {
            // Sin música la TV sigue funcionando.
          },
          onAutoplayBlocked: () => {
            // Los reintentos y la primera interacción lo vuelven a intentar.
          },
        },
      });
    };

    INTERACTION_EVENTS.forEach((event) => window.addEventListener(event, onFirstInteraction));
    window.addEventListener('message', handleMessage);

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        createPlayer();
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      mountedRef.current = false;
      INTERACTION_EVENTS.forEach((event) => window.removeEventListener(event, onFirstInteraction));
      window.removeEventListener('message', handleMessage);
      if (unmuteTimer) clearTimeout(unmuteTimer);
      if (retryTimer) clearInterval(retryTimer);
      playerRef.current?.destroy();
      playerRef.current = null;
      readyRef.current = false;
    };
  }, [src]);

  return (
    <>
      {src && (
        <iframe
          ref={iframeRef}
          src={src}
          title="Música de fondo"
          aria-hidden="true"
          tabIndex={-1}
          referrerPolicy="origin"
          className="pointer-events-none fixed left-0 top-0 -z-10 h-[270px] w-[480px] opacity-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        />
      )}
      {showSkipNotice && (
        <div className="pointer-events-none fixed bottom-6 right-6 z-50 rounded-lg bg-[#E6007E] px-4 py-2 text-sm font-bold text-white shadow-lg">
          Siguiente canción
        </div>
      )}
    </>
  );
};
