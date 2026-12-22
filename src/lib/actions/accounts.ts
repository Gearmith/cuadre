"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isKind, isNoteColor } from "@/lib/accounts";
import { accountHasEntries, accountHasUsd } from "@/lib/data";
import { parseAmount, parseSignedAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { isUuid, readDate, readLocale, readPercent, requireUser, str } from "./helpers";

/** Día del mes (1 a 31). Vacío = null; inválido = NaN. */
function readDay(form: FormData, key: string): number | null {
  const raw = str(form, key, 2);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : NaN;
}

export async function saveAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const locale = readLocale(form);
  const id = str(form, "id", 36);
  const name = str(form, "name", 40);
  const kind = str(form, "kind", 10);
  const color = str(form, "color", 10);
  const parentId = str(form, "parent_id", 36) || null;
  const rawInitial = str(form, "initial_balance", 32);
  const initial = rawInitial ? parseSignedAmount(rawInitial, locale) : 0;
  const interestRate = readPercent(form, "interest_rate", 100);

  const fieldErrors: Record<string, string> = {};
  if (Number.isNaN(interestRate)) fieldErrors.interest_rate = "errors.rate";
  if (!name) fieldErrors.name = "errors.accountName";
  if (!isKind(kind)) return { error: "errors.generic" };
  if (!isNoteColor(color)) return { error: "errors.generic" };
  if (kind === "pocket" && (!parentId || !isUuid(parentId))) fieldErrors.parent_id = "errors.parent";
  if (initial === null) fieldErrors.initial_balance = "errors.initialBalance";
  if (id && !isUuid(id)) return { error: "errors.generic" };

  const optionalAmount = (key: string) => {
    const raw = str(form, key, 32);
    const value = raw ? parseAmount(raw, locale) : null;
    if (raw && value === null) fieldErrors[key] = "errors.amount";
    return value;
  };
  const extras = { goal_amount: null, goal_date: null, credit_limit: null, statement_day: null, payment_day: null, usd_initial_balance: null } as Record<string, string | number | null>;
  if (kind === "pocket") {
    extras.goal_amount = optionalAmount("goal_amount");
    if (str(form, "goal_date", 10)) {
      extras.goal_date = readDate(form, "goal_date");
      if (!extras.goal_date) fieldErrors.goal_date = "errors.date";
      else if (!str(form, "goal_amount", 32)) fieldErrors.goal_amount = "errors.goalAmount";
    }
  }
  const hasUsd = kind === "credit" && str(form, "has_usd", 3) === "on";
  const rawUsd = str(form, "usd_balance", 32);
  const usdOwed = rawUsd ? parseSignedAmount(rawUsd, locale) : 0;
  if (hasUsd && usdOwed === null) fieldErrors.usd_balance = "errors.initialBalance";
  if (kind === "credit") {
    extras.credit_limit = optionalAmount("credit_limit");
    const statementDay = readDay(form, "statement_day");
    const paymentDay = readDay(form, "payment_day");
    if (Number.isNaN(statementDay) || (statementDay === null && paymentDay !== null)) fieldErrors.statement_day = "errors.day";
    if (Number.isNaN(paymentDay) || (paymentDay === null && statementDay !== null)) fieldErrors.payment_day = "errors.day";
    extras.statement_day = statementDay;
    extras.payment_day = paymentDay;
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const supabase = await createClient();

  // Lo que la persona escribe es el saldo de HOY. El saldo inicial se ajusta para que,
  // sumando los movimientos ya registrados, el resultado sea exactamente ese.
  const desired = kind === "credit" ? -Math.abs(initial ?? 0) : (initial ?? 0);
  let initialBalance = desired;
  if (hasUsd) extras.usd_initial_balance = -Math.abs(usdOwed ?? 0);
  if (id) {
    const [{ data: current, error: curErr }, { data: balances, error: balErr }] = await Promise.all([
      supabase.from("accounts").select("initial_balance, usd_initial_balance").eq("id", id).single(),
      supabase.rpc("account_balances"),
    ]);
    if (curErr || balErr || !current) return { error: "errors.save" };
    const row = (balances as { account_id: string; balance: number; usd_balance: number | null }[] | null)?.find((b) => b.account_id === id);
    const movements = row ? Number(row.balance) - Number(current.initial_balance) : 0;
    initialBalance = Math.round((desired - movements) * 100) / 100;
    if (current.usd_initial_balance !== null) {
      if (!hasUsd && (await accountHasUsd(id))) return { fieldErrors: { usd_balance: "errors.usdInUse" } };
      const usdMovements = Number(row?.usd_balance ?? 0) - Number(current.usd_initial_balance);
      if (hasUsd) extras.usd_initial_balance = Math.round((Number(extras.usd_initial_balance) - usdMovements) * 100) / 100;
    }
  }

  const values = {
    name,
    kind,
    color,
    parent_id: kind === "pocket" ? parentId : null,
    // En una tarjeta de crédito la persona escribe lo que debe; se guarda en negativo.
    initial_balance: initialBalance,
    interest_rate: kind === "credit" ? null : interestRate,
    ...extras,
  };
  const { error } = id
    ? await supabase.from("accounts").update(values).eq("id", id)
    : await supabase.from("accounts").insert(values);
  if (error) return { error: "errors.save" };
  revalidatePath("/[locale]", "layout");
  return { ok: true, message: id ? "toast.accountUpdated" : "toast.accountSaved" };
}

/** Crea varias cuentas de una vez desde los atajos de bienvenida. */
export async function createStarterAccounts(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const picks = form.getAll("starter").filter((v): v is string => typeof v === "string");
  const STARTERS: Record<string, { name: string; kind: string; color: string }> = {
    bancolombia: { name: "Bancolombia", kind: "bank", color: "gold" },
    nu: { name: "Nu", kind: "bank", color: "purple" },
    cash: { name: str(form, "cash_name", 40) || "Efectivo", kind: "cash", color: "green" },
    credit: { name: str(form, "credit_name", 40) || "Tarjeta de crédito", kind: "credit", color: "slate" },
  };
  const rows = picks.filter((p) => p in STARTERS).map((p) => STARTERS[p]);
  if (!rows.length) return { error: "errors.pickAccount" };
  const supabase = await createClient();
  const { error } = await supabase.from("accounts").insert(rows);
  if (error) return { error: "errors.save" };
  revalidatePath("/[locale]", "layout");
  return { ok: true, message: "toast.accountsCreated" };
}

export async function archiveAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const id = str(form, "id", 36);
  const archived = str(form, "archived", 5) === "true";
  if (!isUuid(id)) return { error: "errors.generic" };
  const supabase = await createClient();
  const { error } = await supabase.from("accounts").update({ archived }).or(`id.eq.${id},parent_id.eq.${id}`);
  if (error) return { error: "errors.save" };
  revalidatePath("/[locale]", "layout");
  return { ok: true, message: archived ? "toast.accountArchived" : "toast.accountRestored" };
}

export async function deleteAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const id = str(form, "id", 36);
  const locale = readLocale(form);
  if (!isUuid(id)) return { error: "errors.generic" };
  const supabase = await createClient();
  const { data: pockets } = await supabase.from("accounts").select("id").eq("parent_id", id);
  const ids = [id, ...(pockets ?? []).map((p) => p.id as string)];
  if (await accountHasEntries(ids)) return { error: "errors.accountInUse" };
  const { error } = await supabase.from("accounts").delete().eq("id", id);
  if (error) return { error: "errors.delete" };
  revalidatePath("/[locale]", "layout");
  redirect(`/${locale}/accounts?deleted=1`);
}
