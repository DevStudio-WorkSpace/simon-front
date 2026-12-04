import React from 'react';

interface KpiCardProps {
  number: number | string;
  label: string;
  subLabel?: string;
  variant?: 'neutral' | 'urgent' | 'scheduled' | 'unassigned' | 'waiting' | 'success';
  className?: string;
  compact?: boolean;
}

const colorVariants = {
  neutral: {
    bg: 'bg-white',
    border: 'border-slate-200/90',
    accent: 'border-l-slate-400',
    number: 'text-slate-900',
    label: 'text-slate-700',
  },
  urgent: {
    bg: 'bg-white',
    border: 'border-slate-200/90',
    accent: 'border-l-red-600',
    number: 'text-red-600',
    label: 'text-slate-800',
  },
  scheduled: {
    bg: 'bg-white',
    border: 'border-slate-200/90',
    accent: 'border-l-blue-600',
    number: 'text-blue-600',
    label: 'text-slate-800',
  },
  unassigned: {
    bg: 'bg-white',
    border: 'border-slate-200/90',
    accent: 'border-l-purple-600',
    number: 'text-purple-600',
    label: 'text-slate-800',
  },
  waiting: {
    bg: 'bg-white',
    border: 'border-slate-200/90',
    accent: 'border-l-amber-500',
    number: 'text-amber-600',
    label: 'text-slate-800',
  },
  success: {
    bg: 'bg-white',
    border: 'border-slate-200/90',
    accent: 'border-l-emerald-600',
    number: 'text-emerald-600',
    label: 'text-slate-800',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  number,
  label,
  subLabel,
  variant = 'neutral',
  className = '',
  compact = false,
}) => {
  const styles = colorVariants[variant];

  if (compact) {
    return (
      <div
        className={`flex min-w-0 flex-col justify-between rounded-xl border ${styles.border} border-l-4 ${styles.accent} ${styles.bg} px-4 py-2.5 shadow-sm xl:px-5 xl:py-3.5 ${className}`}
      >
        <div className="flex min-w-0 items-baseline justify-between gap-2">
          <span className="truncate font-bold uppercase tracking-wide text-slate-600 text-[clamp(0.75rem,1vw,1.2rem)]">
            {label}
          </span>
          {subLabel && (
            <span className="shrink-0 font-medium text-slate-500 text-[clamp(0.7rem,0.85vw,1rem)]">
              {subLabel}
            </span>
          )}
        </div>
        <span
          className={`mt-1 block font-black leading-none tracking-tight tabular-nums text-[clamp(1.85rem,3vw,3.5rem)] ${styles.number}`}
        >
          {number}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center border ${styles.border} neumorph-shadow gap-2.5 rounded-2xl p-3 sm:gap-4 sm:p-4 md:p-5 ${styles.bg} ${className}`}
    >
      <span
        className={`shrink-0 font-black leading-none tracking-tight tabular-nums text-3xl sm:text-4xl md:text-5xl lg:text-6xl ${styles.number}`}
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-col">
        <span
          className={`break-words font-bold leading-tight text-sm sm:text-lg md:text-xl lg:text-2xl ${styles.label}`}
        >
          {label}
        </span>
        {subLabel && (
          <span className="text-xs text-slate-500 sm:text-sm md:text-base">{subLabel}</span>
        )}
      </div>
    </div>
  );
};
