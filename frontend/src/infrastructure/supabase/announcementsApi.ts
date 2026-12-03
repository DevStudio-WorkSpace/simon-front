import type { AnnouncementData } from '../../domain/models';
import { getSupabase, isSupabaseConfigured } from './client';

const TABLE = 'announcements';
const LOCAL_ANNOUNCEMENTS_KEY = 'simon-local-announcements';

let memoryAnnouncements: AnnouncementData[] | null = null;

function readLocalAnnouncements(): AnnouncementData[] {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_ANNOUNCEMENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) return parsed as AnnouncementData[];
      }
    } catch {
      // Fallback a memoria si localStorage no está disponible.
    }
  }
  return memoryAnnouncements ?? [];
}

function writeLocalAnnouncements(items: AnnouncementData[]): void {
  memoryAnnouncements = items;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_ANNOUNCEMENTS_KEY, JSON.stringify(items));
  } catch {
    // Sin localStorage sigue funcionando en memoria.
  }
}

interface AnnouncementRow {
  id: string;
  time_tag: string;
  title: string;
  description: string;
  responsible_guides: string[] | null;
  remaining_seconds: number | null;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  position: number;
}

/** Datos que el admin envía al guardar. Sin `id` crea un registro nuevo. */
export interface AnnouncementDraft {
  id?: string;
  timeTag: string;
  title: string;
  description: string;
  responsibleGuides: string[];
  active: boolean;
  /** Solo se envía al crear; en edición se conserva la posición existente. */
  position?: number;
}

function toModel(row: AnnouncementRow): AnnouncementData {
  return {
    id: row.id,
    timeTag: row.time_tag,
    title: row.title,
    description: row.description,
    responsibleGuides: row.responsible_guides ?? [],
    remainingSeconds: row.remaining_seconds ?? undefined,
    startsAt: row.starts_at ?? '',
    endsAt: row.ends_at ?? '',
    active: row.active,
  };
}

function toRow(draft: AnnouncementDraft) {
  return {
    ...(draft.id ? { id: draft.id } : {}),
    time_tag: draft.timeTag,
    title: draft.title,
    description: draft.description,
    responsible_guides: draft.responsibleGuides,
    active: draft.active,
    ...(draft.position !== undefined ? { position: draft.position } : {}),
  };
}

/** Lista todos los anuncios (activos e inactivos), en el orden que definió el admin. */
export async function listAnnouncements(): Promise<AnnouncementData[]> {
  if (!isSupabaseConfigured) return readLocalAnnouncements();
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('*')
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as AnnouncementRow[]).map(toModel);
}

export async function saveAnnouncement(draft: AnnouncementDraft): Promise<void> {
  if (!isSupabaseConfigured) {
    const current = readLocalAnnouncements();
    const id = draft.id || `local-ann-${Date.now()}`;
    const nextItem: AnnouncementData = {
      id,
      timeTag: draft.timeTag,
      title: draft.title,
      description: draft.description,
      responsibleGuides: draft.responsibleGuides,
      startsAt: '',
      endsAt: '',
      active: draft.active,
    };
    const exists = current.some((item) => item.id === id);
    const next = exists
      ? current.map((item) => (item.id === id ? nextItem : item))
      : [...current, nextItem];
    writeLocalAnnouncements(next);
    return;
  }
  const { error } = await getSupabase().from(TABLE).upsert(toRow(draft));
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocalAnnouncements(readLocalAnnouncements().filter((item) => item.id !== id));
    return;
  }
  const { error } = await getSupabase().from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}
