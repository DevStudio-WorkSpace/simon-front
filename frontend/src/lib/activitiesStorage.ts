import type { InternalActivitiesData } from '../domain/models';

/** Clave de localStorage compartida entre /admin y la TV para actividades internas y bitácora. */
export const ACTIVITIES_STORAGE_KEY = 'simon-activities-data';

/** Recalcula los contadores de KPI a partir de las actividades vigentes. */
export function recalculateActivities(data: InternalActivitiesData): InternalActivitiesData {
  const activities = data.activities;
  return {
    ...data,
    inProgressCount: activities.filter((item) => item.state === 'en_curso').length,
    pausedByServiceCount: activities.filter((item) => item.state === 'pausada_por_servicio').length,
    readyForReviewCount: activities.filter((item) => item.state === 'lista_para_revision').length,
  };
}

function isValidActivities(value: unknown): value is InternalActivitiesData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<InternalActivitiesData>;
  return Array.isArray(candidate.activities) && Array.isArray(candidate.activityLog);
}

export function readStoredActivities(): InternalActivitiesData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVITIES_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidActivities(parsed) ? recalculateActivities(parsed) : null;
  } catch {
    return null;
  }
}

export function storeActivities(data: InternalActivitiesData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Sin localStorage el estado sigue funcionando en memoria.
  }
}
