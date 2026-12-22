"use client";

import { Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { deleteBudget, saveBudget } from "@/lib/actions/budgets";
import { amountToInput } from "@/lib/money";
import { ConfirmDelete } from "./confirm-delete";
import { usePrefs } from "./prefs";
import { Sheet } from "./sheet";
import { buttonStyles, inputClass } from "./styles";
import { useToast } from "./toast";
import { Field, FormAlert, SubmitButton, useFocusFirstError } from "./ui";

/** Botón + diálogo para poner o cambiar el límite. Sin `category`, deja elegir entre `options`. */
export function BudgetSheetButton({ category, limit = null, options = [] }: { category?: string; limit?: number | null; options?: string[] }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const name = category ? t(`categories.expense.${category}`) : "";
  const label = category ? t(limit === null ? "budgets.setFor" : "budgets.editFor", { category: name }) : t("budgets.set");
  const Icon = limit === null ? Plus : Pencil;
  return (
    <>
      {category ? (
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={() => setOpen(true)}
          className="mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center self-center rounded-full text-ink-soft transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
        >
          <Icon size={18} strokeWidth={1.75} aria-hidden />
        </button>
      ) : (
        <button type="button" className={buttonStyles.primary} onClick={() => setOpen(true)}>
          <Plus size={18} strokeWidth={1.75} aria-hidden />
          {label}
        </button>
      )}
      <Sheet open={open} onClose={close} title={label}>
        <BudgetForm category={category} limit={limit} options={options} onDone={close} />
      </Sheet>
    </>
  );
}

function BudgetForm({ category, limit, options, onDone }: { category?: string; limit: number | null; options: string[]; onDone: () => void }) {
  const t = useTranslations();
  const toast = useToast();
  const { locale } = usePrefs();
  const [state, formAction] = useActionState(saveBudget, {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.fieldErrors);
  useEffect(() => {
    if (!state.ok) return;
    if (state.message) toast(t(state.message));
    onDone();
  }, [state, toast, t, onDone]);
  const [picked, setPicked] = useState(category ?? options[0] ?? "");
  const [amount, setAmount] = useState(limit === null ? "" : amountToInput(limit, locale));
  const err = (k: string) => (state.fieldErrors?.[k] ? t(state.fieldErrors[k]) : undefined);

  return (
    <div className="flex flex-col gap-5">
      <form ref={formRef} action={formAction} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="locale" value={locale} />
        {category ? (
          <input type="hidden" name="category" value={category} />
        ) : (
          <Field label={t("tx.category")} error={err("category")}>
            {(p) => (
              <select {...p} name="category" value={picked} onChange={(e) => setPicked(e.target.value)} className={inputClass}>
                {options.map((key) => (
                  <option key={key} value={key}>
                    {t(`categories.expense.${key}`)}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label={t("budgets.limit")} hint={t("budgets.limitHint")} error={err("amount")}>
          {(p) => (
            <input
              {...p}
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              data-autofocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className={`${inputClass} num min-h-16 text-4xl! font-bold`}
            />
          )}
        </Field>
        {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
        <SubmitButton pendingLabel={t("tx.saving")} className="w-full">
          {t("budgets.save")}
        </SubmitButton>
      </form>
      {category && limit !== null ? (
        <ConfirmDelete action={deleteBudget} fields={{ category }} label={t("budgets.remove")} question={t("budgets.confirmRemove")} confirmLabel={t("budgets.remove")} onDone={onDone} />
      ) : null}
    </div>
  );
}
