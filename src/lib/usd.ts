/** "US$25,50" o "US$20". No usa el símbolo solo: en Colombia "$" son pesos. */
export function formatUsd(value: number, locale: string, signed = false) {
  const sign = value < 0 ? "−" : signed && value > 0 ? "+" : "";
  const digits = Number.isInteger(value) ? 0 : 2;
  return `${sign}US$${new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(value))}`;
}

/** Dólares en pesos, sin centavos. Nunca da cero: un gasto debe ser mayor que cero. */
export function usdToCop(usd: number, rate: number) {
  const cop = Math.round(usd * rate);
  return cop === 0 && usd !== 0 ? Math.sign(usd) : cop;
}

type WithUsd = { balance: number; usd_balance: number | null; usd_rate: number | null };

/** Saldo completo en pesos: lo que hay en pesos más lo que hay en dólares con la tasa de hoy. */
export function fullBalance(a: WithUsd) {
  return a.balance + (a.usd_balance && a.usd_rate ? usdToCop(a.usd_balance, a.usd_rate) : 0);
}

/** Hay dólares pero no hay tasa: el saldo en pesos está incompleto. */
export function missingRate(a: WithUsd) {
  return Boolean(a.usd_balance) && a.usd_rate === null;
}

export type TrmRow = { valor: string; vigenciadesde: string };

/** Tasa vigente en una fecha. `rows` va de la más reciente a la más antigua; los fines de semana sigue la del viernes. */
export function trmFor(rows: TrmRow[], date: string): number | null {
  const value = Number(rows.find((r) => r.vigenciadesde.slice(0, 10) <= date)?.valor);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Tasa en la respuesta del servicio de la Superintendencia Financiera. */
export function trmFromXml(xml: string): number | null {
  if (!/<success>true<\/success>/.test(xml)) return null;
  const value = Number(/<value>([\d.]+)<\/value>/.exec(xml)?.[1]);
  return Number.isFinite(value) && value > 0 ? value : null;
}
