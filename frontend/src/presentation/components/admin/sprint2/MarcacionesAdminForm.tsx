'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Check, Clock, Wrench } from 'lucide-react';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';
import {
  addDaysISO,
  computePersonDayAttendance,
  getLastCompleteWeekMonday,
  limaNowHHMMSS,
  limaTodayKey,
  mondayOfWeek,
} from '../../../../infrastructure/mocks/sprint2/attendanceEngine';
import { formatWeekRangeLabel } from '../../slides/PunctualityWeekSlideV2';

const DAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function MarcacionesAdminForm({ onNotify }: { onNotify: (msg: string) => void }) {
  const { dataset, setManualPunch, cycleQuickAttendanceCheck } = useSimonModuleStore();
  const [mode, setMode] = useState<'dia' | 'semana'>('dia');
  const [selectedDate, setSelectedDate] = useState<string>(limaTodayKey());
  const [selectedMonday, setSelectedMonday] = useState<string>(
    getLastCompleteWeekMonday(limaTodayKey()),
  );
  const [draftTimes, setDraftTimes] = useState<Record<string, string>>({});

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

  const handleSaveTime = (personaId: string, val: string) => {
    const trimmed = val.trim();
    if (!trimmed) {
      setManualPunch(personaId, selectedDate, null);
      return;
    }
    if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
      setManualPunch(personaId, selectedDate, trimmed);
      onNotify(`Marcación guardada (${trimmed})`);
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
            Usá el check de 3 estados (1° clic: ✓ Verde a tiempo · 2° clic: ▲ Amarillo tardanza · 3°
            clic: Blanco) o ingresá la hora exacta HH:MM.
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
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#E6007E]" />
              <label className="text-xs font-bold text-slate-700" htmlFor="marcaciones-fecha">
                Fecha:
              </label>
              <input
                id="marcaciones-fecha"
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setDraftTimes({});
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(limaTodayKey());
                  setDraftTimes({});
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Hoy
              </button>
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
                  <th className="px-2 py-2">Hora (HH:MM)</th>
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

                  const estado = att?.estado ?? 'sin_registro';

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

                      {/* 3-State Check Button */}
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            cycleQuickAttendanceCheck(p.id, selectedDate);
                            setDraftTimes((prev) => {
                              const next = { ...prev };
                              delete next[key];
                              return next;
                            });
                          }}
                          title="Clic 1: Verde (A tiempo) · Clic 2: Amarillo (Tardanza) · Clic 3: Blanco (Quitar)"
                          className={`inline-flex h-7 w-14 items-center justify-center rounded-md border text-xs font-black transition-all active:scale-95 ${
                            estado === 'a_tiempo'
                              ? 'border-emerald-400 bg-emerald-100 text-emerald-700'
                              : estado === 'tardanza'
                                ? 'border-amber-400 bg-amber-100 text-amber-800'
                                : 'border-slate-300 bg-white text-slate-400 hover:border-slate-400'
                          }`}
                        >
                          {estado === 'a_tiempo' ? (
                            <Check className="h-4 w-4 stroke-[3]" />
                          ) : estado === 'tardanza' ? (
                            '▲'
                          ) : (
                            ''
                          )}
                        </button>
                      </td>

                      {/* Compact HH:MM + Ahora */}
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="08:45"
                            maxLength={5}
                            value={currentInputVal}
                            onChange={(e) =>
                              setDraftTimes((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                            onBlur={(e) => handleSaveTime(p.id, e.target.value)}
                            className="w-[72px] rounded-md border border-slate-300 px-2 py-1 text-center font-mono text-xs font-bold text-slate-900 focus:border-[#E6007E] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleNow(p.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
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
                            <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                              ✓ A tiempo {att?.en_cliente ? '(En cliente)' : ''}
                            </span>
                          )}
                          {estado === 'tardanza' && (
                            <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                              ▲ Tardanza +{att?.minutos ?? 0} min
                            </span>
                          )}
                          {estado === 'falta' && (
                            <span className="rounded bg-red-100 px-2 py-0.5 font-bold text-red-700">
                              Falta
                            </span>
                          )}
                          {estado === 'no_aplica' && (
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-600">
                              {att?.motivo ?? 'No aplica'}
                            </span>
                          )}
                          {(estado === 'sin_registro' || estado === 'pendiente') && (
                            <span className="text-slate-400">
                              {estado === 'pendiente' ? 'Pendiente' : '— Sin registro'}
                            </span>
                          )}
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
                onClick={() => setSelectedMonday(mondayOfWeek(limaTodayKey()))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold hover:bg-slate-100"
              >
                Semana actual
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-3 w-3 rounded bg-emerald-500" /> 1° clic: A tiempo
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-3 w-3 rounded bg-amber-400" /> 2° clic: Tardanza
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-3 w-3 rounded border border-slate-300 bg-white" />{' '}
                3° clic: Blanco
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase text-slate-600">
                  <th className="px-2 py-2 text-left">Personal</th>
                  {weekDays.map((d, i) => (
                    <th key={d} className="px-2 py-2 text-center">
                      {DAY_SHORT[i]} {d.slice(8)}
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
                      const isExempt = estado === 'no_aplica' || estado === 'falta';
                      return (
                        <td key={d} className="px-1.5 py-1 text-center">
                          <button
                            type="button"
                            disabled={isExempt}
                            onClick={() => cycleQuickAttendanceCheck(p.id, d)}
                            title={
                              isExempt
                                ? `Gestionado por novedad (${att?.motivo ?? estado})`
                                : 'Clic 1: Verde · Clic 2: Amarillo · Clic 3: Blanco'
                            }
                            className={`inline-flex h-8 w-full min-w-[68px] items-center justify-center rounded-lg border text-xs font-extrabold transition-all active:scale-95 ${
                              estado === 'a_tiempo'
                                ? 'border-emerald-400 bg-emerald-100 text-emerald-700'
                                : estado === 'tardanza'
                                  ? 'border-amber-400 bg-amber-100 text-amber-900'
                                  : estado === 'falta'
                                    ? 'cursor-not-allowed border-red-200 bg-red-50 text-red-700'
                                    : estado === 'no_aplica'
                                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                                      : 'border-slate-300 bg-white text-slate-400 hover:border-slate-400'
                            }`}
                          >
                            {estado === 'a_tiempo'
                              ? '✓'
                              : estado === 'tardanza'
                                ? `▲ +${att?.minutos ?? 6}m`
                                : estado === 'falta'
                                  ? 'Falta'
                                  : estado === 'no_aplica'
                                    ? (att?.motivo ?? 'No aplica')
                                    : ''}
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
