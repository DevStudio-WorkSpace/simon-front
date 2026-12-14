import type { AnnouncementData } from '../../domain/models';
import { getSupabase, isSupabaseConfigured } from './client';

/** Tabla oficial en RP-TECH (docs/guia-front-v1.md). */
const TABLE = 'simon_anuncios';
const LOCAL_KEY = 'simon-local-announcements';

interface RptechAnuncioRow {
  id: string;
  etiqueta: string | null;
  titulo: string;
  descripcion: string | null;
  responsables: string[] | null;
  desde: string | null;
  hasta: string | null;
  activo: boolean;
  orden: number;
}

export interface AnnouncementDraft {
  id?: string;
  timeTag: string;
  title: string;
  description: string;
  responsibleGuides: string[];
  active: boolean;
  position?: number;
  startsAt?: string;
  endsAt?: string;
}

function readLocal(): AnnouncementData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnnouncementData[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(items: AnnouncementData[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
  } catch {
    // Sin espacio o modo privado
  }
}

function fromRow(row: RptechAnuncioRow): AnnouncementData {
  return {
    id: row.id,
    timeTag: row.etiqueta ?? '',
    title: row.titulo,
    description: row.descripcion ?? '',
    responsibleGuides: Array.isArray(row.responsables) ? row.responsables : [],
    remainingSeconds: 0,
    startsAt: row.desde ?? '',
    endsAt: row.hasta ?? '',
    active: Boolean(row.activo),
  };
}

function toPayload(draft: AnnouncementDraft) {
  return {
    etiqueta: draft.timeTag.trim() || null,
    titulo: draft.title.trim(),
    descripcion: draft.description.trim() || null,
    responsables: draft.responsibleGuides,
    activo: draft.active,
    ...(draft.startsAt ? { desde: draft.startsAt } : {}),
    ...(draft.endsAt ? { hasta: draft.endsAt } : {}),
    ...(draft.position !== undefined ? { orden: draft.position } : {}),
  };
}

/** Filtra los anuncios vigentes según desde/hasta en la hora actual. */
export function filterActiveAnnouncements(items: AnnouncementData[]): AnnouncementData[] {
  const now = Date.now();
  return items.filter((item) => {
    if (!item.active) return false;
    if (item.startsAt) {
      const startMs = Date.parse(item.startsAt);
      if (!Number.isNaN(startMs) && now < startMs) return false;
    }
    if (item.endsAt) {
      const endMs = Date.parse(item.endsAt);
      if (!Number.isNaN(endMs) && now > endMs) return false;
    }
    return true;
  });
}

/** Lista todos los anuncios desde RP-TECH (`simon_anuncios`), ordenados por `orden`. */
export async function listAnnouncements(): Promise<AnnouncementData[]> {
  if (!isSupabaseConfigured) return readLocal();

  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('id, etiqueta, titulo, descripcion, responsables, desde, hasta, activo, orden')
    .order('orden', { ascending: true });

  if (error) {
    if (error.code === '42501') return [];
    throw new Error(error.message);
  }
  return ((data ?? []) as RptechAnuncioRow[]).map(fromRow);
}

/** Crea o actualiza un anuncio fila por fila en `simon_anuncios` (la base genera el uuid). */
export async function saveAnnouncement(draft: AnnouncementDraft): Promise<AnnouncementData> {
  if (!isSupabaseConfigured) {
    const items = readLocal();
    const saved: AnnouncementData = {
      id: draft.id ?? `ann-${Date.now()}`,
      timeTag: draft.timeTag.trim(),
      title: draft.title.trim(),
      description: draft.description.trim(),
      responsibleGuides: draft.responsibleGuides,
      remainingSeconds: 0,
      startsAt: draft.startsAt ?? '',
      endsAt: draft.endsAt ?? '',
      active: draft.active,
    };
    const next = draft.id
      ? items.map((item) => (item.id === draft.id ? saved : item))
      : [...items, saved];
    writeLocal(next);
    return saved;
  }

  const db = getSupabase();
  if (draft.id) {
    const { data, error } = await db
      .from(TABLE)
      .update(toPayload(draft))
      .eq('id', draft.id)
      .select('id, etiqueta, titulo, descripcion, responsables, desde, hasta, activo, orden')
      .single();
    if (error) throw new Error(error.message);
    return fromRow(data as RptechAnuncioRow);
  }

  const { data, error } = await db
    .from(TABLE)
    .insert(toPayload(draft))
    .select('id, etiqueta, titulo, descripcion, responsables, desde, hasta, activo, orden')
    .single();
  if (error) throw new Error(error.message);
  return fromRow(data as RptechAnuncioRow);
}

/** Elimina un anuncio por id en `simon_anuncios`. */
export async function deleteAnnouncement(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocal(readLocal().filter((item) => item.id !== id));
    return;
  }

  const { error } = await getSupabase().from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Suscripción Realtime a cambios en `simon_anuncios`. */
export function subscribeAnnouncements(onChange: () => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const db = getSupabase();
  const channel = db
    .channel('simon-anuncios-rt')
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, () => {
      onChange();
    })
    .subscribe();

  return () => {
    void db.removeChannel(channel);
  };
}
