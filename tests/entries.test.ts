import assert from "node:assert/strict";
import { test } from "node:test";
import { entriesToCsv } from "@/lib/csv";
import { categoryForNote, entryHints } from "@/lib/entry-hints";
import { isSearching, matchEntries, periodRange, readFilters } from "@/lib/entry-search";
import type { Entry, Transaction } from "@/lib/types";

const tx = (over: Partial<Transaction>): Transaction => ({
  id: "1", type: "expense", account_id: "a", amount: 10, usd_amount: null, category: "food", note: null, occurred_on: "2026-12-01", created_at: "2026-12-01T10:00:00Z", ...over,
});
const asEntry = (t: Transaction): Entry => ({ kind: "tx", ...t });
const transfer: Entry = {
  kind: "transfer", id: "t", from_account_id: "a", to_account_id: "b", amount: 50, usd_amount: null, occurred_on: "2026-12-02", note: null, created_at: "2026-12-02T10:00:00Z",
};
const names = { account: (id: string | null) => ({ a: "Nu", b: "Nu › Viaje" })[id ?? ""] ?? "", category: (_: string, key: string) => (key === "food" ? "Comida fuera" : key) };

test("hints: most used categories first, repeated movements once with the latest values", () => {
  const h = entryHints([
    tx({ note: "Almuerzo", amount: 20 }),
    tx({ note: "almuerzo ", amount: 18 }),
    tx({ note: "Bus", category: "transport", amount: 3 }),
    tx({ note: "Taxi", category: "transport", amount: 9 }),
    tx({ note: "Ruta", category: "transport", amount: 4 }),
    tx({ type: "income", category: "salary", note: "Nómina", amount: 900 }),
  ]);
  assert.deepEqual(h.expense.categories, ["transport", "food"]);
  assert.deepEqual(h.expense.repeats, [{ category: "food", note: "Almuerzo", amount: 20, accountId: "a" }]);
  assert.deepEqual(h.income.categories, ["salary"]);
});

test("hints: note suggests the category last used with it, ignoring case and accents", () => {
  const { notes } = entryHints([tx({ note: "Café Tostao", category: "food" }), tx({ note: "cafe tostao", category: "fun" })]).expense;
  assert.equal(categoryForNote(notes, " CAFE tostao "), "food");
  assert.equal(categoryForNote(notes, "Café Tostao centro"), "food");
  assert.equal(categoryForNote(notes, "ca"), null);
  assert.equal(categoryForNote(notes, "gasolina"), null);
});

test("filters: invalid values are dropped", () => {
  const f = readFilters({ q: "  pan ", cat: "nope", account: "x", period: "zzz", type: "income" });
  assert.deepEqual(f, { q: "pan", type: "income", category: null, accountId: null, period: "month" });
  assert.equal(isSearching(f), true);
  assert.equal(isSearching(readFilters({})), false);
  assert.equal(readFilters({ cat: "food" }).category, "food");
});

test("filters: periods", () => {
  assert.deepEqual(periodRange("month", "2026-02", "2026-12-22"), { start: "2026-02-01", end: "2026-02-28" });
  assert.deepEqual(periodRange("3m", "2026-12", "2026-12-22"), { start: "2026-10-01", end: "2026-12-31" });
  assert.deepEqual(periodRange("year", "2026-12", "2026-12-22"), { start: "2026-01-01", end: "2026-12-31" });
  assert.deepEqual(periodRange("all", "2026-12", "2026-12-22"), {});
});

test("search: matches note, category, account and amount without accents", () => {
  const list = [asEntry(tx({ note: "Panadería", amount: 12500 })), transfer];
  const find = (q: string) => matchEntries(list, readFilters({ q }), names).length;
  assert.equal(find("panaderia"), 1);
  assert.equal(find("comida"), 1);
  assert.equal(find("viaje"), 1);
  assert.equal(find("12.500"), 1);
  assert.equal(find("comida pan"), 1);
  assert.equal(find("nada"), 0);
});

test("search: type and category filters", () => {
  const list = [asEntry(tx({})), asEntry(tx({ type: "income", category: "salary" })), transfer];
  assert.equal(matchEntries(list, readFilters({ type: "transfer" }), names).length, 1);
  assert.equal(matchEntries(list, readFilters({ type: "expense" }), names).length, 1);
  assert.equal(matchEntries(list, readFilters({ cat: "food" }), names).length, 1);
  // "other" exists for both expenses and incomes: the type decides.
  const other = [asEntry(tx({ category: "other" })), asEntry(tx({ type: "income", category: "other" }))];
  assert.equal(matchEntries(other, readFilters({ cat: "other", type: "income" }), names).length, 1);
});

test("csv: signs, decimal comma, quoting and formula guard", () => {
  const head = { date: "Fecha", type: "Tipo", category: "Categoría", account: "Cuenta", toAccount: "Entra a", amount: "Monto", currency: "Moneda", note: "Nota", usd: "Dólares" };
  const csv = entriesToCsv(
    [asEntry(tx({ amount: 12.5, note: 'pan; "integral"' })), asEntry(tx({ type: "income", category: "salary", note: "=1+1" })), transfer],
    { locale: "es", currency: "COP", head, types: { expense: "Gasto", income: "Ingreso", transfer: "Mover" }, names },
  );
  const lines = csv.split("\r\n");
  assert.equal(lines[0], "\uFEFFFecha;Tipo;Categoría;Cuenta;Entra a;Monto;Moneda;Nota");
  assert.equal(lines[1], '2026-12-01;Gasto;Comida fuera;Nu;;-12,5;COP;"pan; ""integral"""');
  assert.equal(lines[2], "2026-12-01;Ingreso;salary;Nu;;10;COP;'=1+1");
  assert.equal(lines[3], "2026-12-02;Mover;;Nu;Nu › Viaje;50;COP;");
});
