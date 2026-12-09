'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  Lock,
  RotateCcw,
  Tv,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { useScreenPlayerStore } from '../../../../application/store/screenPlayerStore';
import {
  addDaysISO,
  computePersonDayAttendance,
  computeVistaPuntualidadMes,
  formatTardinessMinutes,
  formatTimeInput24h,
  limaNowHHMMSS,
  limaTodayKey,
  mondayOfWeek,
} from '../../../../infrastructure/mocks/sprint2/attendanceEngine';
import { formatWeekRangeLabel } from '../../slides/PunctualityWeekSlideV2';
import { SimonDatePicker } from './SimonDatePicker';

const DAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS_FULL = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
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

function formatWeekColShort(desde: string, hasta: string): string {
  const [, m1, d1] = desde.split('-').map(Number);
  const [, m2, d2] = hasta.split('-').map(Number);
  const mon1 = MONTHS_SHORT[(m1 || 1) - 1];
  const mon2 = MONTHS_SHORT[(m2 || 1) - 1];
  if (m1 === m2) return d1 === d2 ? `${d1} ${mon1}` : `${d1}–${d2} ${mon1}`;
  return `${d1} ${mon1}–${d2} ${mon2}`;
}

type QuickStatusValue = 'a_tiempo' | 'tardanza' | 'justificado' | 'falta';

const STATUS_OPTIONS: Array<{
  value: QuickStatusValue;
  label: string;
  triggerClass: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'a_tiempo',
    label: 'A tiempo',
    triggerClass: 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-400',
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />,
  },
  {
    value: 'tardanza',
    label: 'Tardanza',
    triggerClass: 'border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-400',
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />,
  },
  {
    value: 'justificado',
    label: 'Justificado',
    triggerClass: 'border-slate-300 bg-white text-slate-700 hover:border-slate-400',
    icon: <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />,
  },
  {
    value: 'falta',
    label: 'Falta',
    triggerClass: 'border-red-300 bg-red-50 text-red-700 hover:border-red-400',
    icon: <XCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />,
  },
];

function AttendanceStatusSelect({
  value,
  disabled,
  onChange,
}: {
  value: QuickStatusValue | '';
  disabled?: boolean;
  onChange: (next: QuickStatusValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const current = value ? (STATUS_OPTIONS.find((o) => o.value === value) ?? null) : null;

  if (disabled) {
    return (
      <div
        title="Día futuro bloqueado"
        className="inline-flex h-8 w-32 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-200/80 px-2.5 text-xs font-bold text-slate-400"
      >
        <Lock className="h-3.5 w-3.5" />
        <span>Bloqueado</span>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-8 w-32 items-center justify-between gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-[#E6007E]/25 ${
          current
            ? current.triggerClass
            : 'border-slate-300 bg-white text-slate-400 hover:border-slate-400'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={current ? current.label : 'Seleccionar estado'}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          {current ? (
            <>
              {current.icon}
              <span className="truncate">{current.label}</span>
            </>
          ) : (
            <span className="truncate">&nbsp;</span>
          )}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 top-full z-40 mt-1 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
        >
          {STATUS_OPTIONS.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                    active ? 'bg-slate-100 text-slate-950' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function MarcacionesAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const {
    dataset,
    setManualPunch,
    cycleQuickAttendanceCheck,
    setQuickAttendanceStatus,
    setSinRegistroMotivo,
    updateConfiguracion,
  } = useSimonModuleStore();
  const screenTheme = useScreenPlayerStore((s) => s.theme);
  const isDark = screenTheme === 'dark';
  const todayISO = limaTodayKey();
  const [todayYear, todayMonth] = todayISO.split('-').map(Number);

  const [mode, setMode] = useState<'dia' | 'semana' | 'mensual'>('dia');
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [selectedMonday, setSelectedMonday] = useState<string>(mondayOfWeek(todayISO));
  const [previewYear, setPreviewYear] = useState<number>(
    dataset.configuracion.mes_puntualidad_tv?.anio ?? todayYear,
  );
  const [previewMonth, setPreviewMonth] = useState<number>(
    dataset.configuracion.mes_puntualidad_tv?.mes ?? todayMonth,
  );
  const [draftTimes, setDraftTimes] = useState<Record<string, string>>({});
  const [draftMotivos, setDraftMotivos] = useState<Record<string, string>>({});
  const [editingMotivoKey, setEditingMotivoKey] = useState<string | null>(null);

  const monthlyPreview = useMemo(
    () => computeVistaPuntualidadMes(dataset, previewYear, previewMonth, todayISO),
    [dataset, previewYear, previewMonth, todayISO],
  );

  const pinnedTvMonth = dataset.configuracion.mes_puntualidad_tv ?? null;
  const isPreviewPinnedOnTv =
    pinnedTvMonth !== null &&
    pinnedTvMonth.anio === previewYear &&
    pinnedTvMonth.mes === previewMonth;

  const currentMondayISO = mondayOfWeek(todayISO);
  const prevMondayISO = addDaysISO(currentMondayISO, -7);
  const pinnedTvWeeks = dataset.configuracion.semanas_puntualidad_tv ?? null;
  const showPrevWeekTv = dataset.configuracion.mostrar_semana_anterior_tv !== false;
  const effectiveWeek1 = pinnedTvWeeks?.primera || currentMondayISO;
  const effectiveWeek2 = pinnedTvWeeks?.segunda || prevMondayISO;
  const isSelectedWeek1 = effectiveWeek1 === selectedMonday;
  const isSelectedWeek2 = effectiveWeek2 === selectedMonday;
  const hasPinnedWeeks = Boolean(pinnedTvWeeks?.primera || pinnedTvWeeks?.segunda);

  const shiftPreviewMonth = (delta: number) => {
    let m = previewMonth + delta;
    let y = previewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setPreviewYear(y);
    setPreviewMonth(m);
  };

  const activePeople = useMemo(
    () =>
      dataset.personas
        .filter((p) => p.estado === 'activa')
        .sort((a, b) =>
          a.equipo_tecnico !== b.equipo_tecnico
            ? a.equipo_tecnico
              ? -1
              : 1
            : a.nombre_mostrar.localeCompare(b.nombre_mostrar, 'es'),
        ),
    [dataset.personas],
  );

  const weekDays = useMemo(
    () => Array.from({ length: 6 }, (_, i) => addDaysISO(selectedMonday, i)),
    [selectedMonday],
  );

  const handleSaveTime = (personaId: string, rawVal: string) => {
    const key = `${personaId}|${selectedDate}`;
    const trimmed = rawVal.trim();
    if (!trimmed || trimmed === '--') {
      setManualPunch(personaId, selectedDate, null);
      setDraftTimes((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }

    const formatted = formatTimeInput24h(trimmed);
    if (formatted) {
      setDraftTimes((prev) => ({ ...prev, [key]: formatted }));
      setManualPunch(personaId, selectedDate, formatted);
      onNotify(`Marcación guardada (${formatted})`);
    } else {
      onNotify('Hora inválida. Usá formato 24h (ej. 09:20)');
    }
  };

  const handleSaveMotivo = (personaId: string, rawVal: string) => {
    const key = `${personaId}|${selectedDate}`;
    setSinRegistroMotivo(personaId, selectedDate, rawVal);
    setDraftMotivos((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setEditingMotivoKey(null);
    if (rawVal.trim()) {
      onNotify(`Motivo guardado: ${rawVal.trim()}`);
    }
  };

  const handleClearDay = (
    personaId: string,
    hasPunchesOrNovedad: boolean,
    hasStoredMotivo: boolean,
  ) => {
    const key = `${personaId}|${selectedDate}`;
    if (hasPunchesOrNovedad) {
      setManualPunch(personaId, selectedDate, null);
    }
    if (hasStoredMotivo) {
      setSinRegistroMotivo(personaId, selectedDate, '');
    }
    setDraftTimes((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setDraftMotivos((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setEditingMotivoKey((prev) => (prev === key ? null : prev));
    onNotify('Registro borrado');
  };

  const handleNow = (personaId: string) => {
    const hhmm = limaNowHHMMSS().slice(0, 5);
    setDraftTimes((prev) => ({ ...prev, [`${personaId}|${selectedDate}`]: hhmm }));
    setManualPunch(personaId, selectedDate, hhmm);
    onNotify(`Marcación registrada a las ${hhmm}`);
  };

  const handleSelectStatus = (personaId: string, status: QuickStatusValue) => {
    const key = `${personaId}|${selectedDate}`;
    const assignedTime = setQuickAttendanceStatus(personaId, selectedDate, status);
    setDraftTimes((prev) => {
      const next = { ...prev };
      if (assignedTime) next[key] = assignedTime;
      else delete next[key];
      return next;
    });
    if (status === 'justificado') {
      setEditingMotivoKey(key);
    } else {
      setEditingMotivoKey(null);
    }
    if (status === 'tardanza' && assignedTime) {
      onNotify(`Tardanza marcada a las ${assignedTime}`);
    } else if (status === 'falta') {
      onNotify('Falta registrada');
    } else if (status === 'a_tiempo' && assignedTime) {
      onNotify(`Marcado a tiempo (${assignedTime})`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Registro de Marcaciones y Control Semanal
          </h2>
          <p className="text-xs text-slate-500">
            Elegí el estado desde el selector (A tiempo, Tardanza con hora actual, Justificado o
            Falta) o ingresá la hora 24h y presioná Enter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode('dia')}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                mode === 'dia' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Por día (HH:MM)
            </button>
            <button
              type="button"
              onClick={() => setMode('semana')}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                mode === 'semana' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Grilla semanal (Checks)
            </button>
            <button
              type="button"
              onClick={() => setMode('mensual')}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                mode === 'mensual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Vista mensual
            </button>
          </div>
        </div>
      </div>

      {mode === 'dia' ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-slate-700">Fecha:</span>
              <SimonDatePicker
                value={selectedDate}
                isDark={isDark}
                onChange={(nextISO) => {
                  setSelectedDate(nextISO);
                  setDraftTimes({});
                  setDraftMotivos({});
                  setEditingMotivoKey(null);
                }}
              />
            </div>

            <span className="text-xs font-semibold text-slate-500">
              Entrada: {dataset.configuracion.hora_entrada} · Tolerancia hasta:{' '}
              {dataset.configuracion.tolerancia_hasta}
            </span>
          </div>

          <div className="overflow-x-visible">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                  <th className="px-2 py-2">Personal</th>
                  <th className="px-2 py-2">Check rápido</th>
                  <th className="px-2 py-2">Hora (24h · Enter)</th>
                  <th className="px-2 py-2">Origen</th>
                  <th className="px-2 py-2">Observación</th>
                </tr>
              </thead>
              <tbody>
                {activePeople.map((p) => {
                  const att = computePersonDayAttendance(p, selectedDate, dataset);
                  const key = `${p.id}|${selectedDate}`;
                  const dayPunches = dataset.marcaciones.filter(
                    (m) => m.persona_id === p.id && m.fecha === selectedDate,
                  );
                  const hasHuellero = dayPunches.some((m) => m.origen === 'huellero');
                  const manualPunch = dayPunches.find((m) => m.origen === 'manual');

                  const storedMotivo = dataset.motivos_sin_registro?.[key] ?? '';
                  const hasDayNovedad = dataset.novedades.some(
                    (n) =>
                      n.persona_id === p.id && selectedDate >= n.desde && selectedDate <= n.hasta,
                  );
                  const hasDayRecord =
                    dayPunches.length > 0 || hasDayNovedad || Boolean(storedMotivo);
                  const estado = att?.estado ?? 'sin_registro';
                  const effectiveMotivo =
                    storedMotivo || (estado === 'no_aplica' ? (att?.motivo ?? '') : '');
                  const currentMotivoVal =
                    draftMotivos[key] !== undefined ? draftMotivos[key] : effectiveMotivo;

                  const isBlankOrMotivoState =
                    estado === 'sin_registro' || estado === 'pendiente' || estado === 'no_aplica';
                  const isNoTimeState = isBlankOrMotivoState || estado === 'falta';
                  const isSystemNoAplica =
                    estado === 'no_aplica' &&
                    (att?.motivo === 'No vigente' || att?.motivo === 'Día libre');

                  const isJustificadoState =
                    (estado === 'no_aplica' && !isSystemNoAplica) ||
                    Boolean(storedMotivo) ||
                    editingMotivoKey === key;

                  const selectValue: QuickStatusValue | '' =
                    estado === 'a_tiempo'
                      ? 'a_tiempo'
                      : estado === 'tardanza'
                        ? 'tardanza'
                        : estado === 'falta'
                          ? 'falta'
                          : isJustificadoState
                            ? 'justificado'
                            : '';

                  const currentInputVal = isNoTimeState
                    ? (draftTimes[key] ?? '')
                    : draftTimes[key] !== undefined
                      ? draftTimes[key]
                      : (manualPunch?.hora.slice(0, 5) ?? att?.hora_ingreso ?? '');

                  return (
                    <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                      <td className="px-2 py-1.5 font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{p.nombre_mostrar}</span>
                          {p.equipo_tecnico && <Wrench className="h-3.5 w-3.5 text-emerald-600" />}
                        </div>
                      </td>

                      {/* Select with crisp vector icons */}
                      <td className="px-2 py-1.5">
                        <AttendanceStatusSelect
                          value={selectValue}
                          onChange={(nextStatus) => handleSelectStatus(p.id, nextStatus)}
                        />
                      </td>

                      {/* Compact 24h HH:MM (shows '--' when Justificado/Falta) + Ahora */}
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder={isNoTimeState ? '--' : '08:45'}
                            maxLength={5}
                            value={currentInputVal}
                            onChange={(e) =>
                              setDraftTimes((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveTime(p.id, e.currentTarget.value);
                              }
                            }}
                            onBlur={(e) => handleSaveTime(p.id, e.target.value)}
                            className={`w-[74px] rounded-md border px-2 py-1 text-center font-mono text-xs font-bold focus:border-[#E6007E] focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
                              isNoTimeState && !currentInputVal
                                ? 'border-slate-200 bg-slate-50 text-slate-400 placeholder:text-slate-400'
                                : 'border-slate-300 bg-white text-slate-900'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => handleNow(p.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Clock className="h-3 w-3" />
                            Ahora
                          </button>
                          <button
                            type="button"
                            disabled={!hasDayRecord}
                            onClick={() =>
                              handleClearDay(
                                p.id,
                                dayPunches.length > 0 || hasDayNovedad,
                                Boolean(storedMotivo),
                              )
                            }
                            title={
                              hasDayRecord
                                ? 'Borrar el registro de este día'
                                : 'Sin registro que borrar en este día'
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Borrar
                          </button>
                        </div>
                      </td>

                      <td className="px-2 py-1.5 text-[11px] font-semibold text-slate-500">
                        {hasHuellero ? 'Huellero (solo lectura)' : manualPunch ? 'Manual' : '—'}
                      </td>

                      <td className="px-2 py-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {estado === 'a_tiempo' && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />A tiempo{' '}
                              {att?.en_cliente ? '(En cliente)' : ''}
                            </span>
                          )}
                          {estado === 'tardanza' && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                              Tardanza +{formatTardinessMinutes(att?.minutos)}
                            </span>
                          )}
                          {estado === 'falta' && (
                            <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 font-bold text-red-700">
                              <XCircle className="h-3.5 w-3.5 text-red-600" />
                              Falta
                            </span>
                          )}
                          {isBlankOrMotivoState &&
                            (!isJustificadoState ? (
                              <span className="text-slate-400">—</span>
                            ) : editingMotivoKey === key || !effectiveMotivo ? (
                              <input
                                type="text"
                                placeholder="Motivo"
                                autoFocus={editingMotivoKey === key}
                                value={currentMotivoVal}
                                onChange={(e) =>
                                  setDraftMotivos((prev) => ({ ...prev, [key]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSaveMotivo(p.id, e.currentTarget.value);
                                  } else if (e.key === 'Escape') {
                                    setEditingMotivoKey(null);
                                  }
                                }}
                                onBlur={(e) => handleSaveMotivo(p.id, e.target.value)}
                                className="w-40 rounded-md border border-[#E6007E]/60 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-[#E6007E] focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setDraftMotivos((prev) => ({ ...prev, [key]: effectiveMotivo }));
                                  setEditingMotivoKey(key);
                                }}
                                title="Hacé clic para editar el motivo"
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-bold text-slate-600 transition-colors hover:bg-slate-200"
                              >
                                <FileCheck2 className="h-3.5 w-3.5 text-slate-500" />
                                <span>{effectiveMotivo}</span>
                              </button>
                            ))}
                          {att?.contradiccion_falta && (
                            <span className="inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-700">
                              <AlertTriangle className="h-3 w-3" /> Contradicción con falta
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : mode === 'semana' ? (
        /* Weekly 3-state check grid */
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedMonday(addDaysISO(selectedMonday, -7))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold hover:bg-slate-100"
              >
                ← Semana anterior
              </button>
              <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-900">
                {formatWeekRangeLabel(weekDays[0], weekDays[5])}
              </span>
              <button
                type="button"
                onClick={() => setSelectedMonday(addDaysISO(selectedMonday, 7))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold hover:bg-slate-100"
              >
                Semana siguiente →
              </button>
              <button
                type="button"
                onClick={() => setSelectedMonday(mondayOfWeek(todayISO))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold hover:bg-slate-100"
              >
                Semana actual
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 1° clic: A tiempo
              </span>
              <span className="inline-flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> 2° clic: Tardanza
              </span>
              <span className="inline-flex items-center gap-1">
                <FileCheck2 className="h-3.5 w-3.5 text-slate-500" /> 3° clic: Justificado
              </span>
            </div>
          </div>

          {/* TV projection controls for Página 1 and Página 2 */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-700">
              <Tv className="h-3.5 w-3.5 text-[#E6007E]" />
              <span>
                En TV · Pág. 1:{' '}
                <strong className="text-slate-950">
                  {formatWeekRangeLabel(effectiveWeek1, addDaysISO(effectiveWeek1, 5))}
                </strong>
              </span>
              {showPrevWeekTv && (
                <>
                  <span className="text-slate-300">|</span>
                  <span>
                    Pág. 2:{' '}
                    <strong className="text-slate-950">
                      {formatWeekRangeLabel(effectiveWeek2, addDaysISO(effectiveWeek2, 5))}
                    </strong>
                  </span>
                </>
              )}
              {!hasPinnedWeeks && (
                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                  Automático
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isSelectedWeek1 && Boolean(pinnedTvWeeks?.primera)}
                onClick={() => {
                  updateConfiguracion({
                    semanas_puntualidad_tv: {
                      primera: selectedMonday,
                      segunda: pinnedTvWeeks?.segunda ?? null,
                    },
                  });
                  onNotify(
                    `TV actualizada: Página 1 semanal fijada en ${formatWeekRangeLabel(selectedMonday, addDaysISO(selectedMonday, 5))}`,
                  );
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all ${
                  isSelectedWeek1 && Boolean(pinnedTvWeeks?.primera)
                    ? 'cursor-default bg-emerald-100 text-emerald-800'
                    : 'bg-[#E6007E] text-white shadow-sm hover:bg-[#C9006E] active:scale-95'
                }`}
              >
                <Tv className="h-3 w-3" />
                <span>{isSelectedWeek1 && pinnedTvWeeks?.primera ? 'En Pág. 1' : 'Fijar en Pág. 1'}</span>
              </button>

              <button
                type="button"
                disabled={isSelectedWeek2 && Boolean(pinnedTvWeeks?.segunda)}
                onClick={() => {
                  updateConfiguracion({
                    semanas_puntualidad_tv: {
                      primera: pinnedTvWeeks?.primera ?? null,
                      segunda: selectedMonday,
                    },
                  });
                  onNotify(
                    `TV actualizada: Página 2 semanal fijada en ${formatWeekRangeLabel(selectedMonday, addDaysISO(selectedMonday, 5))}`,
                  );
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all ${
                  isSelectedWeek2 && Boolean(pinnedTvWeeks?.segunda)
                    ? 'cursor-default bg-emerald-100 text-emerald-800'
                    : 'bg-slate-900 text-white shadow-sm hover:bg-slate-700 active:scale-95'
                }`}
              >
                <Tv className="h-3 w-3" />
                <span>{isSelectedWeek2 && pinnedTvWeeks?.segunda ? 'En Pág. 2' : 'Fijar en Pág. 2'}</span>
              </button>

              {hasPinnedWeeks && (
                <button
                  type="button"
                  onClick={() => {
                    updateConfiguracion({ semanas_puntualidad_tv: null });
                    setSelectedMonday(currentMondayISO);
                    onNotify('TV semanal restaurada a Automático (semana actual y pasada)');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Automático</span>
                </button>
              )}

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={showPrevWeekTv}
                  onChange={(e) => {
                    updateConfiguracion({ mostrar_semana_anterior_tv: e.target.checked });
                    onNotify(
                      e.target.checked
                        ? 'La TV muestra la semana actual y la anterior'
                        : 'La TV muestra solo una semana',
                    );
                  }}
                  className="h-3.5 w-3.5 accent-[#E6007E]"
                />
                <span>Mostrar semana anterior en la TV</span>
              </label>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                  <th className="px-2 py-2 text-left">Personal</th>
                  {weekDays.map((d, i) => (
                    <th key={d} className="px-2 py-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <span>
                          {DAY_SHORT[i]} {d.slice(8)}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activePeople.map((p) => (
                  <tr key={p.id} className="border-t border-slate-100">
                    <td className="px-2 py-1.5 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{p.nombre_mostrar}</span>
                        {p.equipo_tecnico && <Wrench className="h-3 w-3 text-emerald-600" />}
                      </div>
                    </td>
                    {weekDays.map((d) => {
                      const att = computePersonDayAttendance(p, d, dataset);
                      const estado = att?.estado ?? 'sin_registro';
                      const customMotivo = dataset.motivos_sin_registro?.[`${p.id}|${d}`]?.trim();

                      return (
                        <td key={d} className="px-1.5 py-1 text-center">
                          <button
                            type="button"
                            onClick={() => cycleQuickAttendanceCheck(p.id, d)}
                            title="Clic 1: Verde · Clic 2: Amarillo · Clic 3: Blanco"
                            className={`inline-flex h-8 w-full min-w-[68px] items-center justify-center gap-1 rounded-lg border px-1.5 text-xs font-extrabold transition-all active:scale-95 ${
                              estado === 'a_tiempo'
                                ? 'border-emerald-400 bg-emerald-100 text-emerald-700'
                                : estado === 'tardanza'
                                  ? 'border-amber-400 bg-amber-100 text-amber-900'
                                  : estado === 'falta'
                                    ? 'border-red-200 bg-red-50 text-red-700 hover:border-red-300'
                                    : estado === 'no_aplica'
                                      ? 'border-slate-200 bg-slate-100 text-slate-600 hover:border-slate-400'
                                      : customMotivo
                                        ? 'border-slate-300 bg-slate-100 text-slate-600 hover:border-slate-400'
                                        : 'border-slate-300 bg-white text-slate-400 hover:border-slate-400'
                            }`}
                          >
                            {estado === 'a_tiempo' ? (
                              <CheckCircle2 className="h-4 w-4 stroke-[2.5] text-emerald-600" />
                            ) : estado === 'tardanza' ? (
                              <>
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                <span>+{formatTardinessMinutes(att?.minutos, true)}</span>
                              </>
                            ) : estado === 'falta' ? (
                              <>
                                <XCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                                <span>Falta</span>
                              </>
                            ) : estado === 'no_aplica' ? (
                              <span className="truncate">{att?.motivo ?? 'No aplica'}</span>
                            ) : customMotivo ? (
                              <span className="truncate">{customMotivo}</span>
                            ) : (
                              ''
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* 3rd Sub-tab: Monthly View Selector & Live Preview for TV */
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          {/* Controls bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            {/* Month / Year Picker */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftPreviewMonth(-1)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                title="Mes anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <SimonDatePicker
                value={`${previewYear}-${String(previewMonth).padStart(2, '0')}-01`}
                displayMode="month"
                isDark={isDark}
                onChange={(nextISO) => {
                  const [y, m] = nextISO.split('-').map(Number);
                  if (y && m) {
                    setPreviewYear(y);
                    setPreviewMonth(m);
                  }
                }}
              />

              <button
                type="button"
                onClick={() => shiftPreviewMonth(1)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                title="Mes siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  monthlyPreview.periodo === 'cerrado'
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-fuchsia-50 text-[#E6007E]'
                }`}
              >
                {monthlyPreview.periodo === 'cerrado' ? 'Cerrado' : 'En curso'}
              </span>
            </div>

            {/* TV Projection Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
                En TV:{' '}
                <strong className="text-slate-950">
                  {pinnedTvMonth
                    ? `${MONTHS_FULL[pinnedTvMonth.mes - 1]} ${pinnedTvMonth.anio} (Fijado)`
                    : `Automático (${MONTHS_FULL[todayMonth - 1]} ${todayYear})`}
                </strong>
              </span>

              <button
                type="button"
                disabled={isPreviewPinnedOnTv}
                onClick={() => {
                  updateConfiguracion({
                    mes_puntualidad_tv: { anio: previewYear, mes: previewMonth },
                  });
                  onNotify(
                    `TV actualizada: Puntualidad mensual fijada en ${MONTHS_FULL[previewMonth - 1]} ${previewYear}`,
                  );
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                  isPreviewPinnedOnTv
                    ? 'cursor-default bg-emerald-100 text-emerald-800'
                    : 'bg-[#E6007E] text-white shadow-sm hover:bg-[#C9006E] active:scale-95'
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                <span>
                  {isPreviewPinnedOnTv ? 'Proyectándose en TV' : 'Proyectar este mes en TV'}
                </span>
              </button>

              {pinnedTvMonth && (
                <button
                  type="button"
                  onClick={() => {
                    updateConfiguracion({ mes_puntualidad_tv: null });
                    setPreviewYear(todayYear);
                    setPreviewMonth(todayMonth);
                    onNotify('TV restaurada a Automático (mes actual)');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Automático
                </button>
              )}
            </div>
          </div>

          {/* Monthly Preview Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#132245] text-[11px] font-extrabold uppercase tracking-wide text-white">
                  <th className="px-3 py-2">Personal</th>
                  {monthlyPreview.semanas.map((s) => {
                    const isFuture = s.desde > todayISO;
                    return (
                      <th
                        key={s.desde}
                        className={`px-2 py-2 text-center ${
                          isFuture ? 'bg-[#1D2F5A] text-slate-300/80' : ''
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {formatWeekColShort(s.desde, s.hasta)}
                          {isFuture && <Lock className="h-3 w-3" />}
                        </span>
                      </th>
                    );
                  })}
                  <th className="px-3 py-2">Evolución</th>
                </tr>
              </thead>
              <tbody>
                {monthlyPreview.personas.map((person) => (
                  <tr
                    key={person.persona_id}
                    className="border-t border-slate-100 even:bg-slate-50/60"
                  >
                    <td className="px-3 py-2 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{person.nombre}</span>
                        {person.equipo_tecnico && <Wrench className="h-3 w-3 text-slate-500" />}
                      </div>
                    </td>
                    {monthlyPreview.semanas.map((s, idx) => {
                      const isFuture = s.desde > todayISO;
                      const pct = person.porcentajes[idx];
                      if (isFuture) {
                        return (
                          <td
                            key={s.desde}
                            className="bg-slate-100/80 px-2 py-2 text-center text-slate-400"
                          >
                            <Lock className="mx-auto h-3 w-3" />
                          </td>
                        );
                      }
                      return (
                        <td
                          key={s.desde}
                          className="px-2 py-2 text-center font-extrabold tabular-nums text-slate-800"
                        >
                          {pct !== null && pct !== undefined ? `${pct}%` : '—'}
                        </td>
                      );
                    })}
                    <td className="whitespace-nowrap px-3 py-2 font-extrabold tabular-nums">
                      {person.evolucion.tipo === 'mejoro' ? (
                        <span className="text-emerald-700">
                          ↑ Mejoró +{person.evolucion.pp ?? 0} pp
                        </span>
                      ) : person.evolucion.tipo === 'empeoro' ? (
                        <span className="text-amber-700">
                          ↓ Empeoró {person.evolucion.pp ?? 0} pp
                        </span>
                      ) : person.evolucion.tipo === 'se_mantuvo' ? (
                        <span className="text-slate-600">→ Se mantuvo 0 pp</span>
                      ) : (
                        <span className="text-slate-400">→ Sin datos</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
