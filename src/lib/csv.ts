import type { EntryNames } from "./entry-search";
import type { Entry, TxType } from "./types";

type Column = "date" | "type" | "category" | "account" | "toAccount" | "amount" | "currency" | "note" | "usd";

type Options = {
  locale: string;
  currency: string;
  head: Record<Column, string>;
  types: Record<TxType | "transfer", string>;
  names: EntryNames;
};

/** CSV que Excel y Google Sheets abren bien: en español usa ";" y coma decimal. */
export function entriesToCsv(entries: Entry[], { locale, currency, head, types, names }: Options): string {
  const sep = locale === "es" ? ";" : ",";
  const number = (v: number) => (locale === "es" ? String(v).replace(".", ",") : String(v));
  const quote = (v: string) => (/[";,\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
  // Un texto que empieza así se ejecutaría como fórmula al abrir el archivo.
  const text = (v: string) => quote(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
  // La columna de dólares sólo aparece si hay alguno.
  const hasUsd = entries.some((e) => e.usd_amount != null);
  const usd = (sign: number, e: Entry) => (hasUsd ? [e.usd_amount == null ? "" : number(sign * e.usd_amount)] : []);
  // Con ";" como separador, la coma decimal no necesita comillas.
  const rows = entries.map((e) =>
    (e.kind === "tx"
      ? [e.occurred_on, text(types[e.type]), text(names.category(e.type, e.category)), text(names.account(e.account_id)), "", number(e.type === "income" ? e.amount : -e.amount), currency, text(e.note ?? ""), ...usd(e.type === "income" ? 1 : -1, e)]
      : [e.occurred_on, text(types.transfer), "", text(names.account(e.from_account_id)), text(names.account(e.to_account_id)), number(e.amount), currency, text(e.note ?? ""), ...usd(1, e)]
    ).join(sep),
  );
  const header = [head.date, head.type, head.category, head.account, head.toAccount, head.amount, head.currency, head.note, ...(hasUsd ? [head.usd] : [])].map(quote).join(sep);
  return "\uFEFF" + [header, ...rows].join("\r\n");
}
