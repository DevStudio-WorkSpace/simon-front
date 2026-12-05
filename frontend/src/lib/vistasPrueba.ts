import type { SlideViewType } from '../domain/models';

/** Páginas de prueba: una URL por vista, sin rotación ni control de la TV principal. */
export const VISTAS_PRUEBA: Record<string, { tipo: SlideViewType; titulo: string }> = {
  servicios: { tipo: 'servicios', titulo: 'Servicios de hoy' },
  'puntualidad-hoy': { tipo: 'puntualidad', titulo: 'Puntualidad de hoy' },
  'puntualidad-semana': { tipo: 'puntualidad_semana', titulo: 'Puntualidad de la semana' },
  'puntualidad-mes': { tipo: 'puntualidad_mes', titulo: 'Puntualidad del mes' },
  ranking: { tipo: 'ranking', titulo: 'Ranking del mes' },
  meta: { tipo: 'meta', titulo: 'Meta del mes' },
  anuncio: { tipo: 'anuncio', titulo: 'Anuncio de hoy' },
  actividades: { tipo: 'actividades', titulo: 'Actividades internas' },
};
