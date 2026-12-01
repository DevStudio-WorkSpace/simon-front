'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AnnouncementData } from '../../../domain/models';
import {
  AnnouncementDraft,
  deleteAnnouncement,
  listAnnouncements,
  saveAnnouncement,
} from '../../../infrastructure/supabase/announcementsApi';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';

interface EditorDraft {
  id?: string;
  timeTag: string;
  title: string;
  description: string;
  guidesText: string;
  active: boolean;
}

const EMPTY_DRAFT: EditorDraft = {
  timeTag: '',
  title: '',
  description: '',
  guidesText: '',
  active: true,
};

function parseGuides(text: string): string[] {
  return text
    .split(',')
    .map((guide) => guide.trim())
    .filter(Boolean);
}

interface AnnouncementsEditorProps {
  onNotify: (message: string) => void;
}

export function AnnouncementsEditor({ onNotify }: AnnouncementsEditorProps) {
  const [items, setItems] = useState<AnnouncementData[]>([]);
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listAnnouncements());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los anuncios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError('Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL / ANON_KEY).');
      return;
    }
    void reload();
  }, [reload]);

  const startEdit = (item: AnnouncementData) => {
    setDraft({
      id: item.id,
      timeTag: item.timeTag,
      title: item.title,
      description: item.description,
      guidesText: item.responsibleGuides.join(', '),
      active: item.active,
    });
  };

  const persist = async (next: EditorDraft, closeAfter: boolean) => {
    if (!next.title.trim()) {
      setError('El título es obligatorio');
      return;
    }
    setSaving(true);
    try {
      const payload: AnnouncementDraft = {
        id: next.id,
        timeTag: next.timeTag.trim(),
        title: next.title.trim(),
        description: next.description.trim(),
        responsibleGuides: parseGuides(next.guidesText),
        active: next.active,
        // Solo al crear: el anuncio nuevo va al final. Los existentes conservan su posición.
        position: next.id ? undefined : items.length + 1,
      };
      await saveAnnouncement(payload);
      onNotify('Anuncio guardado: la TV se actualiza en unos segundos');
      if (closeAfter) setDraft(null);
      await reload();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el anuncio');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: AnnouncementData) => {
    await persist(
      {
        id: item.id,
        timeTag: item.timeTag,
        title: item.title,
        description: item.description,
        guidesText: item.responsibleGuides.join(', '),
        active: !item.active,
      },
      false,
    );
  };

  const remove = async (item: AnnouncementData) => {
    if (!window.confirm(`¿Eliminar el anuncio "${item.title}"? No se puede deshacer.`)) return;
    try {
      await deleteAnnouncement(item.id);
      if (draft?.id === item.id) setDraft(null);
      onNotify('Anuncio eliminado');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el anuncio');
    }
  };

  return (
    <div className="glass-panel neumorph-shadow rounded-2xl p-6 border border-slate-200 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900">Anuncios en la TV</h2>
          <p className="text-sm text-slate-500">
            Los anuncios activos rotan en la vista de Anuncios. Los inactivos quedan guardados.
          </p>
        </div>
        <button
          onClick={() => setDraft({ ...EMPTY_DRAFT })}
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E6007E] hover:bg-[#C9006E] text-white font-bold text-sm shadow transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" /> Nuevo anuncio
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}

      {draft && (
        <form
          className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 max-w-2xl"
          onSubmit={(event) => {
            event.preventDefault();
            void persist(draft, true);
          }}
        >
          <h3 className="font-black text-slate-900">
            {draft.id ? 'Editar anuncio' : 'Nuevo anuncio'}
          </h3>
          <label className="block">
            <span className="text-xs uppercase font-bold text-slate-500">Etiqueta de horario</span>
            <input
              type="text"
              value={draft.timeTag}
              onChange={(e) => setDraft({ ...draft, timeTag: e.target.value })}
              placeholder="Hoy · 10:00"
              className="mt-1 w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase font-bold text-slate-500">Título</span>
            <input
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="mt-1 w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase font-bold text-slate-500">Descripción</span>
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="mt-1 w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase font-bold text-slate-500">
              Guías responsables (separadas por coma)
            </span>
            <input
              type="text"
              value={draft.guidesText}
              onChange={(e) => setDraft({ ...draft, guidesText: e.target.value })}
              className="mt-1 w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
            />
            Visible en la TV
          </label>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#E6007E] hover:bg-[#C9006E] disabled:opacity-60 text-white font-bold text-sm shadow"
            >
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Cargando anuncios…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">No hay anuncios. Creá el primero.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      item.active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.active ? 'En pantalla' : 'Oculto'}
                  </span>
                  {item.timeTag && (
                    <span className="text-xs font-semibold text-slate-500">{item.timeTag}</span>
                  )}
                </div>
                <p className="font-black text-slate-900 break-words">{item.title}</p>
                {item.description && (
                  <p className="text-sm text-slate-600 break-words">{item.description}</p>
                )}
                {item.responsibleGuides.length > 0 && (
                  <p className="text-xs font-semibold text-slate-500">
                    Guías: {item.responsibleGuides.join(', ')}
                  </p>
                )}
              </div>
              <div className="shrink-0 flex gap-2">
                <button
                  onClick={() => void toggleActive(item)}
                  disabled={saving}
                  title={item.active ? 'Ocultar de la TV' : 'Mostrar en la TV'}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
                >
                  {item.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => startEdit(item)}
                  title="Editar"
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => void remove(item)}
                  title="Eliminar"
                  className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
