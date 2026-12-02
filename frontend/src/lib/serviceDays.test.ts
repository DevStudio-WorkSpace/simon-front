import { describe, expect, it } from 'vitest';
import { dateParts, shortDateLabel, timeToMinutes } from './serviceDays';

describe('shortDateLabel', () => {
  it('incluye día de la semana, número de día y mes', () => {
    expect(shortDateLabel('2026-12-03', '2026-12-02')).toBe('Jue 03 Dic');
  });

  it('usa la fecha de hoy cuando el servicio no tiene día', () => {
    expect(shortDateLabel(undefined, '2026-12-02')).toBe('Mié 02 Dic');
  });
});

describe('dateParts', () => {
  it('separa día de la semana, número de día y mes', () => {
    expect(dateParts('2026-12-03', '2026-12-02')).toEqual({
      weekday: 'Jue',
      day: '03',
      month: 'Dic',
    });
  });

  it('usa la fecha de hoy cuando no hay día', () => {
    expect(dateParts(undefined, '2026-12-02')).toEqual({
      weekday: 'Mié',
      day: '02',
      month: 'Dic',
    });
  });
});

describe('timeToMinutes', () => {
  it('convierte horas con y sin cero inicial', () => {
    expect(timeToMinutes('9:05')).toBe(545);
    expect(timeToMinutes('09:05')).toBe(545);
    expect(timeToMinutes('18:30')).toBe(1110);
  });

  it('manda las horas vacías o inválidas al final', () => {
    expect(timeToMinutes('')).toBe(Number.MAX_SAFE_INTEGER);
    expect(timeToMinutes('sin hora')).toBe(Number.MAX_SAFE_INTEGER);
  });
});
