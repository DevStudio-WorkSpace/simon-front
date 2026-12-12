'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Image as ImageIcon,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Save,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type { MonthlyGoalItem, MonthlyGoalStatus } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { mockGoal } from '../../../infrastructure/mocks/goals.mock';
import {
  computeDaysRemaining,
  computeMonthlyGoal,
  getCurrentMonthYear,
  readStoredGoal,
  resolveGoalItems,
} from '../../../lib/goalStorage';
import { SimonDatePicker } from './sprint2/SimonDatePicker';
import { AdminFormModal } from './AdminFormModal';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import {
  getMonthlyGoalRemote,
  saveMonthlyGoalRemote,
} from '../../../infrastructure/supabase/rptechScreenApi';

interface GoalEditorProps {
  onNotify: (message: string) => void;
}

const GOAL_STATUS_OPTIONS: Array<{
  value: MonthlyGoalStatus;
  label: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: 'iniciado',
    label: 'Iniciado',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: PlayCircle,
  },
  {
    value: 'en_progreso',
    label: 'En progreso',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: TrendingUp,
  },
  {
    value: 'finalizado',
    label: 'Finalizado',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  {
    value: 'pausado',
    label: 'Pausado',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: PauseCircle,
  },
  {
    value: 'cancelado',
    label: 'Cancelado',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
];

function getStatusMeta(status: MonthlyGoalStatus) {
  return GOAL_STATUS_OPTIONS.find((opt) => opt.value === status) ?? GOAL_STATUS_OPTIONS[0];
}

export function GoalEditor({ onNotify }: GoalEditorProps) {
  const storeGoal = useScreenPlayerStore((state) => state.data?.goal);
  const updateGoal = useScreenPlayerStore((state) => state.updateGoal);

  const currentPeriod = useMemo(() => getCurrentMonthYear(), []);
  const currentPeriodLabel = `${currentPeriod.monthName.charAt(0).toUpperCase()}${currentPeriod.monthName.slice(1)} ${currentPeriod.year}`;

  const [items, setItems] = useState<MonthlyGoalItem[]>(() =>
    resolveGoalItems(readStoredGoal() ?? storeGoal ?? mockGoal),
  );
  const [draft, setDraft] = useState<MonthlyGoalItem | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    getMonthlyGoalRemote()
      .then((remote) => {
        if (!cancelled && remote) {
          setItems(resolveGoalItems(remote));
          updateGoal(remote);
        }
      })
      .catch(() => {
        // Mantiene estado local si la lectura remota falla.
      });
    return () => {
      cancelled = true;
    };
  }, [updateGoal]);

  const commitItems = (nextItems: MonthlyGoalItem[], notice: string) => {
    setItems(nextItems);
    const primary = nextItems.find((item) => item.visible) ?? nextItems[0];
    const nextGoal = computeMonthlyGoal(
      primary?.progressPercentage ?? 0,
      currentPeriod.monthName,
      nextItems,
      currentPeriod.year,
    );
    updateGoal(nextGoal);
    if (isSupabaseConfigured) {
      const monthNumber = new Date().getMonth() + 1;
      saveMonthlyGoalRemote(
        currentPeriod.year,
        monthNumber,
        nextGoal.progressPercentage,
      ).catch((err: unknown) => {
        console.error('No se pudo guardar la meta del mes en RP-TECH', err);
      });
    }
    onNotify(notice);
  };

  const startNew = () => {
    setError(null);
    setDraft({
      id: `goal-${Date.now()}`,
      title: '',
      progressPercentage: 0,
      status: 'iniciado',
      visible: true,
      imageDataUrl: null,
      deadlineDate: currentPeriod.lastDayISO,
    });
  };

  const handleImageFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten archivos de imagen (PNG, JPG, WEBP, etc.).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => (prev ? { ...prev, imageDataUrl: reader.result as string } : prev));
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const cleanTitle = draft.title.trim();
    if (!cleanTitle) {
      setError('El título de la meta es obligatorio.');
      return;
    }
    const cleanItem: MonthlyGoalItem = {
      ...draft,
      title: cleanTitle,
      progressPercentage: Math.max(0, Math.min(100, Math.round(draft.progressPercentage || 0))),
      deadlineDate: draft.deadlineDate || currentPeriod.lastDayISO,
    };
    const exists = items.some((item) => item.id === cleanItem.id);
    const nextItems = exists
      ? items.map((item) => (item.id === cleanItem.id ? cleanItem : item))
      : [cleanItem, ...items];
    commitItems(
      nextItems,
      exists ? `Meta actualizada: ${cleanItem.title}` : `Meta agregada: ${cleanItem.title}`,
    );
    setDraft(null);
    setError(null);
  };

  const handleToggleVisible = (id: string) => {
    const nextItems = items.map((item) =>
      item.id === id ? { ...item, visible: !item.visible } : item,
    );
    commitItems(nextItems, 'Visibilidad de metas actualizada en la TV');
  };

  const handleStatusQuickChange = (id: string, status: MonthlyGoalStatus) => {
    const nextItems = items.map((item) => (item.id === id ? { ...item, status } : item));
    commitItems(nextItems, `Estado cambiado a ${getStatusMeta(status).label}`);
  };

  const handleDelete = (item: MonthlyGoalItem) => {
    if (!window.confirm(`¿Eliminar la meta "${item.title}"? No se puede deshacer.`)) return;
    const nextItems = items.filter((entry) => entry.id !== item.id);
    if (draft?.id === item.id) setDraft(null);
    commitItems(nextItems, `Meta eliminada: ${item.title}`);
  };

  const visibleCount = items.filter((item) => item.visible).length;

  return (
    <div className="space-y-4">
      {/* Top KPI strip with current month/year & days remaining */}
      <div className="py-1 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <Target className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Meta del mes</span>
          </h2>
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#E6007E]/30 bg-[#E6007E]/5 px-3 py-1 text-xs font-bold text-slate-900">
            <Calendar className="h-3.5 w-3.5 text-[#E6007E]" />
            <span>{currentPeriodLabel}</span>
            <span className="text-slate-300">·</span>
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            <span>
              {currentPeriod.daysRemaining === 1
                ? '1 día restante'
                : `${currentPeriod.daysRemaining} días restantes`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-slate-200/80">
          <div className="sm:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
              <Target className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Total de metas
              </span>
              <p className="text-base sm:text-lg font-semibold font-mono text-slate-900 leading-tight">
                {items.length}
              </p>
              <span className="text-xs text-slate-500 block">
                Registradas en {currentPeriodLabel}
              </span>
            </div>
          </div>

          <div className="sm:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-emerald-600">
              <Eye className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Visibles en TV
              </span>
              <p className="text-base sm:text-lg font-semibold font-mono text-emerald-700 leading-tight">
                {visibleCount}
              </p>
              <span className="text-xs text-slate-500 block">Seleccionadas para mostrar</span>
            </div>
          </div>

          <div className="sm:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-amber-600">
              <Clock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Cierre del mes
              </span>
              <p className="text-base sm:text-lg font-semibold font-mono text-slate-900 leading-tight">
                {currentPeriod.daysRemaining} días
              </p>
              <span className="text-xs text-slate-500 block">Hasta {currentPeriod.lastDayISO}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Metas de {currentPeriodLabel}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Creá, editá o seleccioná qué metas mostrar en la pantalla principal. Podés adjuntar
              una imagen opcional en cada meta.
            </p>
          </div>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva meta</span>
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {/* Create / Edit Modal */}
        <AdminFormModal
          open={Boolean(draft)}
          maxWidthClass="max-w-3xl"
          onClose={() => {
            setDraft(null);
            setError(null);
          }}
        >
          {draft && (
            <form onSubmit={handleSaveDraft} className="bg-white">
              {/* Form Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-[#E6007E]/[0.07] via-fuchsia-50/40 to-white px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#E6007E] text-white shadow-sm">
                    <Target className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {items.some((i) => i.id === draft.id)
                        ? 'Editar meta del mes'
                        : 'Crear nueva meta'}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500">
                      Periodo actual: {currentPeriodLabel} ·{' '}
                      {computeDaysRemaining(draft.deadlineDate)} días restantes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setError(null);
                  }}
                  aria-label="Cerrar formulario"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form Body */}
              <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
                {/* Left Column: Title, Status, Progress */}
                <div className="space-y-4 lg:col-span-7">
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Título de la meta *
                    </span>
                    <input
                      type="text"
                      required
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      placeholder={`Ej. Meta comercial de ${currentPeriod.monthName}`}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:border-[#E6007E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Estado de la meta
                      </span>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft({ ...draft, status: e.target.value as MonthlyGoalStatus })
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-[#E6007E] focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                      >
                        {GOAL_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div>
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Mes y año actual
                      </span>
                      <div className="flex h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3 text-sm font-bold text-slate-700">
                        <Calendar className="h-4 w-4 text-[#E6007E]" />
                        <span>{currentPeriodLabel}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status quick pills with icons */}
                  <div className="flex flex-wrap gap-1.5">
                    {GOAL_STATUS_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = draft.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setDraft({ ...draft, status: opt.value })}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                            active
                              ? `${opt.badgeClass} ring-2 ring-[#E6007E]/25`
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Progress Box */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Porcentaje de avance
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={draft.progressPercentage}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setDraft({
                              ...draft,
                              progressPercentage: Number.isFinite(val)
                                ? Math.max(0, Math.min(100, val))
                                : 0,
                            });
                          }}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-center font-mono text-sm font-extrabold text-[#E6007E] focus:border-[#E6007E] focus:outline-none"
                        />
                        <span className="text-xs font-bold text-slate-500">%</span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.progressPercentage}
                      onChange={(e) =>
                        setDraft({ ...draft, progressPercentage: Number(e.target.value) })
                      }
                      className="w-full cursor-pointer accent-[#E6007E]"
                    />

                    <div className="flex flex-wrap justify-between gap-1 text-[11px] font-bold">
                      {[25, 50, 75, 100].map((mark) => (
                        <button
                          key={mark}
                          type="button"
                          onClick={() => setDraft({ ...draft, progressPercentage: mark })}
                          className={`rounded-md px-2 py-0.5 transition-colors ${
                            draft.progressPercentage >= mark
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-white text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {mark}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: SimonDatePicker + Image Dropzone */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Fecha límite
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                        <Clock className="h-3 w-3" />
                        {computeDaysRemaining(draft.deadlineDate)} días restantes
                      </span>
                    </div>
                    <SimonDatePicker
                      value={draft.deadlineDate ?? currentPeriod.lastDayISO}
                      onChange={(nextISO) => setDraft({ ...draft, deadlineDate: nextISO })}
                    />
                  </div>

                  {/* Drag & Drop Image Upload */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Imagen opcional
                    </span>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingImage(true);
                      }}
                      onDragLeave={() => setIsDraggingImage(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingImage(false);
                        handleImageFile(e.dataTransfer.files?.[0]);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex min-h-[150px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center transition-all ${
                        isDraggingImage
                          ? 'border-[#E6007E] bg-[#E6007E]/5'
                          : 'border-slate-300 bg-slate-50/50 hover:border-[#E6007E]/60 hover:bg-fuchsia-50/20'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageFile(e.target.files?.[0])}
                      />
                      {draft.imageDataUrl ? (
                        <div className="flex flex-col items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={draft.imageDataUrl}
                            alt="Vista previa de meta"
                            className="h-24 w-auto rounded-lg border border-slate-200 object-contain shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDraft({ ...draft, imageDataUrl: null });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3 w-3" /> Quitar imagen
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#E6007E] shadow-sm ring-1 ring-slate-200">
                            <Upload className="h-4 w-4" />
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            Arrastrá una imagen o hacé clic
                          </span>
                          <span className="text-[11px] text-slate-400">PNG, JPG o WEBP</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={draft.visible}
                    onChange={(e) => setDraft({ ...draft, visible: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#E6007E]"
                  />
                  <span>Mostrar esta meta en la TV</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(null);
                      setError(null);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6007E] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#C9006E] active:scale-95"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Guardar meta</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </AdminFormModal>

        {/* List of Goals */}
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No hay metas cargadas. Creá la primera con el botón &ldquo;Nueva meta&rdquo;.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const statusMeta = getStatusMeta(item.status);
              const StatusIcon = statusMeta.icon;
              const daysLeft = computeDaysRemaining(item.deadlineDate);
              const preview = computeMonthlyGoal(item.progressPercentage, currentPeriod.monthName);

              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {item.imageDataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.imageDataUrl}
                          alt={item.title}
                          className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                          <ImageIcon className="h-5 w-5" />
                        </span>
                      )}

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                              item.visible
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {item.visible ? 'En pantalla' : 'Oculta'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {statusMeta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                            <Clock className="h-3 w-3 text-amber-600" />
                            {daysLeft === 1 ? '1 día restante' : `${daysLeft} días restantes`}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 break-words">{item.title}</p>
                        <p className="text-xs text-slate-500">
                          {preview.currentMilestone} · {preview.nextMilestone}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <select
                        aria-label={`Estado de ${item.title}`}
                        value={item.status}
                        onChange={(e) =>
                          handleStatusQuickChange(item.id, e.target.value as MonthlyGoalStatus)
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
                      >
                        {GOAL_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleToggleVisible(item.id)}
                        title={item.visible ? 'Ocultar de la TV' : 'Mostrar en la TV'}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      >
                        {item.visible ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setDraft({ ...item });
                        }}
                        title="Editar meta"
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Eliminar meta"
                        className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress bar + milestones */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {preview.milestones.map((m) => (
                          <span
                            key={m.level}
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                              m.reached
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {m.reached && <Check className="h-2.5 w-2.5" />}
                            {m.label}
                          </span>
                        ))}
                      </div>
                      <span className="font-mono font-bold text-[#E6007E]">
                        {item.progressPercentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#E6007E] transition-all duration-200"
                        style={{ width: `${item.progressPercentage}%` }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
