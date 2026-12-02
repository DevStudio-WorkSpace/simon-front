export type ScreenTheme = 'light' | 'dark';

/** Clave de localStorage compartida entre /admin y la pantalla principal. */
export const SCREEN_THEME_STORAGE_KEY = 'simon-screen-theme';

export function normalizeScreenTheme(value: unknown): ScreenTheme | null {
  return value === 'light' || value === 'dark' ? value : null;
}

/** Tema guardado en este navegador; claro si no hay preferencia válida. */
export function readStoredScreenTheme(): ScreenTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    return normalizeScreenTheme(window.localStorage.getItem(SCREEN_THEME_STORAGE_KEY)) ?? 'light';
  } catch {
    return 'light';
  }
}

export function storeScreenTheme(theme: ScreenTheme): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCREEN_THEME_STORAGE_KEY, theme);
  } catch {
    // Sin localStorage (por ejemplo, un WebView restringido) el tema sigue funcionando en memoria.
  }
}
