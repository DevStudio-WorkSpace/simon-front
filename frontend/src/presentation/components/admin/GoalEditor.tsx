'use client';

import React, { useMemo, useState } from 'react';
import { Award, Check, Flag, Save, Target } from 'lucide-react';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { mockGoal } from '../../../infrastructure/mocks/goals.mock';
import { computeMonthlyGoal, readStoredGoal } from '../../../lib/goalStorage';

interface GoalEditorProps {
  onNotify: (message: string) => void;
}

export function GoalEditor({ onNotify }: GoalEditorProps) {
  const storeGoal = useScreenPlayerStore((state) => state.data?.goal);
  const updateGoal = useScreenPlayerStore((state) => state.updateGoal);

  const initial = readStoredGoal() ?? storeGoal ?? mockGoal;
  const [monthName, setMonthName] = useState(initial.monthName);
  const [percentage, setPercentage] = useState(initial.progressPercentage);
  const [hasUnsaved, setHasUnsaved] = useState(false);

  const preview = useMemo(() => computeMonthlyGoal(percentage, monthName), [percentage, monthName]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoal(preview);
    setHasUnsaved(false);
    onNotify(`Meta de ${preview.monthName} actualizada al ${preview.progressPercentage}%`);
  };

  return (
    <div className="space-y-4">
      {/* Franja superior KPIs (sin borde) */}
      <div className="py-1 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <Target className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Resumen de meta comercial</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-700 normal-case font-medium capitalize">
              {preview.monthName}
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-slate-200/80">
          <div className="sm:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
              <Target className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Avance actual
              </span>
              <p className="text-base sm:text-lg font-semibold font-mono text-slate-900 leading-tight">
                {preview.progressPercentage}%
              </p>
              <span className="text-xs text-slate-500 block">Sin importes en TV</span>
            </div>
          </div>

          <div className="sm:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-emerald-600">
              <Award className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Hito actual
              </span>
              <p className="text-base sm:text-lg font-semibold text-emerald-700 leading-tight truncate">
                {preview.currentMilestone}
              </p>
              <span className="text-xs text-slate-500 block">Calculado por avance</span>
            </div>
          </div>

          <div className="sm:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-amber-600">
              <Flag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Siguiente objetivo
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight truncate">
                {preview.nextMilestone}
              </p>
              <span className="text-xs text-slate-500 block">Meta al 100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card principal */}
      <form
        onSubmit={handleSave}
        className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Progreso de meta comercial del mes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Los hitos (Bronce 25%, Plata 50%, Oro 75%, Meta 100%) se actualizan según el
              porcentaje. No se muestran importes en la pantalla pública.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {hasUnsaved && (
              <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                Cambios sin guardar
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar porcentaje</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <label className="md:col-span-4 block">
            <span className="text-[11px] uppercase font-medium text-slate-500 block mb-1">Mes</span>
            <input
              type="text"
              value={monthName}
              onChange={(e) => {
                setMonthName(e.target.value);
                setHasUnsaved(true);
              }}
              placeholder="Ej. diciembre"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
            />
          </label>

          <label className="md:col-span-3 block">
            <span className="text-[11px] uppercase font-medium text-slate-500 block mb-1">
              Porcentaje (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={percentage}
              onChange={(e) => {
                const val = Number(e.target.value);
                setPercentage(Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 0);
                setHasUnsaved(true);
              }}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold font-mono text-slate-900"
            />
          </label>

          <div className="md:col-span-5">
            <span className="text-[11px] uppercase font-medium text-slate-500 block mb-2">
              Ajuste rápido ({preview.progressPercentage}%)
            </span>
            <input
              type="range"
              min={0}
              max={100}
              aria-label="Deslizador de porcentaje de meta"
              value={preview.progressPercentage}
              onChange={(e) => {
                setPercentage(Number(e.target.value));
                setHasUnsaved(true);
              }}
              className="w-full accent-[#E6007E] cursor-pointer"
            />
          </div>
        </div>

        {/* Vista previa de hitos */}
        <div className="rounded-xl bg-slate-50/80 border border-slate-200 px-4 py-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-700">Vista previa de hitos en TV</span>
            <span className="font-mono font-semibold text-[#E6007E]">
              {preview.progressPercentage}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E6007E] transition-all duration-200"
              style={{ width: `${preview.progressPercentage}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {preview.milestones.map((milestone) => (
              <div
                key={milestone.level}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${
                  milestone.reached
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <span
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                    milestone.reached
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {milestone.reached && <Check className="w-2.5 h-2.5" />}
                </span>
                <span className="truncate">{milestone.label}</span>
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
