import type { ScreenTickerItem } from '../domain/models';

/** Clave de localStorage compartida entre /admin y la pantalla principal para la marquesina. */
export const TICKER_STORAGE_KEY = 'simon-ticker-items';

function isValidItem(value: unknown): value is ScreenTickerItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<ScreenTickerItem>;
  return (
    typeof item.id === 'string' &&
    typeof item.type === 'string' &&
    typeof item.text === 'string' &&
    (item.origin === 'manual' || item.origin === 'automatico') &&
    typeof item.active === 'boolean'
  );
}

/** Lista completa de mensajes de marquesina (activos y ocultos); null si no hay cambios locales. */
export function readStoredTickerItems(): ScreenTickerItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TICKER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidItem)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function storeTickerItems(items: ScreenTickerItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TICKER_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Sin localStorage el estado sigue funcionando en memoria.
  }
}
