"use client";

import { Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useRef, useCallback, useEffect, useState } from "react";
import { savePayment, saveDebt } from "@/lib/actions/debts";
import { annualRate, monthlyRate, type RatePeriod } from "@/lib/finance";
import { amountToInput, formatMoney, parseAmount } from "@/lib/money";
import type { Debt, DebtDirection } from "@/lib/types";
import { usePrefs } from "./prefs";
import { RadioSegments } from "./segmented";
import { Sheet } from "./sheet";
import { buttonStyles, inputClass } from "./styles";
import { useToast } from "./toast";
import { Field, FormAlert, SubmitButton, useFocusFirstError } from "./ui";

function useSaved(state: { ok?: boolean; message?: string }, onDone: () => void) {
  const t = useTranslations();
  const toast = useToast();
  useEffect(() => {
    if (state.ok) {
      if (state.message) toast(t(state.message));
      onDone();
    }
  }, [state, toast, t, onDone]);
}

/** Botón + diálogo para crear o editar una deuda. */
export function DebtSheetButton({ debt, defaultDirection = "i_owe", className = "" }: { debt?: Debt; defaultDirection?: DebtDirection; className?: string }) {
  const t = useTranslations("debts");
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        className={`${debt ? buttonStyles.secondary : buttonStyles.primary} ${className}`}
        onClick={() => {
          setSession((s) => s + 1);
          setOpen(true);
        }}
      >
        {debt ? <Pencil size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
        {debt ? t("edit") : t("add")}
      </button>
      <Sheet open={open} onClose={close} title={debt ? t("edit") : t("add")}>
        <DebtForm key={session} debt={debt} defaultDirection={defaultDirection} onDone={close} />
      </Sheet>
    </>
  );
}

function DebtForm({ debt, defaultDirection, onDone }: { debt?: Debt; defaultDirection: DebtDirection; onDone: () => void }) {
  const t = useTranslations();
  const { locale } = usePrefs();
  const [direction, setDirection] = useState<DebtDirection>(debt?.direction ?? defaultDirection);
  const [state, formAction] = useActionState(saveDebt, {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.fieldErrors);
  useSaved(state, onDone);
  const err = (k: string) => (state.fieldErrors?.[k] ? t(state.fieldErrors[k]) : undefined);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {debt ? <input type="hidden" name="id" value={debt.id} /> : null}

      <RadioSegments
        name="direction"
        legend={t("debts.direction")}
        showLegend
        value={direction}
        options={(["i_owe", "owed_to_me"] as const).map((k) => ({ value: k, label: t(k === "i_owe" ? "debts.iOwe" : "debts.owedToMe") }))}
        onChange={setDirection}
      />

      <Field label={t(direction === "i_owe" ? "debts.personIOwe" : "debts.personOwed")} error={err("person")}>
        {(p) => (
          <input {...p} name="person" maxLength={80} defaultValue={debt?.person ?? ""} placeholder={t("debts.personPlaceholder")} className={inputClass} autoComplete="off" />
        )}
      </Field>

      <Field label={t("debts.amount")} error={err("amount")}>
        {(p) => (
          <input
            {...p}
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={debt ? amountToInput(debt.amount, locale) : ""}
            placeholder="0"
            className={`${inputClass} num min-h-16 text-[1.75rem]! font-semibold`}
          />
        )}
      </Field>

      <Field label={t("debts.description")}>
        {(p) => (
          <input {...p} name="description" maxLength={200} defaultValue={debt?.description ?? ""} placeholder={t("debts.descriptionPlaceholder")} className={inputClass} />
        )}
      </Field>

      <Field label={t("debts.due")} error={err("due_on")}>
        {(p) => <input {...p} type="date" name="due_on" defaultValue={debt?.due_on ?? ""} className={inputClass} />}
      </Field>

      <InterestFields debt={debt} locale={locale} err={err} />

      {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
      <SubmitButton pendingLabel={t("debts.saving")} className="min-h-[52px] w-full">
        {t("debts.save")}
      </SubmitButton>
    </form>
  );
}

function formatPct(fraction: number, locale: string) {
  return new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }).format(fraction * 100) + " %";
}

/** Tasa (E.A. o mensual) y cuota. Muestra la tasa equivalente mientras se escribe. */
function InterestFields({ debt, locale, err }: { debt?: Debt; locale: string; err: (k: string) => string | undefined }) {
  const t = useTranslations("debts");
  const [period, setPeriod] = useState<RatePeriod>(debt?.rate_period ?? "annual");
  const [rate, setRate] = useState(debt?.interest_rate != null ? String(debt.interest_rate).replace(".", locale === "es" ? "," : ".") : "");
  const n = Number(rate.replace(",", "."));
  const valid = rate.trim() !== "" && Number.isFinite(n) && n > 0;
  const equivalent = valid
    ? period === "annual"
      ? t("equivalentMonthly", { rate: formatPct(monthlyRate(n, "annual"), locale) })
      : t("equivalentAnnual", { rate: formatPct(annualRate(n, "monthly"), locale) })
    : undefined;

  return (
    <fieldset className="flex flex-col gap-5 border-t border-line pt-5">
      <legend className="float-left mb-4 w-full text-[1.25rem] font-bold tracking-[-0.02em]">{t("interestSection")}</legend>
      <Field label={t("rate")} error={err("interest_rate")} hint={equivalent ?? t("rateHint")}>
          {(p) => (
            <div className="relative">
              <input
                {...p}
                name="interest_rate"
                inputMode="decimal"
                autoComplete="off"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder={t("ratePlaceholder")}
                className={`${inputClass} num pr-9 font-semibold`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-soft" aria-hidden>
                %
              </span>
            </div>
          )}
      </Field>
      <RadioSegments
        name="rate_period"
        legend={t("ratePeriod")}
        showLegend
        value={period}
        options={(["annual", "monthly"] as const).map((k) => ({ value: k, label: t(k) }))}
        onChange={setPeriod}
      />
      <Field label={t("payment")} hint={t("paymentHint")} error={err("payment_amount")}>
        {(p) => (
          <input
            {...p}
            name="payment_amount"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={debt?.payment_amount ? amountToInput(debt.payment_amount, locale) : ""}
            placeholder="0"
            className={`${inputClass} num font-semibold`}
          />
        )}
      </Field>
    </fieldset>
  );
}

/** Botón + diálogo para registrar un abono. */
export function PaymentSheetButton({ debt }: { debt: Debt }) {
  const t = useTranslations();
  const { locale, today } = usePrefs();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        className={buttonStyles.primary}
        onClick={() => {
          setSession((s) => s + 1);
          setOpen(true);
        }}
      >
        <Plus size={18} aria-hidden />
        {t("debts.registerPayment")}
      </button>
      <Sheet open={open} onClose={close} title={t("debts.registerPayment")}>
        <PaymentForm key={session} debt={debt} locale={locale} today={today} onDone={close} />
      </Sheet>
    </>
  );
}

function PaymentForm({ debt, locale, today, onDone }: { debt: Debt; locale: string; today: string; onDone: () => void }) {
  const t = useTranslations();
  const { currency } = usePrefs();
  const money = (v: number) => formatMoney(v, locale, currency);
  // Intereses estimados del mes con el saldo pendiente.
  const estimate = debt.interest_rate ? Math.round(debt.remaining * monthlyRate(debt.interest_rate, debt.rate_period)) : 0;
  const suggestedAmount = debt.payment_amount ? Math.min(debt.payment_amount, debt.remaining + estimate) : debt.remaining;
  const [amount, setAmount] = useState(suggestedAmount > 0 ? amountToInput(suggestedAmount, locale) : "");
  const [interest, setInterest] = useState(estimate > 0 ? amountToInput(estimate, locale) : "");
  const parsedAmount = parseAmount(amount, locale) ?? 0;
  const parsedInterest = interest.trim() === "" ? 0 : (parseAmount(interest, locale) ?? 0);
  const [state, formAction] = useActionState(savePayment, {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.fieldErrors);
  useSaved(state, onDone);
  const err = (k: string) => (state.fieldErrors?.[k] ? t(state.fieldErrors[k]) : undefined);
  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="debt_id" value={debt.id} />
      <Field label={t("debts.paymentAmount")} error={err("amount")}>
        {(p) => (
          <input
            {...p}
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className={`${inputClass} num min-h-16 text-[1.75rem]! font-semibold`}
          />
        )}
      </Field>
      {debt.interest_rate ? (
        <Field
          label={t("debts.paymentInterest")}
          error={err("interest")}
          hint={`${t("debts.paymentInterestHint", { amount: money(estimate) })} ${t("debts.toCapital", { amount: money(Math.max(parsedAmount - parsedInterest, 0)) })}`}
        >
          {(p) => (
            <input
              {...p}
              name="interest"
              inputMode="decimal"
              autoComplete="off"
              value={interest}
              onChange={(e) => setInterest(e.target.value)}
              placeholder="0"
              className={`${inputClass} num font-semibold`}
            />
          )}
        </Field>
      ) : null}
      <Field label={t("debts.paymentDate")} error={err("paid_on")}>
        {(p) => <input {...p} type="date" name="paid_on" defaultValue={today} className={inputClass} />}
      </Field>
      <Field label={t("debts.paymentNote")}>
        {(p) => <input {...p} name="note" maxLength={200} className={inputClass} />}
      </Field>
      {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
      <SubmitButton pendingLabel={t("debts.saving")} className="min-h-[52px] w-full">
        {t("debts.savePayment")}
      </SubmitButton>
    </form>
  );
}
