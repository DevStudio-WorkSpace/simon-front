import type { AnnouncementData } from '../../domain/models';
import { getSupabase } from './client';

const TABLE = 'announcements';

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
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select('*')
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as AnnouncementRow[]).map(toModel);
}

export async function saveAnnouncement(draft: AnnouncementDraft): Promise<void> {
  const { error } = await getSupabase().from(TABLE).upsert(toRow(draft));
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await getSupabase().from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}
