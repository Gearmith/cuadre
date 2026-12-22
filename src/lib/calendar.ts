import { monthRange } from "./dates";

/** Domingo en inglés, lunes en español. */
const firstWeekday = (locale: string) => (locale === "es" ? 1 : 0);

/** Días de un mes en orden, con huecos (null) antes del día 1. */
export function monthGrid(month: string, locale: string): (string | null)[] {
  const { start, days } = monthRange(month);
  const lead = (new Date(`${start}T12:00:00Z`).getUTCDay() - firstWeekday(locale) + 7) % 7;
  return [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
}

/** Iniciales de los días de la semana, en el orden de `monthGrid`. */
export function weekdayNames(locale: string): { short: string; long: string }[] {
  const tag = locale === "es" ? "es-CO" : "en-US";
  // El 4 de enero de 2026 fue domingo.
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.UTC(2026, 0, 4 + firstWeekday(locale) + i, 12));
    const long = new Intl.DateTimeFormat(tag, { weekday: "long", timeZone: "UTC" }).format(day);
    return { long, short: long.slice(0, 2) };
  });
}
