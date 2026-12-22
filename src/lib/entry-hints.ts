import { normalizeText } from "./text";
import type { Transaction, TxType } from "./types";

export type NoteHint = { key: string; note: string; category: string };
export type Repeat = { category: string; note: string; amount: number; accountId: string | null };
export type TypeHints = {
  /** Categorías usadas, de la más frecuente a la menos. */
  categories: string[];
  /** Movimientos que se repiten, con los datos de la última vez. */
  repeats: Repeat[];
  notes: NoteHint[];
};
export type EntryHints = Record<TxType, TypeHints>;

const MAX_REPEATS = 4;
const MAX_NOTES = 40;

function hintsFor(txs: Transaction[]): TypeHints {
  const byCategory = new Map<string, number>();
  const byNote = new Map<string, NoteHint>();
  const byRepeat = new Map<string, { count: number; repeat: Repeat }>();
  for (const tx of txs) {
    byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + 1);
    const note = tx.note?.trim();
    if (!note) continue;
    const key = normalizeText(note);
    if (!byNote.has(key)) byNote.set(key, { key, note, category: tx.category });
    // Repetir usa pesos de hoy: una compra en dólares se registra con su propia tasa.
    if (tx.usd_amount != null) continue;
    const seen = byRepeat.get(`${tx.category}|${key}`);
    if (seen) seen.count++;
    else byRepeat.set(`${tx.category}|${key}`, { count: 1, repeat: { category: tx.category, note, amount: tx.amount, accountId: tx.account_id } });
  }
  return {
    categories: [...byCategory].sort((a, b) => b[1] - a[1]).map(([category]) => category),
    repeats: [...byRepeat.values()]
      .filter((r) => r.count > 1)
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX_REPEATS)
      .map((r) => r.repeat),
    notes: [...byNote.values()].slice(0, MAX_NOTES),
  };
}

/** Sugerencias para registrar rápido, a partir del historial (el más reciente primero). */
export function entryHints(history: Transaction[]): EntryHints {
  return {
    expense: hintsFor(history.filter((tx) => tx.type === "expense")),
    income: hintsFor(history.filter((tx) => tx.type === "income")),
  };
}

/** Categoría usada la última vez con esa nota (o con una nota que empieza igual). */
export function categoryForNote(notes: NoteHint[], note: string): string | null {
  const text = normalizeText(note);
  if (text.length < 3) return null;
  const hit = notes.find((n) => n.key === text) ?? notes.find((n) => n.key.length >= 3 && text.startsWith(`${n.key} `));
  return hit?.category ?? null;
}
