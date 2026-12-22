import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Budget } from "./budgets";
import { DEFAULT_TZ, monthRange, todayIn } from "./dates";
import { entryHints, type EntryHints } from "./entry-hints";
import { DEFAULT_CURRENCY, isCurrency, type Currency } from "./money";
import { createClient, getUser } from "./supabase/server";
import { getTodayRate } from "./trm";
import type { Account, Debt, DebtPayment, Entry, Transaction, Transfer } from "./types";
import { fullBalance, missingRate } from "./usd";

/** Fecha de hoy según la zona horaria guardada. No espera a Supabase: sirve para pedir los datos del mes de una vez. */
export const getToday = cache(async () => todayIn((await cookies()).get("tz")?.value || DEFAULT_TZ));

export const getPrefs = cache(async (): Promise<{ currency: Currency; timeZone: string; today: string; email: string }> => {
  const [user, cookieStore] = await Promise.all([getUser(), cookies()]);
  const meta = user?.user_metadata ?? {};
  const timeZone = cookieStore.get("tz")?.value || DEFAULT_TZ;
  return {
    currency: isCurrency(meta.currency) ? meta.currency : DEFAULT_CURRENCY,
    timeZone,
    today: todayIn(timeZone),
    email: user?.email ?? "",
  };
});

const toTx = (row: Record<string, unknown>): Transaction => ({
  ...(row as Transaction),
  amount: Number(row.amount),
  usd_amount: row.usd_amount == null ? null : Number(row.usd_amount),
});

/** Total de todas las cuentas en pesos. `missingRate`: hay dólares, pero no se pudo consultar la tasa y no están en el total. */
export async function getTotals(): Promise<{ balance: number; missingRate: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("balance_totals")
    .single<{ income: number; expense: number; initial: number; usd: number }>();
  if (error) throw new Error(error.message);
  const income = Number(data?.income ?? 0);
  const expense = Number(data?.expense ?? 0);
  const initial = Number(data?.initial ?? 0);
  const usd = Number(data?.usd ?? 0);
  const total = { balance: initial + income - expense, usd_balance: usd, usd_rate: usd ? await getTodayRate(await getToday()) : null };
  return { balance: fullBalance(total), missingRate: missingRate(total) };
}

/** Cuentas (incluye archivadas) con su saldo actual, deduplicado por petición. */
export const getAccounts = cache(async (): Promise<Account[]> => {
  const supabase = await createClient();
  const [accRes, balRes] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, name, kind, parent_id, color, initial_balance, archived, interest_rate, goal_amount, goal_date, credit_limit, statement_day, payment_day")
      .order("created_at", { ascending: true }),
    supabase.rpc("account_balances"),
  ]);
  if (accRes.error) throw new Error(accRes.error.message);
  if (balRes.error) throw new Error(balRes.error.message);
  const balances = new Map(
    ((balRes.data ?? []) as { account_id: string; balance: number; usd_balance: number | null }[]).map((b) => [b.account_id, b] as const),
  );
  const rate = [...balances.values()].some((b) => b.usd_balance !== null) ? await getTodayRate(await getToday()) : null;
  return (accRes.data ?? []).map((a) => ({
    ...(a as Omit<Account, "balance" | "usd_balance" | "usd_rate">),
    initial_balance: Number(a.initial_balance),
    interest_rate: a.interest_rate === null ? null : Number(a.interest_rate),
    goal_amount: a.goal_amount === null ? null : Number(a.goal_amount),
    credit_limit: a.credit_limit === null ? null : Number(a.credit_limit),
    balance: Number(balances.get(a.id)?.balance ?? a.initial_balance),
    usd_balance: balances.get(a.id)?.usd_balance == null ? null : Number(balances.get(a.id)?.usd_balance),
    usd_rate: rate,
  }));
});

const toTransfer = (row: Record<string, unknown>): Transfer => ({
  ...(row as Transfer),
  amount: Number(row.amount),
  usd_amount: row.usd_amount == null ? null : Number(row.usd_amount),
});

function sortEntries(entries: Entry[]) {
  return entries.sort((a, b) =>
    a.occurred_on === b.occurred_on ? b.created_at.localeCompare(a.created_at) : b.occurred_on.localeCompare(a.occurred_on),
  );
}

type Page = PromiseLike<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;

/** Supabase entrega máximo 1000 filas por consulta: pide páginas hasta terminar. */
async function fetchAll(page: (from: number, to: number) => Page) {
  const SIZE = 1000;
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += SIZE) {
    const { data, error } = await page(from, from + SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < SIZE) return rows;
  }
}

const TX_COLUMNS = "id, type, account_id, amount, usd_amount, category, note, occurred_on, created_at";

/** Gastos, ingresos y movimientos entre cuentas. Sin fechas, trae todo el historial. */
export async function getEntries({ start, end, accountId }: { start?: string; end?: string; accountId?: string }): Promise<Entry[]> {
  const supabase = await createClient();
  const [txs, transfers] = await Promise.all([
    fetchAll((from, to) => {
      let q = supabase.from("transactions").select(TX_COLUMNS);
      if (start) q = q.gte("occurred_on", start);
      if (end) q = q.lte("occurred_on", end);
      if (accountId) q = q.eq("account_id", accountId);
      return q.order("occurred_on", { ascending: false }).order("id").range(from, to);
    }),
    fetchAll((from, to) => {
      let q = supabase.from("transfers").select("id, from_account_id, to_account_id, amount, usd_amount, occurred_on, note, created_at");
      if (start) q = q.gte("occurred_on", start);
      if (end) q = q.lte("occurred_on", end);
      if (accountId) q = q.or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`);
      return q.order("occurred_on", { ascending: false }).order("id").range(from, to);
    }),
  ]);
  return sortEntries([
    ...txs.map((r) => ({ kind: "tx" as const, ...toTx(r) })),
    ...transfers.map((r) => ({ kind: "transfer" as const, ...toTransfer(r) })),
  ]);
}

/** Lo mismo, de un mes (opcionalmente de una cuenta). */
export function getMonthEntries(month: string, accountId?: string): Promise<Entry[]> {
  const { start, end } = monthRange(month);
  return getEntries({ start, end, accountId });
}

/** Sugerencias para registrar rápido, según los últimos 300 gastos e ingresos. */
export async function getEntryHints(): Promise<EntryHints> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(TX_COLUMNS)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);
  // Son una ayuda: si fallan, el formulario funciona igual sin ellas.
  return entryHints(error ? [] : (data ?? []).map(toTx));
}

export async function getBudgets(): Promise<Budget[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").select("category, amount");
  if (error) throw new Error(error.message);
  return (data ?? []).map((b) => ({ category: b.category as string, amount: Number(b.amount) }));
}

/** ¿La cuenta (o sus bolsillos) tiene movimientos? Decide si se puede eliminar o sólo archivar. */
export async function accountHasEntries(ids: string[]): Promise<boolean> {
  const supabase = await createClient();
  const list = ids.join(",");
  const [tx, tr] = await Promise.all([
    supabase.from("transactions").select("id", { count: "exact", head: true }).in("account_id", ids),
    supabase
      .from("transfers")
      .select("id", { count: "exact", head: true })
      .or(`from_account_id.in.(${list}),to_account_id.in.(${list})`),
  ]);
  return (tx.count ?? 0) + (tr.count ?? 0) > 0;
}

type DebtRow = Omit<Debt, "paid" | "remaining" | "interestPaid"> & { debt_payments: { amount: number; interest: number }[] };

function toDebt(row: DebtRow): Debt {
  const amount = Number(row.amount);
  let paid = 0;
  let interestPaid = 0;
  for (const p of row.debt_payments) {
    interestPaid += Number(p.interest ?? 0);
    paid += Number(p.amount) - Number(p.interest ?? 0);
  }
  return {
    id: row.id,
    direction: row.direction,
    person: row.person,
    description: row.description,
    amount,
    due_on: row.due_on,
    created_at: row.created_at,
    interest_rate: row.interest_rate === null ? null : Number(row.interest_rate),
    rate_period: row.rate_period ?? "annual",
    payment_amount: row.payment_amount === null ? null : Number(row.payment_amount),
    paid,
    interestPaid,
    remaining: Math.max(amount - paid, 0),
  };
}

export async function getDebts(): Promise<Debt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debts")
    .select("id, direction, person, description, amount, due_on, created_at, interest_rate, rate_period, payment_amount, debt_payments(amount, interest)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as DebtRow[] | null ?? []).map(toDebt);
}

export async function getDebt(id: string): Promise<{ debt: Debt; payments: DebtPayment[] } | null> {
  const supabase = await createClient();
  const [debtRes, payRes] = await Promise.all([
    supabase
      .from("debts")
      .select("id, direction, person, description, amount, due_on, created_at, interest_rate, rate_period, payment_amount, debt_payments(amount, interest)")
      .eq("id", id)
      .maybeSingle<DebtRow>(),
    supabase
      .from("debt_payments")
      .select("id, debt_id, amount, interest, paid_on, note")
      .eq("debt_id", id)
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (debtRes.error) throw new Error(debtRes.error.message);
  if (payRes.error) throw new Error(payRes.error.message);
  if (!debtRes.data) return null;
  return {
    debt: toDebt(debtRes.data),
    payments: (payRes.data ?? []).map((p) => ({ ...p, amount: Number(p.amount), interest: Number(p.interest ?? 0) }) as DebtPayment),
  };
}

/** Promedios de los últimos meses completos (sin contar el actual) para el panel "¿Qué tal voy?". */
export async function getMonthlyAverages(today: string, months = 3): Promise<{ income: number; expense: number; months: number }> {
  const supabase = await createClient();
  const end = new Date(today.slice(0, 7) + "-01T12:00:00Z");
  const start = new Date(end);
  start.setUTCMonth(start.getUTCMonth() - months);
  const { data, error } = await supabase
    .from("transactions")
    .select("type, amount, occurred_on")
    .gte("occurred_on", start.toISOString().slice(0, 10))
    .lt("occurred_on", end.toISOString().slice(0, 10));
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  let income = 0;
  let expense = 0;
  const seen = new Set<string>();
  for (const r of rows) {
    seen.add((r.occurred_on as string).slice(0, 7));
    if (r.type === "income") income += Number(r.amount);
    else expense += Number(r.amount);
  }
  const n = Math.max(seen.size, 1);
  return { income: income / n, expense: expense / n, months: seen.size };
}

/** ¿La tarjeta tiene compras o pagos en dólares? Si los tiene, no se puede dejar sólo en pesos. */
export async function accountHasUsd(id: string): Promise<boolean> {
  const supabase = await createClient();
  const [tx, tr] = await Promise.all([
    supabase.from("transactions").select("id").eq("account_id", id).not("usd_amount", "is", null).limit(1),
    supabase.from("transfers").select("id").eq("to_account_id", id).not("usd_amount", "is", null).limit(1),
  ]);
  if (tx.error || tr.error) return true;
  return Boolean(tx.data?.length || tr.data?.length);
}
