"use client";

import { useTranslations } from "next-intl";
import { useActionState, useCallback, useEffect, useState } from "react";
import { deleteBudget, saveBudget } from "@/lib/actions/budgets";
import { amountToInput } from "@/lib/money";
import { ConfirmDelete } from "./confirm-delete";
import { BigAmount, Keypad } from "./keypad";
import { useMoney, usePrefs } from "./prefs";
import { Sheet } from "./sheet";
import { buttonStyles, textLink } from "./styles";
import { useToast } from "./toast";
import { FormAlert, SubmitButton } from "./ui";

/** Botón + hoja para poner, cambiar o quitar el límite de una categoría. */
export function BudgetSheetButton({ category, limit = null, spent, link = false }: { category: string; limit?: number | null; spent: number; link?: boolean }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const name = t(`categories.expense.${category}`);
  return (
    <>
      <button
        type="button"
        aria-label={t(limit === null ? "budgets.setFor" : "budgets.editFor", { category: name })}
        onClick={() => setOpen(true)}
        className={link ? `${textLink} cursor-pointer font-semibold!` : `${buttonStyles.secondary} min-h-[52px] w-full`}
      >
        {t(limit === null ? "budgets.set" : "budgets.edit")}
      </button>
      <Sheet open={open} onClose={close} title={t("budgets.limitOf", { category: name })}>
        <BudgetForm category={category} limit={limit} spent={spent} onDone={close} />
      </Sheet>
    </>
  );
}

function BudgetForm({ category, limit, spent, onDone }: { category: string; limit: number | null; spent: number; onDone: () => void }) {
  const t = useTranslations();
  const toast = useToast();
  const money = useMoney();
  const { locale } = usePrefs();
  const [state, formAction] = useActionState(saveBudget, {});
  const [amount, setAmount] = useState(limit === null ? "" : amountToInput(limit, locale));
  const [dirtyFor, setDirtyFor] = useState<unknown>(null);
  useEffect(() => {
    if (!state.ok) return;
    if (state.message) toast(t(state.message));
    onDone();
  }, [state, toast, t, onDone]);
  const change = (v: string) => {
    setAmount(v);
    setDirtyFor(state);
  };

  return (
    <div className="flex flex-col gap-2">
      <form action={formAction} className="flex flex-col gap-2" noValidate>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="category" value={category} />
        <div className="pt-1 pb-4 text-center">
          <BigAmount label={t("budgets.limit")} value={amount} onChange={change} error={state.fieldErrors?.amount && dirtyFor !== state ? t(state.fieldErrors.amount) : undefined} />
          <p className="mt-1.5 text-ink-soft">{t("budgets.soFar", { amount: money(spent) })}</p>
        </div>
        <Keypad value={amount} onChange={change} />
        {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
        <SubmitButton pendingLabel={t("tx.saving")} className="min-h-[52px] w-full">
          {t("budgets.save")}
        </SubmitButton>
      </form>
      {limit !== null ? (
        <ConfirmDelete
          action={deleteBudget}
          fields={{ category }}
          label={t("budgets.remove")}
          question={t("budgets.confirmRemove")}
          confirmLabel={t("budgets.remove")}
          triggerClassName="min-h-[46px] w-full cursor-pointer rounded-full font-semibold text-danger hover:bg-cell"
          onDone={onDone}
        />
      ) : null}
    </div>
  );
}
