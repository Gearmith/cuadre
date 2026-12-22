import { monthOf, monthRange, shiftMonth } from "./dates";
import type { Entry } from "./types";

/** Día del mes; si el mes es más corto, su último día. */
function dayIn(month: string, day: number) {
  return `${month}-${String(Math.min(day, monthRange(month).days)).padStart(2, "0")}`;
}

function firstAfter(date: string, day: number) {
  const same = dayIn(monthOf(date), day);
  return same > date ? same : dayIn(shiftMonth(monthOf(date), 1), day);
}

export type CardCycle = { lastCut: string; nextCut: string; due: string };

/** Último corte (hoy incluido), próximo corte y fecha límite para pagar el último corte. */
export function cardCycle(today: string, statementDay: number, paymentDay: number): CardCycle {
  const month = monthOf(today);
  const thisMonth = dayIn(month, statementDay);
  const lastCut = thisMonth <= today ? thisMonth : dayIn(shiftMonth(month, -1), statementDay);
  return { lastCut, nextCut: firstAfter(lastCut, statementDay), due: firstAfter(lastCut, paymentDay) };
}

export type CardStatement = {
  /** Lo que se debía el día del corte. */
  atCut: number;
  /** Lo que falta pagar de ese corte. */
  toPay: number;
  /** Compras hechas después del corte: van al siguiente. */
  newCharges: number;
};

/**
 * Estima el extracto desde el saldo de hoy y los movimientos posteriores al corte
 * (`delta` positivo = pago, negativo = compra). No conoce las compras a cuotas.
 */
export function cardStatement(balance: number, sinceCut: { delta: number }[]): CardStatement {
  let paid = 0;
  let newCharges = 0;
  for (const { delta } of sinceCut) {
    if (delta > 0) paid += delta;
    else newCharges -= delta;
  }
  const atCut = Math.max(0, paid - newCharges - balance);
  return { atCut, toPay: Math.max(0, atCut - paid), newCharges };
}

/** Efecto de los movimientos sobre la deuda de la tarjeta en una moneda. Cada uno cuenta en una sola. */
export function cardDeltas(entries: Entry[], cardId: string, currency: "cop" | "usd"): { delta: number }[] {
  return entries.flatMap((e) => {
    const enters = e.kind === "tx" ? e.type === "income" : e.to_account_id === cardId;
    // Lo que sale de la tarjeta hacia otra cuenta (un avance) siempre es en pesos.
    const usd = e.kind === "tx" || enters ? e.usd_amount : null;
    if ((usd !== null) !== (currency === "usd")) return [];
    const amount = usd ?? e.amount;
    return [{ delta: enters ? amount : -amount }];
  });
}
