'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { OnTimeRecord, PunctualityData } from '../../../domain/models';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import {
  mockPunctuality,
  mockPunctualityMonth,
  mockPunctualityWeek,
} from '../../../infrastructure/mocks/punctuality.mock';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import { savePunctualityPayload } from '../../../infrastructure/supabase/punctualityApi';
import {
  arrivalsForDate,
  computePunctuality,
  evaluateArrival,
  readStoredArrivals,
  readStoredPunctuality,
  storeArrivals,
} from '../../../lib/punctualityStorage';
import { addDays, dateParts, timeToMinutes, todayKey } from '../../../lib/serviceDays';

interface PunctualityEditorProps {
  onNotify: (message: string) => void;
}

interface ArrivalRow extends OnTimeRecord {
  rowId: string;
}

interface EditingRowState {
  rowId: string;
  technicianName: string;
  arrivalTime: string;
}

function clonePunctuality(source: PunctualityData): PunctualityData {
  return JSON.parse(JSON.stringify(source)) as PunctualityData;
}

function withRowIds(rows: OnTimeRecord[], fallbackDate: string): ArrivalRow[] {
  return rows.map((row, index) => ({
    ...row,
    arrivalDate: row.arrivalDate || fallbackDate,
    rowId: `row-${index}-${row.technicianName}-${row.arrivalTime}-${row.arrivalDate || fallbackDate}`,
  }));
}

function stripRowIds(rows: ArrivalRow[]): OnTimeRecord[] {
  return rows.map(({ rowId: _rowId, ...record }, index) => ({
    ...record,
    position: index + 1,
  }));
}

function sortRows(rows: ArrivalRow[]): ArrivalRow[] {
  return [...rows].sort(
    (a, b) =>
      timeToMinutes(a.arrivalTime) - timeToMinutes(b.arrivalTime) || a.position - b.position,
  );
}

function toTimeInputValue(time: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return time;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function fromTimeInputValue(time: string): string {
  return time.replace(/^0(\d:\d{2})$/, '$1');
}

export function PunctualityEditor({ onNotify }: PunctualityEditorProps) {
  const screenCode = useScreenPlayerStore((state) => state.screenCode);
  const storeData = useScreenPlayerStore((state) => state.data);
  const updatePunctuality = useScreenPlayerStore((state) => state.updatePunctuality);

  const today = todayKey();
  const initialBase = clonePunctuality(
    storeData?.punctuality ?? readStoredPunctuality() ?? mockPunctuality,
  );

  const [baseData, setBaseData] = useState<PunctualityData>(() => initialBase);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [entryTime, setEntryTime] = useState<string>(() => initialBase.improvementNotice.entryTime);
  const [toleranceTime, setToleranceTime] = useState<string>(
    () => initialBase.improvementNotice.toleranceTime,
  );
  const [allArrivals, setAllArrivals] = useState<ArrivalRow[]>(() =>
    withRowIds(readStoredArrivals() ?? initialBase.onTimeList, today),
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newName, setNewName] = useState('');
  const [newTime, setNewTime] = useState('08:50');
  const [editingRow, setEditingRow] = useState<EditingRowState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dayRows = useMemo(
    () => sortRows(arrivalsForDate(allArrivals, selectedDate, today) as ArrivalRow[]),
    [allArrivals, selectedDate, today],
  );

  const daySummary = useMemo(
    () =>
      computePunctuality(dayRows, {
        ...baseData,
        improvementNotice: {
          ...baseData.improvementNotice,
          entryTime,
          toleranceTime,
        },
      }),
    [dayRows, baseData, entryTime, toleranceTime],
  );

  const selectedDateParts = dateParts(selectedDate, today);
  const isViewingToday = selectedDate === today;

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    setSelectedDate(nextDate);
    setEditingRow(null);
    setConfirmDeleteId(null);
    setError(null);
  };

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Ingresá el nombre del técnico.');
      return;
    }
    if (!newTime.trim()) {
      setError('Ingresá la hora de llegada.');
      return;
    }

    const created: ArrivalRow = {
      rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      position: allArrivals.length + 1,
      technicianName: trimmed,
      arrivalDate: selectedDate,
      arrivalTime: fromTimeInputValue(newTime),
    };

    setAllArrivals((prev) => [...prev, created]);
    setHasUnsavedChanges(true);
    setNewName('');
    setError(null);
  };

  const startEditRow = (row: ArrivalRow) => {
    setConfirmDeleteId(null);
    setError(null);
    setEditingRow({
      rowId: row.rowId,
      technicianName: row.technicianName,
      arrivalTime: toTimeInputValue(row.arrivalTime),
    });
  };

  const confirmEditRow = () => {
    if (!editingRow) return;
    const trimmed = editingRow.technicianName.trim();
    if (!trimmed || !editingRow.arrivalTime.trim()) {
      setError('Completá el nombre y la hora antes de confirmar.');
      return;
    }

    setAllArrivals((prev) =>
      prev.map((row) =>
        row.rowId === editingRow.rowId
          ? {
              ...row,
              technicianName: trimmed,
              arrivalTime: fromTimeInputValue(editingRow.arrivalTime),
            }
          : row,
      ),
    );
    setEditingRow(null);
    setHasUnsavedChanges(true);
    setError(null);
  };

  const handleDeleteRow = (rowId: string) => {
    setAllArrivals((prev) => prev.filter((row) => row.rowId !== rowId));
    setConfirmDeleteId(null);
    setHasUnsavedChanges(true);
  };

  const handleSave = async () => {
    const cleanRows = allArrivals
      .map((row) => ({
        ...row,
        technicianName: row.technicianName.trim(),
        arrivalTime: fromTimeInputValue(row.arrivalTime.trim()),
        arrivalDate: row.arrivalDate || today,
      }))
      .filter((row) => row.technicianName && row.arrivalTime);

    const persistedArrivals = stripRowIds(cleanRows);
    const todayArrivals = arrivalsForDate(persistedArrivals, today, today);
    const computedForTv = computePunctuality(todayArrivals, {
      ...baseData,
      improvementNotice: {
        ...baseData.improvementNotice,
        entryTime: fromTimeInputValue(entryTime.trim()) || '9:00',
        toleranceTime: fromTimeInputValue(toleranceTime.trim()) || '9:05',
      },
    });

    setSaving(true);
    try {
      if (isSupabaseConfigured) {
        await savePunctualityPayload(screenCode, {
          punctuality: computedForTv,
          punctualityWeek: storeData?.punctualityWeek ?? mockPunctualityWeek,
          punctualityMonth: storeData?.punctualityMonth ?? mockPunctualityMonth,
        });
      }

      setAllArrivals(cleanRows);
      setBaseData(computedForTv);
      setEditingRow(null);
      setConfirmDeleteId(null);
      setHasUnsavedChanges(false);
      setError(null);

      storeArrivals(persistedArrivals);
      updatePunctuality(computedForTv);
      onNotify(
        isViewingToday
          ? 'Asistencia de hoy actualizada en la TV'
          : `Asistencia del ${selectedDateParts.day} ${selectedDateParts.month} guardada`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la asistencia');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Franja superior resumen (sin borde) */}
      <div className="py-1 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#E6007E]" />
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Resumen del día
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs font-medium text-slate-700">
              {selectedDateParts.weekday} {selectedDateParts.day} {selectedDateParts.month}
            </span>
            {isViewingToday ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-700">
                Hoy (en TV)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-200 text-slate-600">
                Histórico
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleDateChange(addDays(selectedDate, -1))}
              title="Día anterior"
              aria-label="Día anterior"
              className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-600"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <input
              type="date"
              aria-label="Seleccionar fecha"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono font-medium text-slate-800"
            />
            <button
              type="button"
              onClick={() => handleDateChange(addDays(selectedDate, 1))}
              title="Día siguiente"
              aria-label="Día siguiente"
              className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-600"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            {!isViewingToday && (
              <button
                type="button"
                onClick={() => handleDateChange(today)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-700 text-white text-xs font-medium"
              >
                Ir a hoy
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-slate-200/80">
          <div className="sm:pr-5 min-w-0">
            <span className="text-[11px] text-slate-400 uppercase font-medium block">A tiempo</span>
            <p className="text-base sm:text-lg font-semibold text-emerald-700 mt-0.5 tabular-nums">
              {daySummary.onTimeCount} de {daySummary.totalTeamCount}
            </p>
            <span className="text-xs text-slate-500">Hasta {toleranceTime} (tolerancia)</span>
          </div>

          <div className="sm:px-5 min-w-0">
            <span className="text-[11px] text-slate-400 uppercase font-medium block">
              Tardanzas
            </span>
            <p className="text-base sm:text-lg font-semibold text-amber-600 mt-0.5 tabular-nums">
              {daySummary.tardinessCountToday}
            </p>
            <span className="text-xs text-slate-500">Conteo anónimo en TV</span>
          </div>

          <div className="sm:pl-5 min-w-0">
            <span className="text-[11px] text-slate-400 uppercase font-medium block">
              Minutos tarde
            </span>
            <p className="text-base sm:text-lg font-semibold font-mono text-slate-900 mt-0.5">
              {daySummary.totalTardinessMinutes} min
            </p>
            <span className="text-xs text-slate-500">Desde entrada {entryTime}</span>
          </div>
        </div>
      </div>

      {/* Card principal editable */}
      <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#E6007E]" />
            <span>Registro de llegadas y horario</span>
          </h2>

          <div className="flex items-center gap-2.5">
            {hasUnsavedChanges && (
              <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                Cambios sin guardar
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] disabled:opacity-60 text-white font-semibold text-xs transition-all active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Guardando…' : 'Guardar cambios'}</span>
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        {/* Horario de entrada y tolerancia + formulario agregar llegada */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 px-3.5 py-3 rounded-xl bg-[#E6007E]/[0.04] border border-[#E6007E]/25 flex items-end gap-3">
            <label className="flex-1 block">
              <span className="text-[11px] uppercase font-medium text-slate-500">Entrada</span>
              <input
                type="time"
                value={toTimeInputValue(entryTime)}
                onChange={(e) => {
                  setEntryTime(fromTimeInputValue(e.target.value));
                  setHasUnsavedChanges(true);
                }}
                className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium font-mono text-slate-900"
              />
            </label>

            <label className="flex-1 block">
              <span className="text-[11px] uppercase font-medium text-slate-500">Tolerancia</span>
              <input
                type="time"
                value={toTimeInputValue(toleranceTime)}
                onChange={(e) => {
                  setToleranceTime(fromTimeInputValue(e.target.value));
                  setHasUnsavedChanges(true);
                }}
                className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium font-mono text-slate-900"
              />
            </label>
          </div>

          <form
            onSubmit={handleAddRow}
            className="lg:col-span-8 px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2.5"
          >
            <label className="flex-1 min-w-[160px]">
              <span className="text-[11px] uppercase font-medium text-slate-500">Técnico</span>
              <input
                type="text"
                placeholder="Ej. Billy"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
              />
            </label>

            <label className="w-32">
              <span className="text-[11px] uppercase font-medium text-slate-500">Hora</span>
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium font-mono text-slate-900"
              />
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-700 text-white font-medium text-xs transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar llegada</span>
            </button>
          </form>
        </div>

        {/* Tabla en solo lectura; solo la fila activa entra en edición */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/90 border-b border-slate-200">
              <tr className="text-left text-[11px] uppercase tracking-wide font-medium text-slate-500">
                <th className="px-3.5 py-2.5 w-14">Nº</th>
                <th className="px-3.5 py-2.5">Técnico</th>
                <th className="px-3.5 py-2.5">Fecha</th>
                <th className="px-3.5 py-2.5 w-36">Hora</th>
                <th className="px-3.5 py-2.5">Estado</th>
                <th className="px-3.5 py-2.5 text-right w-32">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {dayRows.map((row, index) => {
                const isEditing = editingRow?.rowId === row.rowId;
                const isConfirmingDelete = confirmDeleteId === row.rowId;
                const { weekday, day, month } = dateParts(row.arrivalDate, today);
                const status = evaluateArrival(
                  isEditing ? fromTimeInputValue(editingRow.arrivalTime) : row.arrivalTime,
                  entryTime,
                  toleranceTime,
                );

                return (
                  <tr
                    key={row.rowId}
                    className="hover:bg-slate-50/70 transition-colors align-middle"
                  >
                    <td className="px-3.5 py-2.5 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {index + 1}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label={`Editar técnico fila ${index + 1}`}
                          value={editingRow.technicianName}
                          onChange={(e) =>
                            setEditingRow({ ...editingRow, technicianName: e.target.value })
                          }
                          className="w-full min-w-[140px] px-2.5 py-1 rounded-lg border border-[#E6007E] bg-white font-medium text-sm"
                        />
                      ) : (
                        <span className="font-medium text-slate-900">{row.technicianName}</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap text-xs text-slate-500">
                      {weekday} {day} {month}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="time"
                          aria-label={`Editar hora fila ${index + 1}`}
                          value={editingRow.arrivalTime}
                          onChange={(e) =>
                            setEditingRow({ ...editingRow, arrivalTime: e.target.value })
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#E6007E] bg-white font-mono text-xs font-medium"
                        />
                      ) : (
                        <span className="font-mono text-xs text-slate-700 tabular-nums">
                          {row.arrivalTime}
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      {status.isLate ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200"
                          title="Se cuenta en Tardanzas hoy (anónimo en la TV)"
                        >
                          Tarde (+{status.lateMinutes} min)
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          A tiempo
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={confirmEditRow}
                            title="Confirmar edición"
                            aria-label="Confirmar edición"
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRow(null);
                              setError(null);
                            }}
                            title="Cancelar edición"
                            aria-label="Cancelar edición"
                            className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.rowId)}
                            className="px-2 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
                          >
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditRow(row)}
                            title="Editar fila"
                            aria-label={`Editar ${row.technicianName}`}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRow(null);
                              setConfirmDeleteId(row.rowId);
                            }}
                            title="Eliminar fila"
                            aria-label={`Eliminar ${row.technicianName}`}
                            className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {dayRows.length === 0 && (
            <p className="text-sm text-slate-500 py-6 text-center">
              No hay registros de asistencia para el {selectedDateParts.day}{' '}
              {selectedDateParts.month}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
