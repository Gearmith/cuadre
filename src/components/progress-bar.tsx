const TONES = { plain: "bg-primary", warn: "bg-warn", over: "bg-danger" } as const;

/** Barra de avance. Al pasarse, lo que sobra del límite va rayado. El texto que la acompaña dice lo mismo que el color. */
export function ProgressBar({
  percent,
  label,
  tone = "plain",
  thick = false,
  className = "",
}: {
  percent: number;
  label: string;
  tone?: keyof typeof TONES;
  thick?: boolean;
  className?: string;
}) {
  const over = percent > 100;
  const width = over ? (100 / percent) * 100 : Math.max(0, percent);
  return (
    <span
      role="progressbar"
      aria-valuenow={Math.round(Math.min(100, Math.max(0, percent)))}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={label}
      aria-label={label}
      className={`flex gap-[3px] overflow-hidden rounded-full ${over ? "" : "bg-line"} ${thick ? "h-3" : "h-2"} ${className}`}
    >
      <span className={`rounded-full ${TONES[tone]}`} style={{ width: `${width}%` }} />
      {over ? (
        <span className="flex-1 rounded-full bg-[repeating-linear-gradient(135deg,var(--danger)_0_3px,var(--danger-tint)_3px_6px)]" />
      ) : null}
    </span>
  );
}
