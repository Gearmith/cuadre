const TONES = { plain: "bg-primary", good: "bg-income", warn: "bg-warn", over: "bg-expense" } as const;

/** Barra de avance. El texto que la acompaña siempre dice lo mismo que el color. */
export function ProgressBar({ percent, label, tone = "plain", className = "" }: { percent: number; label: string; tone?: keyof typeof TONES; className?: string }) {
  const width = Math.min(100, Math.max(0, percent));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(width)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={label}
      aria-label={label}
      className={`h-2 overflow-hidden rounded-full bg-surface-2 ${className}`}
    >
      <div className={`h-full rounded-full ${TONES[tone]}`} style={{ width: `${width}%` }} />
    </div>
  );
}
