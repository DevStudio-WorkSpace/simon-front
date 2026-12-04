import { Check } from 'lucide-react';
import type { MonthlyGoalData } from '../../../domain/models';

const milestoneColors = {
  bronce: 'text-amber-800',
  plata: 'text-slate-600',
  oro: 'text-amber-700',
  meta: 'text-emerald-800',
};

export function GoalSlide({ data }: { data: MonthlyGoalData }) {
  const progress = Math.min(100, Math.max(0, data.progressPercentage));
  return (
    <section className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-white px-6 py-6 text-center shadow-sm sm:px-12 xl:px-20 xl:py-10">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#E6007E] via-[#f02696] to-[#ff5cb4]"
      />
      <h2 className="font-extrabold tracking-tight text-slate-900 text-[clamp(1.4rem,2.4vw,2.85rem)]">
        Meta comercial de {data.monthName}
      </h2>
      <strong className="my-2 font-black leading-none tracking-tight tabular-nums text-slate-900 text-[clamp(4.25rem,9.5vw,9.5rem)] xl:my-4">
        {progress}%
      </strong>
      <p className="mt-2 rounded-full border border-emerald-200/80 bg-emerald-50 px-5 py-1.5 font-bold text-emerald-800 text-[clamp(0.95rem,1.35vw,1.6rem)]">
        {data.currentMilestone}
      </p>
      <p className="mt-2 font-medium text-slate-600 text-[clamp(1rem,1.55vw,1.85rem)]">
        {data.nextMilestone}
      </p>
      <div className="relative mt-10 mb-10 w-full max-w-5xl rounded-full bg-slate-200 xl:mt-14">
        <div
          className="h-4 rounded-full bg-gradient-to-r from-[#E6007E] via-[#f02696] to-[#ff5cb4] shadow-[0_0_12px_rgba(230,0,126,0.3)] transition-all duration-500 xl:h-5"
          style={{ width: `${progress}%` }}
        />
        {data.milestones.map((milestone) => (
          <div
            key={milestone.level}
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-sm ${milestoneColors[milestone.level]}`}
            style={{ left: `${milestone.percentage}%` }}
          >
            <span
              className="grid h-6 w-6 place-items-center rounded-full border-2 border-current xl:h-8 xl:w-8"
              aria-label={milestone.reached ? 'Alcanzado' : 'Pendiente'}
            >
              {milestone.reached ? (
                <Check className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </span>
            <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 whitespace-nowrap font-bold text-[clamp(0.8rem,1.1vw,1.3rem)]">
              {milestone.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
