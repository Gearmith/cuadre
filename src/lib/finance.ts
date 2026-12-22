/**
 * Cálculos financieros de Cuadre. Tasas en porcentaje (12.5 = 12,5 %).
 * Convenciones colombianas: E.A. = efectiva anual, M.V. = mensual vencida.
 */

export type RatePeriod = "annual" | "monthly";

/** Tasa mensual (fracción) a partir de una tasa en % anual efectiva o mensual. */
export function monthlyRate(ratePct: number, period: RatePeriod): number {
  const r = ratePct / 100;
  return period === "monthly" ? r : Math.pow(1 + r, 1 / 12) - 1;
}

/** Tasa efectiva anual (fracción) equivalente. */
export function annualRate(ratePct: number, period: RatePeriod): number {
  const r = ratePct / 100;
  return period === "annual" ? r : Math.pow(1 + r, 12) - 1;
}

export type PayoffPlan = {
  /** Meses hasta terminar de pagar; null si la cuota no alcanza a cubrir los intereses. */
  months: number | null;
  totalInterest: number;
  /** Intereses del próximo mes con el saldo actual. */
  nextInterest: number;
  /** Cuota mínima para que la deuda baje (sólo cubre intereses). */
  minPayment: number;
};

/** Simula mes a mes una deuda con cuota fija (sistema francés). */
export function payoffPlan(balance: number, ratePct: number, period: RatePeriod, payment: number): PayoffPlan {
  const i = monthlyRate(ratePct, period);
  const nextInterest = balance * i;
  if (balance <= 0) return { months: 0, totalInterest: 0, nextInterest: 0, minPayment: 0 };
  if (payment <= nextInterest + 0.005) return { months: null, totalInterest: Infinity, nextInterest, minPayment: nextInterest };
  let b = balance;
  let months = 0;
  let totalInterest = 0;
  while (b > 0.005 && months < 1200) {
    const interest = b * i;
    totalInterest += interest;
    b = b + interest - payment;
    months++;
  }
  return { months, totalInterest, nextInterest, minPayment: nextInterest };
}

/** Saldo al inicio de cada mes hasta terminar de pagar. Vacío si la cuota no cubre los intereses. */
export function payoffBalances(balance: number, ratePct: number, period: RatePeriod, payment: number): number[] {
  const { months } = payoffPlan(balance, ratePct, period, payment);
  if (months === null) return [];
  const i = monthlyRate(ratePct, period);
  const out: number[] = [];
  for (let b = balance; out.length < months; b = b * (1 + i) - payment) out.push(b);
  return out;
}

/** Cuota fija para pagar `balance` en `months` cuotas. */
export function paymentFor(balance: number, ratePct: number, period: RatePeriod, months: number): number {
  const i = monthlyRate(ratePct, period);
  if (months <= 0) return balance;
  if (i === 0) return balance / months;
  return (balance * i) / (1 - Math.pow(1 + i, -months));
}

/** Rendimiento estimado de un saldo a una tasa E.A. (antes de impuestos). */
export function yieldFor(balance: number, eaPct: number) {
  const ea = eaPct / 100;
  return {
    monthly: balance * (Math.pow(1 + ea, 1 / 12) - 1),
    yearly: balance * ea,
    daily: balance * (Math.pow(1 + ea, 1 / 365) - 1),
  };
}

export type GrowthYear = { year: number; contributed: number; interest: number; total: number };

/**
 * Interés compuesto mensual con aporte al final de cada mes.
 * Devuelve el estado al cierre de cada año.
 */
export function compoundGrowth(initial: number, monthlyContribution: number, eaPct: number, years: number): GrowthYear[] {
  const i = Math.pow(1 + eaPct / 100, 1 / 12) - 1;
  const out: GrowthYear[] = [];
  let total = initial;
  let contributed = initial;
  for (let m = 1; m <= Math.round(years * 12); m++) {
    total = total * (1 + i) + monthlyContribution;
    contributed += monthlyContribution;
    if (m % 12 === 0) out.push({ year: m / 12, contributed, interest: total - contributed, total });
  }
  return out;
}
