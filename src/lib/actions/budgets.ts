"use server";

import { revalidatePath } from "next/cache";
import { isValidCategory } from "@/lib/categories";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { readAmount, readLocale, requireUser, str } from "./helpers";

export async function saveBudget(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const category = str(form, "category", 30);
  const amount = readAmount(form, readLocale(form));
  const fieldErrors: Record<string, string> = {};
  if (!isValidCategory("expense", category)) fieldErrors.category = "errors.category";
  if (amount === null) fieldErrors.amount = "errors.amount";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.from("budgets").upsert({ category, amount }, { onConflict: "user_id,category" });
  if (error) return { error: "errors.save" };
  revalidatePath("/[locale]", "layout");
  return { ok: true, message: "toast.budgetSaved" };
}

export async function deleteBudget(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser();
  const category = str(form, "category", 30);
  if (!isValidCategory("expense", category)) return { error: "errors.generic" };
  const supabase = await createClient();
  const { error } = await supabase.from("budgets").delete().eq("category", category);
  if (error) return { error: "errors.delete" };
  revalidatePath("/[locale]", "layout");
  return { ok: true, message: "toast.budgetDeleted" };
}
