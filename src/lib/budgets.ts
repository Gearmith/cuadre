import type { TxType } from "./types";

export type Budget = { category: string; amount: number };

export type BudgetRow = {
  category: string;
  spent: number;
  /** null: categoría sin límite. */
  limit: number | null;
  /** Lo que queda del límite; negativo si se pasó. */
  left: number | null;
};

export type BudgetOverview = {
  rows: BudgetRow[];
  /** Todo lo gastado en el mes. */
  spent: number;
  limit: number;
  /** Lo gastado sólo en categorías con límite: es lo comparable con `limit`. */
  spentInLimits: number;
};

/** Gasto del mes por categoría: primero las que tienen límite (la más usada arriba), luego el resto. */
export function budgetOverview(txs: { type: TxType; category: string; amount: number }[], budgets: Budget[]): BudgetOverview {
  const spentBy = new Map<string, number>();
  for (const tx of txs) {
    if (tx.type === "expense") spentBy.set(tx.category, (spentBy.get(tx.category) ?? 0) + tx.amount);
  }
  const limits = new Map(budgets.map((b) => [b.category, b.amount]));
  const rows: BudgetRow[] = [...new Set([...limits.keys(), ...spentBy.keys()])].map((category) => {
    const spent = spentBy.get(category) ?? 0;
    const limit = limits.get(category) ?? null;
    return { category, spent, limit, left: limit === null ? null : limit - spent };
  });
  rows.sort((a, b) => {
    if (a.limit !== null && b.limit !== null) return b.spent / b.limit - a.spent / a.limit;
    if (a.limit !== null) return -1;
    if (b.limit !== null) return 1;
    return b.spent - a.spent;
  });
  const sum = (list: BudgetRow[], pick: (r: BudgetRow) => number) => list.reduce((s, r) => s + pick(r), 0);
  return {
    rows,
    spent: sum(rows, (r) => r.spent),
    limit: sum(rows, (r) => r.limit ?? 0),
    spentInLimits: sum(rows.filter((r) => r.limit !== null), (r) => r.spent),
  };
}

/** Desde este porcentaje del límite se avisa. */
export const NEAR_LIMIT = 85;
