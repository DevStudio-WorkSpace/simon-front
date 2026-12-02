'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import type {
  PunctualityData,
  PunctualityPeriodData,
  PunctualityPersonPeriodStat,
  PunctualityTrendPoint,
} from '../../../domain/models';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import {
  getPunctualityPayload,
  savePunctualityPayload,
} from '../../../infrastructure/supabase/punctualityApi';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';

interface PunctualityEditorProps {
  onNotify: (message: string) => void;
}

type Tab = 'hoy' | 'semana' | 'mes';

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function calcAttendanceRate(onTime: number, tardy: number, absent: number, scheduled: number) {
  const base = scheduled > 0 ? scheduled : onTime + tardy + absent;
  if (base <= 0) return 0;
  return clampPct(((onTime + tardy) / base) * 100);
}

function calcPunctualityRate(onTime: number, tardy: number) {
  const attended = onTime + tardy;
  if (attended <= 0) return 0;
  return clampPct((onTime / attended) * 100);
}

function recalcPerson(person: PunctualityPersonPeriodStat): PunctualityPersonPeriodStat {
  const onTimeDays = Math.max(0, Math.round(person.onTimeDays || 0));
  const tardyDays = Math.max(0, Math.round(person.tardyDays || 0));
  const absentDays = Math.max(0, Math.round(person.absentDays || 0));
  const scheduledDays = Math.max(0, Math.round(person.scheduledDays || 0));
  return {
    ...person,
    onTimeDays,
    tardyDays,
    absentDays,
    scheduledDays,
    attendanceRate: calcAttendanceRate(onTimeDays, tardyDays, absentDays, scheduledDays),
    punctualityRate: calcPunctualityRate(onTimeDays, tardyDays),
  };
}

function recalcPeriod(data: PunctualityPeriodData): PunctualityPeriodData {
  const people = data.people.map(recalcPerson);
  const onTimeCount = people.reduce((acc, p) => acc + p.onTimeDays, 0);
  const tardinessCount = people.reduce((acc, p) => acc + p.tardyDays, 0);
  const absenceCount = people.reduce((acc, p) => acc + p.absentDays, 0);
  const totalScheduled = people.reduce(
    (acc, p) => acc + (p.scheduledDays || p.onTimeDays + p.tardyDays + p.absentDays),
    0,
  );
  return {
    ...data,
    people,
    summary: {
      ...data.summary,
      periodLabel: data.summary.periodLabel || data.periodLabel,
      onTimeCount,
      tardinessCount,
      absenceCount,
      totalScheduled,
      attendanceRate: calcAttendanceRate(onTimeCount, tardinessCount, absenceCount, totalScheduled),
      punctualityRate: calcPunctualityRate(onTimeCount, tardinessCount),
    },
  };
}

function emptyPerson(): PunctualityPersonPeriodStat {
  return {
    technicianName: '',
    onTimeDays: 0,
    tardyDays: 0,
    absentDays: 0,
    scheduledDays: 0,
    attendanceRate: 0,
    punctualityRate: 0,
  };
}

function emptyTrend(): PunctualityTrendPoint {
  return { label: '', onTime: 0, tardy: 0, absent: 0 };
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#E6007E] focus:ring-2 focus:ring-[#E6007E]/20';
const labelClass = 'block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1';

export function PunctualityEditor({ onNotify }: PunctualityEditorProps) {
  const storeData = useScreenPlayerStore((s) => s.data);
  const screenCode = useScreenPlayerStore((s) => s.screenCode);
  const refreshPunctuality = useScreenPlayerStore((s) => s.refreshPunctuality);
  const [tab, setTab] = useState<Tab>('hoy');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState<PunctualityData | null>(null);
  const [week, setWeek] = useState<PunctualityPeriodData | null>(null);
  const [month, setMonth] = useState<PunctualityPeriodData | null>(null);
  const hasLoadedRef = useRef(false);

  const load = useCallback(
    async (force = false) => {
      if (hasLoadedRef.current && !force) return;
      setLoading(true);
      try {
        const payload = isSupabaseConfigured ? await getPunctualityPayload(screenCode) : null;
        const source = payload ?? storeData;
        if (source) {
          setToday(structuredClone(source.punctuality));
          setWeek(recalcPeriod(structuredClone(source.punctualityWeek)));
          setMonth(recalcPeriod(structuredClone(source.punctualityMonth)));
          setError(null);
          hasLoadedRef.current = true;
        } else if (force) {
          setError('No se pudieron cargar los datos de puntualidad.');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar la puntualidad');
      } finally {
        setLoading(false);
      }
    },
    [screenCode, storeData],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!today || !week || !month) return;
    setSaving(true);
    try {
      const cleanPeriod = (period: PunctualityPeriodData): PunctualityPeriodData =>
        recalcPeriod({
          ...period,
          people: period.people.filter(
            (p) =>
              p.technicianName.trim() ||
              p.onTimeDays ||
              p.tardyDays ||
              p.absentDays ||
              p.scheduledDays,
          ),
          trend: period.trend.filter((t) => t.label.trim() || t.onTime || t.tardy || t.absent),
        });
      const payload = {
        punctuality: {
          ...today,
          onTimeList: today.onTimeList.filter(
            (r) => r.technicianName.trim() || r.arrivalTime.trim(),
          ),
          weeklyTardinessHistory: today.weeklyTardinessHistory.filter(
            (w) => w.weekLabel.trim() || w.count > 0,
          ),
        },
        punctualityWeek: cleanPeriod(week),
        punctualityMonth: cleanPeriod(month),
      };
      if (isSupabaseConfigured) {
        await savePunctualityPayload(screenCode, payload);
      }
      useScreenPlayerStore.setState((state) =>
        state.data
          ? {
              data: {
                ...state.data,
                punctuality: payload.punctuality,
                punctualityWeek: payload.punctualityWeek,
                punctualityMonth: payload.punctualityMonth,
              },
            }
          : state,
      );
      setWeek(payload.punctualityWeek);
      setMonth(payload.punctualityMonth);
      await refreshPunctuality();
      onNotify('Puntualidad guardada: la TV se actualiza en unos segundos');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la puntualidad');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !today || !week || !month) {
    return (
      <div className="glass-panel neumorph-shadow rounded-2xl p-6 border border-slate-200">
        <p className="text-sm text-slate-500">Cargando puntualidad...</p>
      </div>
    );
  }

  return (
    <div className="glass-panel neumorph-shadow rounded-2xl p-6 border border-slate-200 space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900">Puntualidad</h2>
          <p className="text-sm text-slate-500">
            Edita la información de puntualidad de hoy, semana y mes. Los cambios se guardan en
            Supabase y la TV los muestra en unos segundos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#E6007E] px-4 py-2.5 text-sm font-bold text-white shadow transition-all hover:bg-[#C9006E] active:scale-95 disabled:opacity-60"
        >
          <Save className="w-4 h-4" /> {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['hoy', 'Puntualidad de hoy'],
            ['semana', 'Puntualidad de la semana'],
            ['mes', 'Puntualidad del mes'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              tab === id
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'hoy' && <TodayEditor data={today} onChange={setToday} />}
      {tab === 'semana' && (
        <PeriodEditor data={week} onChange={(next) => setWeek(recalcPeriod(next))} />
      )}
      {tab === 'mes' && (
        <PeriodEditor data={month} onChange={(next) => setMonth(recalcPeriod(next))} />
      )}
    </div>
  );
}

function TodayEditor({
  data,
  onChange,
}: {
  data: PunctualityData;
  onChange: (next: PunctualityData) => void;
}) {
  const update = (patch: Partial<PunctualityData>) => onChange({ ...data, ...patch });
  const updateOnTime = (index: number, patch: Partial<PunctualityData['onTimeList'][number]>) => {
    const onTimeList = data.onTimeList.map((item, i) =>
      i === index ? { ...item, ...patch } : item,
    );
    update({ onTimeList });
  };
  const updateWeek = (
    index: number,
    patch: Partial<PunctualityData['weeklyTardinessHistory'][number]>,
  ) => {
    const weeklyTardinessHistory = data.weeklyTardinessHistory.map((item, i) =>
      i === index ? { ...item, ...patch } : item,
    );
    update({ weeklyTardinessHistory });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
        <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
          Resumen de hoy
        </h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Field label="A tiempo">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={data.onTimeCount}
              onChange={(e) => update({ onTimeCount: Number(e.target.value) })}
            />
          </Field>
          <Field label="Total equipo">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={data.totalTeamCount}
              onChange={(e) => update({ totalTeamCount: Number(e.target.value) })}
            />
          </Field>
          <Field label="Tardanzas hoy">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={data.tardinessCountToday}
              onChange={(e) => update({ tardinessCountToday: Number(e.target.value) })}
            />
          </Field>
          <Field label="Min. tardanza">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={data.totalTardinessMinutes}
              onChange={(e) => update({ totalTardinessMinutes: Number(e.target.value) })}
            />
          </Field>
          <Field label="Badge anónimo">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={data.anonymousTardinessBadge}
              onChange={(e) => update({ anonymousTardinessBadge: Number(e.target.value) })}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
            Llegaron a tiempo
          </h3>
          <button
            type="button"
            onClick={() =>
              update({
                onTimeList: [
                  ...data.onTimeList,
                  {
                    position: data.onTimeList.length + 1,
                    technicianName: '',
                    arrivalTime: '09:00',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-300"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar
          </button>
        </div>
        <div className="space-y-2">
          {data.onTimeList.map((item, index) => (
            <div key={index} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-2 md:col-span-1">
                <Field label="N°">
                  <input
                    className={inputClass}
                    type="number"
                    min={1}
                    value={item.position}
                    onChange={(e) => updateOnTime(index, { position: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-4 md:col-span-4">
                <Field label="Técnico">
                  <input
                    className={inputClass}
                    value={item.technicianName}
                    onChange={(e) => updateOnTime(index, { technicianName: e.target.value })}
                  />
                </Field>
              </div>
              <div className="col-span-3 md:col-span-3">
                <Field label="Hora">
                  <input
                    className={inputClass}
                    value={item.arrivalTime}
                    onChange={(e) => updateOnTime(index, { arrivalTime: e.target.value })}
                    placeholder="08:45"
                  />
                </Field>
              </div>
              <div className="col-span-2 md:col-span-3">
                <Field label="Fecha">
                  <input
                    className={inputClass}
                    value={item.arrivalDate ?? ''}
                    onChange={(e) =>
                      updateOnTime(index, { arrivalDate: e.target.value || undefined })
                    }
                    placeholder="YYYY-MM-DD"
                  />
                </Field>
              </div>
              <div className="col-span-1 md:col-span-1">
                <button
                  type="button"
                  onClick={() =>
                    update({ onTimeList: data.onTimeList.filter((_, i) => i !== index) })
                  }
                  className="mb-0.5 rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label="Eliminar registro"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {data.onTimeList.length === 0 && (
            <p className="text-sm text-slate-500">
              Sin registros. Agrega técnicos que llegaron a tiempo.
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
              Historial semanal
            </h3>
            <button
              type="button"
              onClick={() =>
                update({
                  weeklyTardinessHistory: [
                    ...data.weeklyTardinessHistory,
                    { weekLabel: '', count: 0, isCurrentWeek: false },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-300"
            >
              <Plus className="w-3.5 h-3.5" /> Agregar
            </button>
          </div>
          {data.weeklyTardinessHistory.map((item, index) => (
            <div key={index} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-5">
                <Field label="Semana">
                  <input
                    className={inputClass}
                    value={item.weekLabel}
                    onChange={(e) => updateWeek(index, { weekLabel: e.target.value })}
                  />
                </Field>
              </div>
              <div className="col-span-3">
                <Field label="Tardanzas">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={item.count}
                    onChange={(e) => updateWeek(index, { count: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-3 flex items-center gap-2 pb-2">
                <input
                  id={`current-week-${index}`}
                  type="checkbox"
                  checked={Boolean(item.isCurrentWeek)}
                  onChange={(e) => updateWeek(index, { isCurrentWeek: e.target.checked })}
                />
                <label
                  htmlFor={`current-week-${index}`}
                  className="text-xs font-semibold text-slate-600"
                >
                  Actual
                </label>
              </div>
              <div className="col-span-1">
                <button
                  type="button"
                  onClick={() =>
                    update({
                      weeklyTardinessHistory: data.weeklyTardinessHistory.filter(
                        (_, i) => i !== index,
                      ),
                    })
                  }
                  className="mb-0.5 rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label="Eliminar semana"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
            Racha y meta
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Técnico racha">
              <input
                className={inputClass}
                value={data.longestStreak.technicianName}
                onChange={(e) =>
                  update({
                    longestStreak: { ...data.longestStreak, technicianName: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Días consecutivos">
              <input
                className={inputClass}
                type="number"
                min={0}
                value={data.longestStreak.consecutiveDays}
                onChange={(e) =>
                  update({
                    longestStreak: {
                      ...data.longestStreak,
                      consecutiveDays: Number(e.target.value),
                    },
                  })
                }
              />
            </Field>
            <Field label="Meta tardanzas">
              <input
                className={inputClass}
                type="number"
                min={0}
                value={data.improvementNotice.targetTardiness}
                onChange={(e) =>
                  update({
                    improvementNotice: {
                      ...data.improvementNotice,
                      targetTardiness: Number(e.target.value),
                    },
                  })
                }
              />
            </Field>
            <Field label="Hora entrada">
              <input
                className={inputClass}
                value={data.improvementNotice.entryTime}
                onChange={(e) =>
                  update({
                    improvementNotice: { ...data.improvementNotice, entryTime: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Tolerancia">
              <input
                className={inputClass}
                value={data.improvementNotice.toleranceTime}
                onChange={(e) =>
                  update({
                    improvementNotice: { ...data.improvementNotice, toleranceTime: e.target.value },
                  })
                }
              />
            </Field>
          </div>
        </section>
      </div>
    </div>
  );
}

function PeriodEditor({
  data,
  onChange,
}: {
  data: PunctualityPeriodData;
  onChange: (next: PunctualityPeriodData) => void;
}) {
  const updatePerson = (index: number, patch: Partial<PunctualityPersonPeriodStat>) => {
    const people = data.people.map((person, i) =>
      i === index ? recalcPerson({ ...person, ...patch }) : person,
    );
    onChange({ ...data, people });
  };
  const updateTrend = (index: number, patch: Partial<PunctualityTrendPoint>) => {
    const trend = data.trend.map((point, i) => (i === index ? { ...point, ...patch } : point));
    onChange({ ...data, trend });
  };
  const summary = recalcPeriod(data).summary;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
        <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">Periodo</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Etiqueta del periodo">
            <input
              className={inputClass}
              value={data.periodLabel}
              onChange={(e) =>
                onChange({
                  ...data,
                  periodLabel: e.target.value,
                  summary: { ...data.summary, periodLabel: e.target.value },
                })
              }
              placeholder="Ej. Semana del 9 al 14 de nov"
            />
          </Field>
          <div className="rounded-lg bg-white border border-slate-200 p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Asistencia
            </div>
            <div className="text-2xl font-black text-slate-900">{summary.attendanceRate}%</div>
          </div>
          <div className="rounded-lg bg-white border border-slate-200 p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Puntualidad
            </div>
            <div className="text-2xl font-black text-slate-900">{summary.punctualityRate}%</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="A tiempo" value={summary.onTimeCount} />
          <StatCard label="Tardanzas" value={summary.tardinessCount} />
          <StatCard label="Ausencias" value={summary.absenceCount} />
          <StatCard label="Programado" value={summary.totalScheduled} />
        </div>
        <p className="text-xs text-slate-500">
          Los porcentajes y totales se calculan automáticamente a partir del detalle por técnico.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">
            Detalle por técnico
          </h3>
          <button
            type="button"
            onClick={() => onChange({ ...data, people: [...data.people, emptyPerson()] })}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-300"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar técnico
          </button>
        </div>
        <div className="space-y-2">
          {data.people.map((person, index) => (
            <div
              key={index}
              className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-white p-3"
            >
              <div className="col-span-12 md:col-span-3">
                <Field label="Técnico">
                  <input
                    className={inputClass}
                    value={person.technicianName}
                    onChange={(e) => updatePerson(index, { technicianName: e.target.value })}
                  />
                </Field>
              </div>
              <div className="col-span-3 md:col-span-1">
                <Field label="A tiempo">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={person.onTimeDays}
                    onChange={(e) => updatePerson(index, { onTimeDays: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-3 md:col-span-1">
                <Field label="Tarde">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={person.tardyDays}
                    onChange={(e) => updatePerson(index, { tardyDays: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-3 md:col-span-1">
                <Field label="Ausente">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={person.absentDays}
                    onChange={(e) => updatePerson(index, { absentDays: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-3 md:col-span-2">
                <Field label="Programado">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={person.scheduledDays}
                    onChange={(e) => updatePerson(index, { scheduledDays: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-6 md:col-span-2">
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
                  <div>
                    <span className="font-bold text-slate-800">{person.attendanceRate}%</span>{' '}
                    asistencia
                  </div>
                  <div>
                    <span className="font-bold text-slate-800">{person.punctualityRate}%</span>{' '}
                    puntualidad
                  </div>
                </div>
              </div>
              <div className="col-span-6 md:col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...data, people: data.people.filter((_, i) => i !== index) })
                  }
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label="Eliminar técnico"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {data.people.length === 0 && (
            <p className="text-sm text-slate-500">
              Sin técnicos. Agrega registros para este periodo.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-slate-700">Tendencia</h3>
          <button
            type="button"
            onClick={() => onChange({ ...data, trend: [...data.trend, emptyTrend()] })}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-300"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar punto
          </button>
        </div>
        <div className="space-y-2">
          {data.trend.map((point, index) => (
            <div key={index} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-4 md:col-span-3">
                <Field label="Etiqueta">
                  <input
                    className={inputClass}
                    value={point.label}
                    onChange={(e) => updateTrend(index, { label: e.target.value })}
                    placeholder="Lun / Sem 1"
                  />
                </Field>
              </div>
              <div className="col-span-2 md:col-span-2">
                <Field label="A tiempo">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={point.onTime}
                    onChange={(e) => updateTrend(index, { onTime: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-2 md:col-span-2">
                <Field label="Tarde">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={point.tardy}
                    onChange={(e) => updateTrend(index, { tardy: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-2 md:col-span-2">
                <Field label="Ausente">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    value={point.absent}
                    onChange={(e) => updateTrend(index, { absent: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="col-span-2 md:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...data, trend: data.trend.filter((_, i) => i !== index) })
                  }
                  className="mb-0.5 rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label="Eliminar punto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {data.trend.length === 0 && (
            <p className="text-sm text-slate-500">Sin puntos de tendencia.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-white border border-slate-200 p-3">
      <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-xl font-black text-slate-900">{value}</div>
    </div>
  );
}
