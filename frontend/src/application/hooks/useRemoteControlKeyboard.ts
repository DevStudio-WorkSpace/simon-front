'use client';

import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useScreenPlayerStore } from '../store/screenPlayerStore';

const TRIPLE_UP_WINDOW_MS = 1500;
const TRIPLE_UP_COUNT = 3;

// Some TV WebViews report the remote's up key as "Up" or keyCode 38.
const isUpKey = (event: KeyboardEvent): boolean =>
  event.key === 'ArrowUp' || event.key === 'Up' || event.keyCode === 38;

export function useRemoteControlKeyboard() {
  const { nextSlide, prevSlide, togglePause, goToSlide, skipPlaylistSong } = useScreenPlayerStore(
    useShallow((state) => ({
      nextSlide: state.nextSlide,
      prevSlide: state.prevSlide,
      togglePause: state.togglePause,
      goToSlide: state.goToSlide,
      skipPlaylistSong: state.skipPlaylistSong,
    })),
  );

  useEffect(() => {
    let upPresses: number[] = [];

    const handleKeyDown = (event: KeyboardEvent) => {
      // Detect the gesture before any other listener can consume the key.
      if (isUpKey(event)) {
        if (event.repeat) {
          upPresses = [];
          return;
        }
        const state = useScreenPlayerStore.getState();
        const view = state.getCurrentView();
        if (view?.id !== 1 && view?.tipo !== 'servicios' && state.currentSlide !== 1) {
          upPresses = [];
          return;
        }
        event.preventDefault();
        const now = Date.now();
        upPresses = [...upPresses, now].filter((pressAt) => now - pressAt <= TRIPLE_UP_WINDOW_MS);
        if (upPresses.length >= TRIPLE_UP_COUNT) {
          upPresses = [];
          skipPlaylistSong();
        }
        return;
      }
      upPresses = [];

      if (event.defaultPrevented || useScreenPlayerStore.getState().isEditingServices) return;
      const target = event.target;

      // Don't steal keys while the user is typing
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      // OK/Enter or Space on a focused button must activate that button only.
      // Otherwise the global action and the button's onClick both run.
      if (
        (event.key === 'Enter' || event.key === ' ') &&
        target instanceof Element &&
        target.closest('button, a, [role="button"]')
      ) {
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault();
          prevSlide();
          break;

        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault();
          nextSlide();
          break;

        case ' ': // Space
        case 'Enter':
        case 'b':
        case 'B':
        case '.':
        case 'MediaPlayPause': // dedicated play/pause key on TV remotes
          event.preventDefault();
          togglePause();
          break;

        // Number keys 1-6 for quick testing
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
          event.preventDefault();
          goToSlide(parseInt(event.key, 10));
          break;

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [nextSlide, prevSlide, togglePause, goToSlide, skipPlaylistSong]);
}
