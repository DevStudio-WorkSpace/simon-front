import type { OnTimeRecord, PunctualityData } from '../domain/models';
import { timeToMinutes } from './serviceDays';

/** Clave de localStorage compartida entre /admin y la pantalla principal. */
export const PUNCTUALITY_STORAGE_KEY = 'simon-punctuality-data';
const PUNCTUALITY_ARRIVALS_STORAGE_KEY = 'simon-punctuality-arrivals';

export interface ArrivalEvaluation {
  isLate: boolean;
  lateMinutes: number;
}

/** Evalúa si una llegada es tardanza según la hora de entrada y tolerancia. */
export function evaluateArrival(
  arrivalTime: string,
  entryTime: string,
  toleranceTime: string,
): ArrivalEvaluation {
  const arrivalMin = timeToMinutes(arrivalTime);
  const entryMin = timeToMinutes(entryTime);
  const rawToleranceMin = timeToMinutes(toleranceTime);
  const toleranceMin =
    rawToleranceMin < Number.MAX_SAFE_INTEGER ? Math.max(entryMin, rawToleranceMin) : entryMin;

  if (arrivalMin === Number.MAX_SAFE_INTEGER || entryMin === Number.MAX_SAFE_INTEGER) {
    return { isLate: false, lateMinutes: 0 };
  }

  if (arrivalMin <= toleranceMin) {
    return { isLate: false, lateMinutes: 0 };
  }

  return { isLate: true, lateMinutes: Math.max(1, arrivalMin - entryMin) };
}

/** Filtra las llegadas correspondientes a un día específico (YYYY-MM-DD). */
export function arrivalsForDate(
  arrivals: OnTimeRecord[],
  dateKey: string,
  fallbackToday: string,
): OnTimeRecord[] {
  return arrivals.filter((record) => (record.arrivalDate || fallbackToday) === dateKey);
}

/**
 * Calcula los indicadores de asistencia a partir de las llegadas registradas
 * y las reglas de entrada y tolerancia.
 */
export function computePunctuality(
  arrivals: OnTimeRecord[],
  base: PunctualityData,
): PunctualityData {
  const entryTime = base.improvementNotice.entryTime.trim() || '9:00';
  const toleranceTime = base.improvementNotice.toleranceTime.trim() || entryTime;

  const sorted = [...arrivals]
    .map((record) => ({
      ...record,
      technicianName: record.technicianName.trim(),
      arrivalTime: record.arrivalTime.trim(),
    }))
    .filter((record) => record.technicianName && record.arrivalTime)
    .sort(
      (a, b) =>
        timeToMinutes(a.arrivalTime) - timeToMinutes(b.arrivalTime) || a.position - b.position,
    );

  const onTimeList: OnTimeRecord[] = [];
  let tardinessCountToday = 0;
  let totalTardinessMinutes = 0;

  for (const record of sorted) {
    const { isLate, lateMinutes } = evaluateArrival(record.arrivalTime, entryTime, toleranceTime);
    if (isLate) {
      tardinessCountToday += 1;
      totalTardinessMinutes += lateMinutes;
    } else {
      onTimeList.push({ ...record, position: onTimeList.length + 1 });
    }
  }

  return {
    ...base,
    onTimeList,
    onTimeCount: onTimeList.length,
    totalTeamCount: onTimeList.length + tardinessCountToday,
    tardinessCountToday,
    totalTardinessMinutes,
    anonymousTardinessBadge: tardinessCountToday,
    improvementNotice: {
      ...base.improvementNotice,
      entryTime,
      toleranceTime,
    },
  };
}

function isValidPunctuality(value: unknown): value is PunctualityData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PunctualityData>;
  return (
    Array.isArray(candidate.onTimeList) &&
    Array.isArray(candidate.weeklyTardinessHistory) &&
    typeof candidate.improvementNotice === 'object' &&
    candidate.improvementNotice !== null &&
    typeof candidate.longestStreak === 'object' &&
    candidate.longestStreak !== null
  );
}

/** Puntualidad guardada en este navegador; null si no hay cambios locales. */
export function readStoredPunctuality(): PunctualityData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUNCTUALITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidPunctuality(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function storePunctuality(data: PunctualityData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PUNCTUALITY_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Sin localStorage el estado sigue funcionando en memoria.
  }
}

/** Lista completa de llegadas por fecha (incluye tardanzas) para el editor en /admin. */
export function readStoredArrivals(): OnTimeRecord[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUNCTUALITY_ARRIVALS_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OnTimeRecord[]) : null;
  } catch {
    return null;
  }
}

export function storeArrivals(arrivals: OnTimeRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PUNCTUALITY_ARRIVALS_STORAGE_KEY, JSON.stringify(arrivals));
  } catch {
    // Sin localStorage las llegadas siguen funcionando en memoria.
  }
}

export function clearStoredPunctuality(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PUNCTUALITY_STORAGE_KEY);
    window.localStorage.removeItem(PUNCTUALITY_ARRIVALS_STORAGE_KEY);
  } catch {
    // Sin localStorage no hay nada que limpiar.
  }
}
