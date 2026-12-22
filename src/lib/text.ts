/** Texto comparable: sin tildes, mayúsculas ni espacios de más. */
export function normalizeText(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}
