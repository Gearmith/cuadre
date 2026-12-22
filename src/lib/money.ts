export const CURRENCIES = ["COP", "USD", "EUR", "MXN", "ARS", "CLP", "PEN", "GTQ", "DOP", "BOB", "UYU", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const DEFAULT_CURRENCY: Currency = "COP";

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}

/** Símbolo corto de la moneda, como se muestra delante de las cifras. */
export function currencySymbol(locale: string, currency: string) {
  return formatMoney(0, locale, currency).replace(/[\d.,\s]/g, "");
}

export function usesCents(currency: string) {
  return !NO_CENTS.has(currency);
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Monedas en las que no se usan centavos en la vida diaria. */
const NO_CENTS = new Set(["COP", "CLP", "PYG", "ARS"]);

function getFormatter(locale: string, currency: string, signed: boolean) {
  const key = `${locale}|${currency}|${signed}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      signDisplay: signed ? "exceptZero" : "auto",
      maximumFractionDigits: NO_CENTS.has(currency) ? 0 : 2,
      minimumFractionDigits: 0,
    });
    formatters.set(key, f);
  }
  return f;
}

/** Formatea una cifra, sin espacio tras el símbolo. Con `signed`, añade + / − (el signo menos es tipográfico). */
export function formatMoney(value: number, locale: string, currency: string, signed = false) {
  return getFormatter(locale, currency, signed).format(value).replace("-", "−").replace(/\s/g, "");
}

/** Separador decimal del idioma ("," en español, "." en inglés). */
export function decimalSeparator(locale: string) {
  return locale === "es" ? "," : ".";
}

/**
 * Convierte lo que escribe la persona ("84.500", "84500,50", "1,200.75") a número.
 * Devuelve null si no es un número positivo válido.
 */
export function parseAmount(raw: string, locale: string): number | null {
  const dec = decimalSeparator(locale);
  const group = dec === "," ? "." : ",";
  let s = raw.replace(/[^\d.,]/g, "");
  if (!s) return null;
  s = s.split(group).join("");
  s = s.replace(dec, ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 1e12 ? n : null;
}

/** Valor para rellenar un campo de monto al editar. */
export function amountToInput(value: number, locale: string) {
  return new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
    useGrouping: true,
  }).format(value);
}

/** Como parseAmount, pero acepta negativos y cero (saldo inicial de una tarjeta, por ejemplo). */
export function parseSignedAmount(raw: string, locale: string): number | null {
  const trimmed = raw.trim();
  const negative = /^[-−]/.test(trimmed);
  const digits = trimmed.replace(/^[-−]\s*/, "");
  if (/^0+([.,]0+)?$/.test(digits.replace(/[^\d.,]/g, ""))) return 0;
  const n = parseAmount(digits, locale);
  if (n === null) return null;
  return negative ? -n : n;
}
