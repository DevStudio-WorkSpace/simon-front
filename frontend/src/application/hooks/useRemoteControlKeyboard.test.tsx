import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRemoteControlKeyboard } from './useRemoteControlKeyboard';
import { useScreenPlayerStore } from '../store/screenPlayerStore';

function Harness() {
  useRemoteControlKeyboard();
  return <button>Control</button>;
}

describe('useRemoteControlKeyboard', () => {
  const initialState = useScreenPlayerStore.getState();

  afterEach(() => {
    vi.useRealTimers();
    useScreenPlayerStore.setState(initialState);
  });

  it('navega y pausa con los botones del mando', () => {
    const nextSlide = vi.fn();
    const prevSlide = vi.fn();
    const togglePause = vi.fn();
    useScreenPlayerStore.setState({ nextSlide, prevSlide, togglePause });
    render(<Harness />);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'Enter' });

    expect(nextSlide).toHaveBeenCalledOnce();
    expect(prevSlide).toHaveBeenCalledOnce();
    expect(togglePause).toHaveBeenCalledOnce();
  });

  it('deja que OK active el botón enfocado sin pausar el reproductor', () => {
    const togglePause = vi.fn();
    useScreenPlayerStore.setState({ togglePause });
    const { getByRole } = render(<Harness />);

    fireEvent.keyDown(getByRole('button'), { key: 'Enter' });

    expect(togglePause).not.toHaveBeenCalled();
  });

  it('cambia de canción con tres arriba seguidos en vista 1', () => {
    const skipPlaylistSong = vi.fn();
    useScreenPlayerStore.setState({ skipPlaylistSong, currentViewIndex: 0, currentSlide: 1 });
    render(<Harness />);

    vi.useFakeTimers();
    vi.setSystemTime(0);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    vi.setSystemTime(500);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    vi.setSystemTime(1000);
    fireEvent.keyDown(window, { key: 'ArrowUp' });

    expect(skipPlaylistSong).toHaveBeenCalledOnce();
  });

  it('acepta la tecla Up que envían algunos controles de TV', () => {
    const skipPlaylistSong = vi.fn();
    useScreenPlayerStore.setState({ skipPlaylistSong, currentViewIndex: 0, currentSlide: 1 });
    render(<Harness />);

    fireEvent.keyDown(window, { key: 'Up' });
    fireEvent.keyDown(window, { key: 'Up' });
    fireEvent.keyDown(window, { key: 'Up' });

    expect(skipPlaylistSong).toHaveBeenCalledOnce();
  });

  it('no cambia de canción si las pulsaciones se separan más de 1,5 s', () => {
    const skipPlaylistSong = vi.fn();
    useScreenPlayerStore.setState({ skipPlaylistSong, currentViewIndex: 0, currentSlide: 1 });
    render(<Harness />);

    vi.useFakeTimers();
    vi.setSystemTime(0);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    vi.setSystemTime(1600);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });

    expect(skipPlaylistSong).not.toHaveBeenCalled();
  });

  it('no cambia de canción fuera de la vista 1 ni al mantener presionada la tecla', () => {
    const skipPlaylistSong = vi.fn();
    const prevSlide = vi.fn();
    useScreenPlayerStore.setState({
      skipPlaylistSong,
      prevSlide,
      currentViewIndex: 1,
      currentSlide: 2,
    });
    render(<Harness />);

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(skipPlaylistSong).not.toHaveBeenCalled();

    useScreenPlayerStore.setState({ currentViewIndex: 0 });
    fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true });
    fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true });
    fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true });
    expect(skipPlaylistSong).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(skipPlaylistSong).not.toHaveBeenCalled();
    expect(prevSlide).toHaveBeenCalledOnce();
  });
});
