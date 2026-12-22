import { decimalSeparator } from "./money";

const MAX_DIGITS = 12;

/** Lo que la persona va escribiendo, con separador de miles. Acepta el texto del campo tal cual. */
export function typedAmount(raw: string, locale: string): string {
  const dec = decimalSeparator(locale);
  const group = dec === "," ? "." : ",";
  const clean = raw.replace(new RegExp(`[^\\d${dec}]`, "g"), "");
  const cut = clean.indexOf(dec);
  const whole = (cut < 0 ? clean : clean.slice(0, cut)).replace(/^0+(?=\d)/, "").slice(0, MAX_DIGITS);
  if (cut < 0) return whole === "0" ? "" : whole.replace(/\B(?=(\d{3})+$)/g, group);
  const cents = clean.slice(cut + 1).replaceAll(dec, "").slice(0, 2);
  return `${(whole || "0").replace(/\B(?=(\d{3})+$)/g, group)}${dec}${cents}`;
}

/** Una tecla del teclado propio: dígito, "000", separador decimal o "del". */
export function pressKey(value: string, key: string, locale: string): string {
  if (key === "del") return typedAmount(value.slice(0, -1), locale);
  if (key === decimalSeparator(locale) && value.includes(key)) return value;
  return typedAmount(value + key, locale);
}
