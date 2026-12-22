import { isValidCategory } from "./categories";
import { monthRange, shiftMonth } from "./dates";
import { normalizeText } from "./text";
import type { Entry, TxType } from "./types";

export const ENTRY_TYPES = ["all", "expense", "income", "transfer"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];
export const PERIODS = ["month", "3m", "year", "all"] as const;
export type Period = (typeof PERIODS)[number];

export type EntryFilters = { q: string; type: EntryType; category: string | null; accountId: string | null; period: Period };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type Params = Record<string, string | string[] | undefined>;

/** Lee los filtros de la URL e ignora los valores que no existen. */
export function readFilters(params: Params): EntryFilters {
  const get = (key: string) => {
    const v = params[key];
    return typeof v === "string" ? v.trim() : "";
  };
  const type = get("type") as EntryType;
  const period = get("period") as Period;
  const category = get("cat");
  const account = get("account");
  return {
    q: get("q").slice(0, 80),
    type: ENTRY_TYPES.includes(type) ? type : "all",
    category: isValidCategory("expense", category) || isValidCategory("income", category) ? category : null,
    accountId: UUID.test(account) ? account : null,
    period: PERIODS.includes(period) ? period : "month",
  };
}

/** Los filtros como parámetros de URL, sin los valores por defecto. */
export function filterQuery(f: EntryFilters): Record<string, string> {
  return {
    ...(f.q ? { q: f.q } : {}),
    ...(f.type === "all" ? {} : { type: f.type }),
    ...(f.category ? { cat: f.category } : {}),
    ...(f.accountId ? { account: f.accountId } : {}),
    ...(f.period === "month" ? {} : { period: f.period }),
  };
}

/** ¿Hay algo más que el mes y el tipo? */
export function isSearching(f: EntryFilters) {
  return Boolean(f.q || f.category || f.accountId || f.period !== "month");
}

export function periodRange(period: Period, month: string, today: string): { start?: string; end?: string } {
  if (period === "all") return {};
  if (period === "year") return { start: `${today.slice(0, 4)}-01-01`, end: `${today.slice(0, 4)}-12-31` };
  const { start, end } = monthRange(month);
  return { start: period === "3m" ? `${shiftMonth(month, -2)}-01` : start, end };
}

export type EntryNames = { account: (id: string | null) => string; category: (type: TxType, key: string) => string };

export function matchesType(e: Entry, type: EntryType) {
  return type === "all" || type === (e.kind === "tx" ? e.type : "transfer");
}

/** Aplica tipo, categoría, cuenta y texto. Cada palabra debe aparecer en la nota, categoría, cuenta o monto. */
export function matchEntries(entries: Entry[], f: EntryFilters, names: EntryNames): Entry[] {
  const words = normalizeText(f.q).split(" ").filter(Boolean);
  return entries.filter((e) => {
    const isTx = e.kind === "tx";
    if (!matchesType(e, f.type)) return false;
    if (f.category && !(isTx && e.category === f.category)) return false;
    const accountIds = isTx ? [e.account_id] : [e.from_account_id, e.to_account_id];
    if (f.accountId && !accountIds.includes(f.accountId)) return false;
    if (!words.length) return true;
    const text = normalizeText([e.note ?? "", isTx ? names.category(e.type, e.category) : "", ...accountIds.map(names.account)].join(" "));
    const amounts = [e.amount, e.usd_amount ?? e.amount].map((v) => String(v).replace(".", ""));
    return words.every((w) => text.includes(w) || (/^\$?[\d.,]+$/.test(w) && amounts.includes(w.replace(/\D/g, ""))));
  });
}
