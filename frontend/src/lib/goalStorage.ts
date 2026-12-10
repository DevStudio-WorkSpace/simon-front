import type { MonthlyGoalData, MonthlyGoalItem, MonthlyGoalMilestone } from '../domain/models';
import { limaTodayKey } from '../infrastructure/mocks/sprint2/attendanceEngine';

/** Clave de localStorage compartida entre /admin y la pantalla principal para la meta comercial. */
export const GOAL_STORAGE_KEY = 'simon-goal-data';

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function getCurrentMonthYear(todayISO: string = limaTodayKey()): {
  year: number;
  month: number;
  monthName: string;
  lastDayISO: string;
  daysRemaining: number;
} {
  const [y = 2026, m = 12, d = 1] = todayISO.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lastDayISO = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return {
    year: y,
    month: m,
    monthName: MONTHS_ES[Math.max(0, Math.min(11, m - 1))],
    lastDayISO,
    daysRemaining: Math.max(0, lastDay - d),
  };
}

export function computeDaysRemaining(
  deadlineDate?: string | null,
  todayISO: string = limaTodayKey(),
): number {
  const target =
    deadlineDate && /^\d{4}-\d{2}-\d{2}$/.test(deadlineDate)
      ? deadlineDate
      : getCurrentMonthYear(todayISO).lastDayISO;
  const [y1, m1, d1] = todayISO.split('-').map(Number);
  const [y2, m2, d2] = target.split('-').map(Number);
  const a = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const b = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.max(0, Math.round((b - a) / 86400000));
}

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
export function computeMonthlyGoal(
  progressPercentage: number,
  monthName: string,
  items?: MonthlyGoalItem[],
  year?: number,
): MonthlyGoalData {
  const safeProgress = Number.isFinite(progressPercentage)
    ? Math.max(0, Math.min(100, Math.round(progressPercentage)))
    : 0;
  const current = getCurrentMonthYear();
  const cleanMonth = monthName.trim() || current.monthName;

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
    year: year ?? current.year,
    progressPercentage: safeProgress,
    currentMilestone,
    nextMilestone,
    milestones,
    ...(items ? { items } : {}),
  };
}

/** Devuelve la lista normalizada de metas; si el objeto es legado, genera 1 meta inicial. */
export function resolveGoalItems(goal: MonthlyGoalData): MonthlyGoalItem[] {
  if (Array.isArray(goal.items) && goal.items.length > 0) {
    return goal.items;
  }
  const current = getCurrentMonthYear();
  return [
    {
      id: 'goal-default',
      title: `Meta comercial de ${current.monthName}`,
      progressPercentage: goal.progressPercentage,
      status: goal.progressPercentage >= 100 ? 'finalizado' : 'en_progreso',
      visible: true,
      imageDataUrl: null,
      deadlineDate: current.lastDayISO,
    },
  ];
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
