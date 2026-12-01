import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { getMusicState } from '../../../infrastructure/supabase/musicApi';
import { BackgroundPlaylist } from './BackgroundPlaylist';

vi.mock('../../../infrastructure/supabase/client', () => ({ isSupabaseConfigured: true }));
vi.mock('../../../infrastructure/supabase/musicApi', () => ({ getMusicState: vi.fn() }));

type FakePlayer = {
  mute: ReturnType<typeof vi.fn>;
  unMute: ReturnType<typeof vi.fn>;
  setVolume: ReturnType<typeof vi.fn>;
  playVideo: ReturnType<typeof vi.fn>;
  pauseVideo: ReturnType<typeof vi.fn>;
  setLoop: ReturnType<typeof vi.fn>;
  getPlayerState: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
};

const PLAYLIST = 'PLA-LqkMtzdc4';

describe('BackgroundPlaylist', () => {
  let player: FakePlayer;
  const initialState = useScreenPlayerStore.getState();

  beforeEach(() => {
    vi.useFakeTimers();
    player = {
      mute: vi.fn(),
      unMute: vi.fn(),
      setVolume: vi.fn(),
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      setLoop: vi.fn(),
      getPlayerState: vi.fn(() => 1),
      destroy: vi.fn(),
    };

    Object.defineProperty(window, 'YT', {
      configurable: true,
      value: {
        Player: vi
          .fn()
          .mockImplementation(
            (
              _iframe: HTMLElement,
              options: { events: { onReady: (event: { target: FakePlayer }) => void } },
            ) => {
              options.events.onReady({ target: player });
              return player;
            },
          ),
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(getMusicState).mockReset();
    useScreenPlayerStore.setState(initialState);
  });

  // Carga la primera lectura de Supabase y deja que React renderice.
  async function renderWithMusic(music: {
    playlistId: string;
    isPlaying: boolean;
    skipRequestedAt: string | null;
  }) {
    vi.mocked(getMusicState).mockResolvedValue(music);
    const view = render(<BackgroundPlaylist />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    return view;
  }

  it('sin playlist configurada no muestra ningún reproductor', async () => {
    const { container } = await renderWithMusic({
      playlistId: '',
      isPlaying: true,
      skipRequestedAt: null,
    });

    expect(container.querySelector('iframe')).toBeNull();
    expect(player.playVideo).not.toHaveBeenCalled();
  });

  it('usa la playlist de Supabase, oculta y con bucle', async () => {
    const { container } = await renderWithMusic({
      playlistId: PLAYLIST,
      isPlaying: true,
      skipRequestedAt: null,
    });
    const iframe = container.querySelector('iframe') as HTMLIFrameElement;
    const src = iframe.getAttribute('src') ?? '';

    expect(src).toContain(`list=${PLAYLIST}`);
    expect(src).toContain('autoplay=1');
    expect(src).toContain('loop=1');
    expect(src).toContain('enablejsapi=1');
    expect(iframe.className).toContain('opacity-0');
    expect(iframe.className).toContain('w-[480px]');
    expect(iframe.className).toContain('h-[270px]');
    expect(iframe.getAttribute('referrerpolicy')).toBe('origin');
    expect(iframe.getAttribute('allow')).toContain('autoplay');
    expect(player.setLoop).toHaveBeenCalledWith(true);
    expect(player.mute).toHaveBeenCalled();
    expect(player.playVideo).toHaveBeenCalled();
    expect(container.querySelector('input')).toBeNull();
  });

  it('arranca silenciada y activa el sonido con la primera tecla', async () => {
    await renderWithMusic({ playlistId: PLAYLIST, isPlaying: true, skipRequestedAt: null });

    expect(player.mute).toHaveBeenCalledTimes(1);
    expect(player.unMute).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'ArrowRight' });

    expect(player.unMute).toHaveBeenCalledTimes(1);
    expect(player.setVolume).toHaveBeenCalledWith(60);
    expect(player.playVideo).toHaveBeenCalledTimes(2);
  });

  it('respeta la pausa del admin: no reproduce al cargar', async () => {
    await renderWithMusic({ playlistId: PLAYLIST, isPlaying: false, skipRequestedAt: null });

    expect(player.pauseVideo).toHaveBeenCalled();
    expect(player.playVideo).not.toHaveBeenCalled();
  });

  it('pasa a la siguiente canción cuando el admin pide saltar', async () => {
    vi.mocked(getMusicState)
      .mockResolvedValueOnce({ playlistId: PLAYLIST, isPlaying: true, skipRequestedAt: null })
      .mockResolvedValue({
        playlistId: PLAYLIST,
        isPlaying: true,
        skipRequestedAt: '2026-12-01T12:00:00Z',
      });
    const { container } = render(<BackgroundPlaylist />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const iframe = container.querySelector('iframe') as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, 'postMessage');
    expect(container.textContent).not.toContain('Siguiente canción');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    const commands = postMessage.mock.calls.map((call) => JSON.parse(call[0] as string));
    expect(commands.some((command) => command.func === 'nextVideo')).toBe(true);
    expect(commands.some((command) => command.func === 'unMute')).toBe(true);
    expect(container.textContent).toContain('Siguiente canción');
  });

  it('vuelve a la primera canción si la playlist terminó', async () => {
    vi.mocked(getMusicState)
      .mockResolvedValueOnce({ playlistId: PLAYLIST, isPlaying: true, skipRequestedAt: null })
      .mockResolvedValue({
        playlistId: PLAYLIST,
        isPlaying: true,
        skipRequestedAt: '2026-12-01T12:00:00Z',
      });
    const { container } = render(<BackgroundPlaylist />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const iframe = container.querySelector('iframe') as HTMLIFrameElement;
    const postMessage = vi.spyOn(iframe.contentWindow!, 'postMessage');

    fireEvent(
      window,
      new MessageEvent('message', {
        source: iframe.contentWindow,
        data: JSON.stringify({ event: 'onStateChange', info: 0 }),
      }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    const commands = postMessage.mock.calls.map((call) => JSON.parse(call[0] as string));
    expect(
      commands.some(
        (command) =>
          command.func === 'loadPlaylist' &&
          command.args.listType === 'playlist' &&
          command.args.index === 0,
      ),
    ).toBe(true);
    expect(commands.some((command) => command.func === 'nextVideo')).toBe(false);
  });
});
