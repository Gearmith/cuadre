export type GoalPlan = {
  status: "saving" | "reached" | "late";
  missing: number;
  /** Avance de 0 a 100. Sólo llega a 100 cuando la meta está completa. */
  percent: number;
  /** Meses de aquí a la fecha (mínimo 1); null sin fecha o si ya no aplica. */
  months: number | null;
  perMonth: number | null;
};

/** Avance de una meta y cuánto guardar cada mes para llegar a tiempo. */
export function goalPlan(balance: number, goal: number, date: string | null, today: string): GoalPlan {
  if (balance >= goal) return { status: "reached", missing: 0, percent: 100, months: null, perMonth: null };
  const missing = goal - balance;
  const percent = Math.min(99, Math.max(0, Math.floor((balance / goal) * 100)));
  if (!date) return { status: "saving", missing, percent, months: null, perMonth: null };
  if (date < today) return { status: "late", missing, percent, months: null, perMonth: null };
  const index = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7));
  const months = Math.max(1, index(date) - index(today));
  return { status: "saving", missing, percent, months, perMonth: missing / months };
}
