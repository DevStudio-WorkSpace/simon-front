'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { limaTodayKey } from '../../../../infrastructure/mocks/sprint2/attendanceEngine';

const MONTHS_ES = [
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

const WEEKDAYS_SHORT = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y = 2026, m = 12, d = 4] = iso.split('-').map(Number);
  return { y, m, d };
}

function toISO(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function formatReadable(iso: string): string {
  const { y, m, d } = parseISO(iso);
  return `${String(d).padStart(2, '0')} ${MONTHS_ES[Math.max(0, Math.min(11, m - 1))].slice(0, 3).toLowerCase()} ${y}`;
}

function formatReadableMonth(iso: string): string {
  const { y, m } = parseISO(iso);
  return `${MONTHS_ES[Math.max(0, Math.min(11, m - 1))]} ${y}`;
}

interface SimonDatePickerProps {
  value: string; // YYYY-MM-DD o '' cuando allowEmpty es true
  onChange: (nextISO: string) => void;
  isDark?: boolean;
  minDate?: string; // YYYY-MM-DD: bloquea días anteriores
  allowEmpty?: boolean;
  emptyLabel?: string;
  disabled?: boolean;
  /** 'date' muestra "08 dic 2026"; 'month' muestra "Diciembre 2026" y al elegir cualquier día toma su mes y año. */
  displayMode?: 'date' | 'month';
}

export function SimonDatePicker({
  value,
  onChange,
  isDark = false,
  minDate,
  allowEmpty = false,
  emptyLabel = 'Sin fecha (Por agendar)',
  disabled = false,
  displayMode = 'date',
}: SimonDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const todayISO = limaTodayKey();
  const initial = parseISO(value || todayISO);
  const [viewYear, setViewYear] = useState(initial.y);
  const [viewMonth, setViewMonth] = useState(initial.m); // 1..12
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(() => {
    const parsed = parseISO(value || todayISO);
    setViewYear(parsed.y);
    setViewMonth(parsed.m);
  }, [value, todayISO]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    // 0 = Monday .. 6 = Sunday
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;

    const grid: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) grid.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      grid.push({ iso: toISO(viewYear, viewMonth, d), day: d });
    }
    return grid;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const toggleOpen = () => {
    if (disabled) return;
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 340 && rect.top > 280);
    }
    setOpen((v) => !v);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        className={`inline-flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#E6007E]/30 ${
          disabled
            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-75'
            : isDark
              ? 'border-[#E6007E]/70 bg-slate-900 text-slate-100 hover:border-[#E6007E] hover:bg-slate-800'
              : 'border-[#E6007E]/70 bg-white text-slate-900 hover:border-[#E6007E] hover:bg-fuchsia-50/40'
        }`}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Calendar className={`h-4 w-4 ${disabled ? 'text-slate-400' : 'text-[#E6007E]'}`} />
        <span className={disabled ? 'text-slate-500' : value ? 'capitalize' : 'text-amber-700'}>
          {value
            ? displayMode === 'month'
              ? formatReadableMonth(value)
              : formatReadable(value)
            : emptyLabel}
        </span>
      </button>

      {open && !disabled && (
        <div
          role="dialog"
          aria-label="Selector de fecha"
          className={`absolute left-0 z-50 w-72 rounded-2xl border-2 border-[#E6007E] p-3.5 shadow-2xl ${
            openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${isDark ? 'bg-[#0F172A] text-slate-100' : 'bg-white text-slate-900'}`}
        >
          {/* Month navigation */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className={`rounded-lg p-1.5 transition-colors ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-fuchsia-50 hover:text-[#E6007E]'
              }`}
              aria-label="Mes anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-xs font-black tracking-wide">
              {MONTHS_ES[viewMonth - 1]} {viewYear}
            </span>

            <button
              type="button"
              onClick={nextMonth}
              className={`rounded-lg p-1.5 transition-colors ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-fuchsia-50 hover:text-[#E6007E]'
              }`}
              aria-label="Mes siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            {WEEKDAYS_SHORT.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {cells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} />;
              const isSelected = Boolean(value) && cell.iso === value;
              const isToday = cell.iso === todayISO;
              const isDisabled = Boolean(minDate && cell.iso < minDate);
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (isDisabled) return;
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg font-bold tabular-nums transition-all ${
                    isDisabled
                      ? isDark
                        ? 'cursor-not-allowed bg-slate-900/50 text-slate-600 line-through'
                        : 'cursor-not-allowed bg-slate-100/70 text-slate-300'
                      : isSelected
                        ? 'bg-[#E6007E] text-white shadow-md shadow-[#E6007E]/40 ring-2 ring-[#E6007E]/30'
                        : isToday
                          ? isDark
                            ? 'border border-[#E6007E] bg-[#E6007E]/20 text-fuchsia-200'
                            : 'border border-[#E6007E] bg-fuchsia-50 text-[#E6007E]'
                          : isDark
                            ? 'text-slate-200 hover:bg-slate-800'
                            : 'text-slate-800 hover:bg-fuchsia-50 hover:text-[#E6007E]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer shortcut */}
          <div
            className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-[11px] ${
              isDark ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            {allowEmpty ? (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-extrabold text-amber-800 transition-colors hover:bg-amber-100"
              >
                Sin fecha (Por agendar)
              </button>
            ) : (
              <span className="font-mono text-slate-400">{value}</span>
            )}
            <button
              type="button"
              onClick={() => {
                onChange(todayISO);
                setOpen(false);
              }}
              className="rounded-lg bg-[#E6007E]/10 px-2.5 py-1 font-extrabold text-[#E6007E] transition-colors hover:bg-[#E6007E] hover:text-white"
            >
              Ir a hoy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
