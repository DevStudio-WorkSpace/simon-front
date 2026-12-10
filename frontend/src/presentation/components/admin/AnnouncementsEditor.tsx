'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { AnnouncementData } from '../../../domain/models';
import {
  AnnouncementDraft,
  deleteAnnouncement,
  listAnnouncements,
  saveAnnouncement,
} from '../../../infrastructure/supabase/announcementsApi';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import {
  limaNowHHMMSS,
  limaTodayKey,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { AdminFormModal } from './AdminFormModal';

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function formatTodayLabel(): string {
  const [y, m, d] = limaTodayKey().split('-');
  const mon = MONTHS_SHORT[Math.max(0, Math.min(11, Number(m) - 1))];
  return `${d} ${mon} ${y}`;
}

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
  const todayLabel = formatTodayLabel();

  return (
    <div className="space-y-4">
      {/* Franja superior KPIs (sin borde) */}
      <div className="py-1 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <Megaphone className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Anuncio de hoy</span>
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6007E]/30 bg-[#E6007E]/5 px-3 py-1 text-xs font-bold text-slate-900">
            <Calendar className="h-3.5 w-3.5 text-[#E6007E]" />
            <span>Hoy · {todayLabel}</span>
          </span>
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
            onClick={() =>
              setDraft({
                ...EMPTY_DRAFT,
                timeTag: `Hoy · ${limaNowHHMMSS().slice(0, 5)}`,
              })
            }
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

        <AdminFormModal
          open={Boolean(draft)}
          maxWidthClass="max-w-2xl"
          onClose={() => {
            setDraft(null);
            setError(null);
          }}
        >
          {draft && (
            <form
              className="bg-white"
              onSubmit={(event) => {
                event.preventDefault();
                void persist(draft, true);
              }}
            >
              {/* Form Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-[#E6007E]/[0.07] via-fuchsia-50/40 to-white px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#E6007E] text-white shadow-sm">
                    <Megaphone className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {draft.id ? 'Editar anuncio' : 'Crear nuevo anuncio'}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500">
                      Hoy · {todayLabel} · Se mostrará en la pantalla de Anuncio de hoy
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  aria-label="Cerrar formulario"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form Body */}
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <label className="block md:col-span-8">
                    <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Título del anuncio *
                    </span>
                    <input
                      type="text"
                      required
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      placeholder="Ej. Evaluación práctica de técnicos nuevos"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                    />
                  </label>

                  <label className="block md:col-span-4">
                    <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <Clock className="h-3 w-3 text-[#E6007E]" />
                      <span>Etiqueta de horario</span>
                    </span>
                    <input
                      type="text"
                      value={draft.timeTag}
                      onChange={(e) => setDraft({ ...draft, timeTag: e.target.value })}
                      placeholder="Hoy · 10:00"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Descripción
                  </span>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Detalle breve y claro para el equipo..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <Users className="h-3 w-3 text-[#E6007E]" />
                    <span>Guías responsables (separados por coma)</span>
                  </span>
                  <input
                    type="text"
                    value={draft.guidesText}
                    onChange={(e) => setDraft({ ...draft, guidesText: e.target.value })}
                    placeholder="Ej. Billy, Christian, Darwin"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                  />
                </label>
              </div>

              {/* Form Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#E6007E]"
                  />
                  <span>Mostrar este anuncio en la TV</span>
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6007E] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#C9006E] active:scale-95 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? 'Guardando…' : 'Guardar anuncio'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </AdminFormModal>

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
