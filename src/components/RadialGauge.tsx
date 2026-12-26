interface RadialGaugeProps {
  label: string;
  valueText: string;
  subText: string;
  ratio: number; // 0..1
  tone?: 'cyan' | 'amber' | 'red';
}

const STROKE_MAP = {
  cyan: '#06b6d4',
  amber: '#f59e0b',
  red: '#ef4444',
};

export function RadialGauge({
  label,
  valueText,
  subText,
  ratio,
  tone = 'cyan',
}: RadialGaugeProps) {
  const clamped = Math.max(0.04, Math.min(1, ratio));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const strokeColor = STROKE_MAP[tone];

  return (
    <div className="flex flex-col items-center rounded-lg border border-slate-400/15 bg-slate-900/50 p-3.5 text-center">
      <div className="relative h-20 w-20">
        <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="5"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-100">
            {valueText}
          </span>
        </div>
      </div>
      <div className="mt-2 text-xs font-medium text-slate-200">{label}</div>
      <div className="mt-0.5 text-[11px] tabular-nums text-slate-400">{subText}</div>
    </div>
  );
}
