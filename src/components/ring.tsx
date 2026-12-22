const LENGTH = 2 * Math.PI * 25;

/** Anillo de avance de una deuda. */
export function Ring({ percent, label }: { percent: number; label: string }) {
  return (
    <svg width="54" height="54" viewBox="0 0 58 58" role="img" aria-label={label} className="shrink-0">
      <circle cx="29" cy="29" r="25" fill="none" stroke="var(--line)" strokeWidth="7" />
      {percent > 0 ? (
        <circle cx="29" cy="29" r="25" fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(percent / 100) * LENGTH} ${LENGTH * 2}`} transform="rotate(-90 29 29)" />
      ) : null}
    </svg>
  );
}
