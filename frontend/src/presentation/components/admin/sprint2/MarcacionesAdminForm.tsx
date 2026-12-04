'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Lock, Wrench } from 'lucide-react';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import { useScreenPlayerStore } from '../../../../application/store/screenPlayerStore';
import {
  addDaysISO,
  computePersonDayAttendance,
  formatTardinessMinutes,
  formatTimeInput24h,
  limaNowHHMMSS,
  limaTodayKey,
  mondayOfWeek,
} from '../../../../infrastructure/mocks/sprint2/attendanceEngine';
import { formatWeekRangeLabel } from '../../slides/PunctualityWeekSlideV2';
import { SimonDatePicker } from './SimonDatePicker';

const DAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function MarcacionesAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, setManualPunch, cycleQuickAttendanceCheck, setSinRegistroMotivo } =
    useSimonModuleStore();
  const screenTheme = useScreenPlayerStore((s) => s.theme);
  const isDark = screenTheme === 'dark';
  const todayISO = limaTodayKey();

  const [mode, setMode] = useState<'dia' | 'semana'>('dia');
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [selectedMonday, setSelectedMonday] = useState<string>(mondayOfWeek(todayISO));
  const [draftTimes, setDraftTimes] = useState<Record<string, string>>({});
  const [draftMotivos, setDraftMotivos] = useState<Record<string, string>>({});
  const [editingMotivoKey, setEditingMotivoKey] = useState<string | null>(null);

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
    if (!trimmed) {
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

  const handleNow = (personaId: string) => {
    const hhmm = limaNowHHMMSS().slice(0, 5);
    setDraftTimes((prev) => ({ ...prev, [`${personaId}|${selectedDate}`]: hhmm }));
    setManualPunch(personaId, selectedDate, hhmm);
    onNotify(`Marcación registrada a las ${hhmm}`);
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
            Check de 3 estados (1° clic: A tiempo · 2° clic: Tardanza · 3° clic: Blanco con
            Motivo) o ingresá la hora 24h y presioná Enter.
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

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                  <th className="px-2 py-2">Personal</th>
                  <th className="px-2 py-2 text-center">Check rápido</th>
                  <th className="px-2 py-2">Hora (24h · Enter)</th>
                  <th className="px-2 py-2">Origen</th>
                  <th className="px-2 py-2">Estado calculado</th>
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
                  const currentInputVal =
                    draftTimes[key] !== undefined
                      ? draftTimes[key]
                      : (manualPunch?.hora.slice(0, 5) ?? att?.hora_ingreso ?? '');

                  const storedMotivo = dataset.motivos_sin_registro?.[key] ?? '';
                  const estado = att?.estado ?? 'sin_registro';
                  const effectiveMotivo =
                    storedMotivo || (estado === 'no_aplica' ? (att?.motivo ?? '') : '');
                  const currentMotivoVal =
                    draftMotivos[key] !== undefined ? draftMotivos[key] : effectiveMotivo;

                  const isBlankOrMotivoState =
                    estado === 'sin_registro' || estado === 'pendiente' || estado === 'no_aplica';
                  const isFutureSelected = selectedDate > todayISO;

                  return (
                    <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                      <td className="px-2 py-1.5 font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{p.nombre_mostrar}</span>
                          {p.equipo_tecnico && (
                            <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </div>
                      </td>

                      {/* 3-State Check Button with crisp vector icons */}
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          disabled={isFutureSelected}
                          onClick={() => {
                            cycleQuickAttendanceCheck(p.id, selectedDate);
                            setDraftTimes((prev) => {
                              const next = { ...prev };
                              delete next[key];
                              return next;
                            });
                          }}
                          title={
                            isFutureSelected
                              ? 'Día futuro bloqueado'
                              : 'Clic 1: Verde (A tiempo) · Clic 2: Amarillo (Tardanza) · Clic 3: Blanco (Motivo)'
                          }
                          className={`inline-flex h-7 w-14 items-center justify-center rounded-md border text-xs font-black transition-all active:scale-95 ${
                            isFutureSelected
                              ? 'cursor-not-allowed border-slate-300 bg-slate-200/80 text-slate-400'
                              : estado === 'a_tiempo'
                                ? 'border-emerald-400 bg-emerald-100 text-emerald-700'
                                : estado === 'tardanza'
                                  ? 'border-amber-400 bg-amber-100 text-amber-700'
                                  : 'border-slate-300 bg-white text-slate-400 hover:border-slate-400'
                          }`}
                        >
                          {isFutureSelected ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : estado === 'a_tiempo' ? (
                            <CheckCircle2 className="h-4 w-4 stroke-[2.5] text-emerald-600" />
                          ) : estado === 'tardanza' ? (
                            <AlertTriangle className="h-4 w-4 stroke-[2.5] text-amber-600" />
                          ) : (
                            ''
                          )}
                        </button>
                      </td>

                      {/* Compact 24h HH:MM + Enter auto-format + Ahora */}
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={isFutureSelected}
                            placeholder="08:45"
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
                            className="w-[74px] rounded-md border border-slate-300 px-2 py-1 text-center font-mono text-xs font-bold text-slate-900 focus:border-[#E6007E] focus:outline-none focus:ring-2 focus:ring-[#E6007E]/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                          />
                          <button
                            type="button"
                            disabled={isFutureSelected}
                            onClick={() => handleNow(p.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Clock className="h-3 w-3" />
                            Ahora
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
                            <span className="rounded bg-red-100 px-2 py-0.5 font-bold text-red-700">
                              Falta
                            </span>
                          )}
                          {isBlankOrMotivoState &&
                            (isFutureSelected ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-200/80 px-2.5 py-1 font-bold text-slate-500">
                                <Lock className="h-3 w-3" /> Bloqueado
                              </span>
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
                                className="rounded-md bg-slate-100 px-2.5 py-1 font-bold text-slate-600 transition-colors hover:bg-slate-200"
                              >
                                {effectiveMotivo}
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
      ) : (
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
                <span className="inline-block h-3 w-3 rounded border border-slate-300 bg-white" />{' '}
                3° clic: Blanco
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Lock className="h-3 w-3" /> Día futuro bloqueado
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                  <th className="px-2 py-2 text-left">Personal</th>
                  {weekDays.map((d, i) => {
                    const isFutureDay = d > todayISO;
                    return (
                      <th
                        key={d}
                        className={`px-2 py-2 text-center ${
                          isFutureDay ? 'bg-slate-200/70 text-slate-400' : ''
                        }`}
                      >
                        <div className="inline-flex items-center gap-1">
                          <span>
                            {DAY_SHORT[i]} {d.slice(8)}
                          </span>
                          {isFutureDay && <Lock className="h-3 w-3" />}
                        </div>
                      </th>
                    );
                  })}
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
                      const isFutureDay = d > todayISO;
                      const att = computePersonDayAttendance(p, d, dataset);
                      const estado = att?.estado ?? 'sin_registro';
                      const isExempt = estado === 'no_aplica' || estado === 'falta';
                      const customMotivo = dataset.motivos_sin_registro?.[`${p.id}|${d}`]?.trim();

                      if (isFutureDay && !isExempt) {
                        return (
                          <td key={d} className="px-1.5 py-1 text-center">
                            <div
                              title="Día futuro bloqueado"
                              className="inline-flex h-8 w-full min-w-[68px] cursor-not-allowed items-center justify-center rounded-lg border border-slate-300/80 bg-slate-200/75 text-slate-400"
                            >
                              <Lock className="h-3.5 w-3.5" />
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td key={d} className="px-1.5 py-1 text-center">
                          <button
                            type="button"
                            disabled={isFutureDay}
                            onClick={() => cycleQuickAttendanceCheck(p.id, d)}
                            title={
                              isFutureDay
                                ? 'Día futuro bloqueado'
                                : 'Clic 1: Verde · Clic 2: Amarillo · Clic 3: Blanco'
                            }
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
                              'Falta'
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
      )}
    </div>
  );
}
