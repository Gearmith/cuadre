import { monthRange } from "./dates";
import type { TxType } from "./types";

type Tx = { occurred_on: string; type: TxType; amount: number };

/**
 * Cuánto había en total al final de cada día del mes, hasta hoy.
 * Parte del total de hoy y deshace los movimientos posteriores: `txs` debe traer todo desde el inicio del mes.
 */
export function dayBalances(total: number, txs: Tx[], month: string, today: string): number[] {
  const { days, end } = monthRange(month);
  const last = end < today ? days : Number(today.slice(8, 10));
  const net = new Array<number>(last + 1).fill(0);
  let balance = total;
  for (const tx of txs) {
    // Lo que tiene fecha futura ya está en el total: no se deshace.
    if (tx.occurred_on > today || tx.occurred_on < `${month}-01`) continue;
    const signed = tx.type === "income" ? tx.amount : -tx.amount;
    if (tx.occurred_on > end) balance -= signed;
    else net[Number(tx.occurred_on.slice(8, 10))] += signed;
  }
  const result = new Array<number>(last);
  for (let day = last; day >= 1; day--) {
    result[day - 1] = balance;
    balance -= net[day];
  }
  return result;
}

/** Curva suave en una caja de 100 × 100 (y crece hacia abajo). El eje x cubre el mes completo. */
export function curvePath(values: number[], days: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const round = (v: number) => Math.round(v * 100) / 100;
  const points = values.map((v, i) => ({
    x: round((i / Math.max(1, days - 1)) * 100),
    y: max === min ? 50 : round(8 + ((max - v) / (max - min)) * 78),
  }));
  let line = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const mid = round((a.x + b.x) / 2);
    line += `C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`;
  }
  return { points, line, area: `${line}L${points[points.length - 1].x} 100L0 100Z` };
}
