'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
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

  const activeCount = items.filter((item) => item.active).length;
  const hiddenCount = items.length - activeCount;

  return (
    <div className="space-y-4">
      {/* Franja superior KPIs (sin borde) */}
      <div className="py-1 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <Megaphone className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Resumen de anuncios</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-slate-200/80">
          <div className="sm:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
              <Megaphone className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Total guardados
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {items.length}
              </p>
              <span className="text-xs text-slate-500 block">Anuncios registrados</span>
            </div>
          </div>

          <div className="sm:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-emerald-600">
              <Eye className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                En pantalla
              </span>
              <p className="text-base sm:text-lg font-semibold text-emerald-700 leading-tight tabular-nums">
                {activeCount}
              </p>
              <span className="text-xs text-slate-500 block">Rotando en la TV</span>
            </div>
          </div>

          <div className="sm:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-slate-500">
              <EyeOff className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Ocultos
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-700 leading-tight tabular-nums">
                {hiddenCount}
              </p>
              <span className="text-xs text-slate-500 block">Guardados sin mostrar</span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Anuncios en la TV</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSupabaseConfigured
                ? 'Los anuncios activos rotan en la vista de Anuncios. Los inactivos quedan guardados.'
                : 'Modo local (sin Supabase): los cambios se guardan en este navegador y la TV los muestra en unos segundos.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDraft({ ...EMPTY_DRAFT })}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo anuncio
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {draft && (
          <form
            className="rounded-xl border border-slate-300 bg-slate-50/70 p-4 space-y-3 max-w-2xl"
            onSubmit={(event) => {
              event.preventDefault();
              void persist(draft, true);
            }}
          >
            <h3 className="text-sm font-semibold text-slate-900">
              {draft.id ? 'Editar anuncio' : 'Nuevo anuncio'}
            </h3>
            <label className="block">
              <span className="flex items-center justify-between text-[11px] uppercase font-medium text-slate-500">
                <span>Etiqueta de horario</span>
                <span className="tabular-nums text-slate-400">{draft.timeTag.length}/32</span>
              </span>
              <input
                type="text"
                maxLength={32}
                value={draft.timeTag}
                onChange={(e) => setDraft({ ...draft, timeTag: e.target.value })}
                placeholder="Hoy · 10:00"
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
              />
            </label>
            <label className="block">
              <span className="flex items-center justify-between text-[11px] uppercase font-medium text-slate-500">
                <span>Título</span>
                <span className="tabular-nums text-slate-400">{draft.title.length}/80</span>
              </span>
              <input
                type="text"
                required
                maxLength={80}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
              />
            </label>
            <label className="block">
              <span className="flex items-center justify-between text-[11px] uppercase font-medium text-slate-500">
                <span>Descripción</span>
                <span className="tabular-nums text-slate-400">{draft.description.length}/220</span>
              </span>
              <textarea
                rows={3}
                maxLength={220}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              />
            </label>
            <label className="block">
              <span className="text-[11px] uppercase font-medium text-slate-500">
                Guías responsables (separadas por coma)
              </span>
              <input
                type="text"
                value={draft.guidesText}
                onChange={(e) => setDraft({ ...draft, guidesText: e.target.value })}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
              />
              Visible en la TV
            </label>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] disabled:opacity-60 text-white font-semibold text-xs transition-all active:scale-95"
              >
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Cargando anuncios…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No hay anuncios. Creá el primero.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium border ${
                        item.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {item.active ? 'En pantalla' : 'Oculto'}
                    </span>
                    {item.timeTag && (
                      <span className="text-xs font-mono text-slate-500">{item.timeTag}</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 break-words">{item.title}</p>
                  {item.description && (
                    <p className="text-xs sm:text-sm text-slate-600 break-words">
                      {item.description}
                    </p>
                  )}
                  {item.responsibleGuides.length > 0 && (
                    <p className="text-xs text-slate-500">
                      Guías: {item.responsibleGuides.join(', ')}
                    </p>
                  )}
                </div>
                <div className="shrink-0 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleActive(item)}
                    disabled={saving}
                    title={item.active ? 'Ocultar de la TV' : 'Mostrar en la TV'}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  >
                    {item.active ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    title="Editar"
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(item)}
                    title="Eliminar"
                    className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
