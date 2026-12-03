import type { MonthlyGoalData, MonthlyGoalMilestone } from '../domain/models';

/** Clave de localStorage compartida entre /admin y la pantalla principal para la meta comercial. */
export const GOAL_STORAGE_KEY = 'simon-goal-data';

const MILESTONE_DEFS: {
  level: MonthlyGoalMilestone['level'];
  name: string;
  label: string;
  percentage: number;
}[] = [
  { level: 'bronce', name: 'bronce', label: 'Bronce 25%', percentage: 25 },
  { level: 'plata', name: 'plata', label: 'Plata 50%', percentage: 50 },
  { level: 'oro', name: 'oro', label: 'Oro 75%', percentage: 75 },
  { level: 'meta', name: 'meta', label: 'Meta 100%', percentage: 100 },
];

/** Calcula hitos alcanzados y mensajes a partir del porcentaje y mes. */
export function computeMonthlyGoal(progressPercentage: number, monthName: string): MonthlyGoalData {
  const safeProgress = Number.isFinite(progressPercentage)
    ? Math.max(0, Math.min(100, Math.round(progressPercentage)))
    : 0;
  const cleanMonth = monthName.trim() || 'mes actual';

  const milestones: MonthlyGoalMilestone[] = MILESTONE_DEFS.map((item) => ({
    level: item.level,
    label: item.label,
    percentage: item.percentage,
    reached: safeProgress >= item.percentage,
  }));

  const reached = MILESTONE_DEFS.filter((item) => safeProgress >= item.percentage);
  const lastReached = reached.at(-1);
  const nextPending = MILESTONE_DEFS.find((item) => safeProgress < item.percentage);

  const currentMilestone = lastReached
    ? lastReached.level === 'meta'
      ? 'Meta mensual alcanzada'
      : `Hito ${lastReached.name} alcanzado`
    : 'En camino al primer hito';

  const nextMilestone = nextPending
    ? `Próximo hito: ${nextPending.name} al ${nextPending.percentage}%`
    : '¡Objetivo del mes completado!';

  return {
    monthName: cleanMonth,
    progressPercentage: safeProgress,
    currentMilestone,
    nextMilestone,
    milestones,
  };
}

function isValidGoal(value: unknown): value is MonthlyGoalData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<MonthlyGoalData>;
  return (
    typeof candidate.monthName === 'string' &&
    typeof candidate.progressPercentage === 'number' &&
    Array.isArray(candidate.milestones)
  );
}

export function readStoredGoal(): MonthlyGoalData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GOAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidGoal(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function storeGoal(goal: MonthlyGoalData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(goal));
  } catch {
    // Sin localStorage el estado sigue funcionando en memoria.
  }
}
