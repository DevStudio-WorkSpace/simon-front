// Fechas de servicios en zona horaria de Lima (YYYY-MM-DD).
export const SERVICE_TIME_ZONE = 'America/Lima';

/** Fecha de hoy en Lima como YYYY-MM-DD. */
export function todayKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SERVICE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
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

/** Etiqueta de separador: HOY, MAÑANA o la fecha (por ejemplo "Vie 04/12"). */
export function dayGroupLabel(group: string, today: string): string {
  if (group === 'hoy') return 'HOY';
  if (group === addDays(today, 1)) return 'MAÑANA';
  const date = new Date(`${group}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat('es-PE', {
    weekday: 'short',
    timeZone: SERVICE_TIME_ZONE,
  }).format(date);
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
