// Fechas de servicios en zona horaria de Lima (YYYY-MM-DD).
export const SERVICE_TIME_ZONE = 'America/Lima';

// Los formateadores de Intl son costosos de crear: se reutilizan entre renders.
const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SERVICE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const weekdayFormatter = new Intl.DateTimeFormat('es-PE', {
  weekday: 'short',
  timeZone: SERVICE_TIME_ZONE,
});
const monthFormatter = new Intl.DateTimeFormat('es-PE', {
  month: 'short',
  timeZone: SERVICE_TIME_ZONE,
});

/** Fecha de hoy en Lima como YYYY-MM-DD. */
export function todayKey(now: Date = new Date()): string {
  const parts = dayKeyFormatter.formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Suma días a una fecha YYYY-MM-DD. */
export function addDays(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

/** Grupo de un servicio: 'hoy' para hoy o fechas pasadas, o la fecha si es posterior. */
export function dayGroupOf(serviceDate: string | undefined, today: string): string {
  if (!serviceDate || serviceDate <= today) return 'hoy';
  return serviceDate;
}

export interface DateParts {
  /** Día de la semana, por ejemplo "Mié". */
  weekday: string;
  /** Número de día, por ejemplo "03". */
  day: string;
  /** Mes abreviado, por ejemplo "Dic". */
  month: string;
}

/** Partes de una fecha para tablas: día de la semana, número de día y mes. */
export function dateParts(serviceDate: string | undefined, today: string): DateParts {
  const key = serviceDate || today;
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return { weekday: key, day: '', month: '' };
  const weekday = weekdayFormatter.format(date).replace('.', '');
  const month = monthFormatter.format(date).replace('.', '');
  const [, , day] = key.split('-');
  const capitalize = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  return { weekday: capitalize(weekday), day, month: capitalize(month) };
}

/** Etiqueta corta de día para tablas: "Mié 03 dic" (día de la semana, día y mes). */
export function shortDateLabel(serviceDate: string | undefined, today: string): string {
  const { weekday, day, month } = dateParts(serviceDate, today);
  return `${weekday} ${day} ${month}`.trim();
}

/** Fecha corta sin nombre del día para la TV: "03 Dic". */
export function dayMonthLabel(serviceDate: string | undefined, today: string): string {
  const { weekday, day, month } = dateParts(serviceDate, today);
  return day || month ? `${day} ${month}`.trim() : weekday;
}

/** Minutos desde medianoche para ordenar horas; vacías o inválidas quedan al final. */
export function timeToMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time.trim());
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Etiqueta de separador: HOY, MAÑANA o la fecha (por ejemplo "Vie 04/12"). */
export function dayGroupLabel(group: string, today: string): string {
  if (group === 'hoy') return 'HOY';
  if (group === addDays(today, 1)) return 'MAÑANA';
  const date = new Date(`${group}T12:00:00Z`);
  const weekday = weekdayFormatter.format(date);
  const [, month, day] = group.split('-');
  return `${weekday.replace('.', '')} ${day}/${month}`.toUpperCase();
}

/** Opciones de día para el editor: Hoy, Mañana y los siguientes 13 días. */
export function dayOptions(today: string): Record<string, string> {
  const options: Record<string, string> = {};
  for (let offset = 0; offset < 15; offset += 1) {
    const key = addDays(today, offset);
    options[key] = offset === 0 ? 'Hoy' : offset === 1 ? 'Mañana' : dayGroupLabel(key, today);
  }
  return options;
}
