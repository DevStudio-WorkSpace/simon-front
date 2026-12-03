export function clampPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

interface DonutChartProps {
  value: number;
  label: string;
  color: string;
  trackColor?: string;
  size?: number;
  stroke?: number;
}

export function DonutChart({
  value,
  label,
  color,
  trackColor = '#e2e8f0',
  size = 160,
  stroke = 15,
}: DonutChartProps) {
  const pct = clampPercent(value);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center leading-none">
            <strong className="block text-2xl font-black text-slate-900 xl:text-4xl">{pct}%</strong>
          </div>
        </div>
      </div>
      <span className="text-xs font-bold uppercase tracking-wide text-slate-500 xl:text-sm">
        {label}
      </span>
    </div>
  );
}

interface SplitBarProps {
  onTime: number;
  tardy: number;
  absent: number;
}

export function SplitBar({ onTime, tardy, absent }: SplitBarProps) {
  const total = Math.max(1, onTime + tardy + absent);
  const onTimePct = (onTime / total) * 100;
  const tardyPct = (tardy / total) * 100;
  const absentPct = (absent / total) * 100;

  return (
    <div>
      <div
        className="flex h-5 w-full overflow-hidden rounded-full bg-slate-200 xl:h-7"
        role="img"
        aria-label={`A tiempo ${onTime}, tardanzas ${tardy}, ausencias ${absent}`}
      >
        <div className="bg-emerald-500" style={{ width: `${onTimePct}%` }} />
        <div className="bg-amber-400" style={{ width: `${tardyPct}%` }} />
        <div className="bg-rose-400" style={{ width: `${absentPct}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600 xl:text-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> A tiempo: {onTime}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Tardanzas: {tardy}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Ausencias: {absent}
        </span>
      </div>
    </div>
  );
}
