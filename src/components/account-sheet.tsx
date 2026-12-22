"use client";

import { Check, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { createStarterAccounts, saveAccount } from "@/lib/actions/accounts";
import { NOTE_COLORS } from "@/lib/accounts";
import { amountToInput } from "@/lib/money";
import type { Account, AccountKind, NoteColor } from "@/lib/types";
import { usePrefs } from "./prefs";
import { RadioSegments } from "./segmented";
import { Sheet } from "./sheet";
import { buttonStyles, inputClass } from "./styles";
import { useToast } from "./toast";
import { Field, FormAlert, SubmitButton, useFocusFirstError } from "./ui";

function useSaved(state: { ok?: boolean; message?: string }, onDone?: () => void) {
  const t = useTranslations();
  const toast = useToast();
  useEffect(() => {
    if (state.ok) {
      if (state.message) toast(t(state.message));
      onDone?.();
    }
  }, [state, toast, t, onDone]);
}

type Variant = "new" | "pocket" | "edit";

/** Botón + diálogo para crear una cuenta, un bolsillo o editar una cuenta. */
export function AccountSheetButton({
  variant,
  account,
  parentId,
  parentColor,
  label: customLabel,
  primary = false,
  className = "",
}: {
  variant: Variant;
  /** Texto del botón, si no es el de siempre. */
  label?: string;
  primary?: boolean;
  account?: Account;
  parentId?: string;
  parentColor?: NoteColor;
  className?: string;
}) {
  const t = useTranslations("accounts");
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const isPocket = variant === "pocket" || account?.kind === "pocket";
  const label = variant === "edit" ? t(isPocket ? "editPocket" : "edit") : t(variant === "pocket" ? "addPocket" : "add");
  const Icon = variant === "edit" ? Pencil : Plus;
  return (
    <>
      <button
        type="button"
        className={`${primary ? buttonStyles.primary : buttonStyles.secondary} ${className}`}
        onClick={() => {
          setSession((s) => s + 1);
          setOpen(true);
        }}
      >
        {customLabel ? null : <Icon size={18} aria-hidden />}
        {customLabel ?? label}
      </button>
      <Sheet open={open} onClose={close} title={label}>
        <AccountForm key={session} account={account} pocketParent={variant === "pocket" ? parentId : undefined} parentColor={parentColor} onDone={close} />
      </Sheet>
    </>
  );
}

function AccountForm({
  account,
  pocketParent,
  parentColor,
  onDone,
}: {
  account?: Account;
  pocketParent?: string;
  parentColor?: NoteColor;
  onDone: () => void;
}) {
  const t = useTranslations();
  const { locale, currency } = usePrefs();
  const [hasUsd, setHasUsd] = useState(account?.usd_balance != null);
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? (pocketParent ? "pocket" : "bank"));
  const [color, setColor] = useState<NoteColor>(account?.color ?? parentColor ?? "green");
  const [state, formAction] = useActionState(saveAccount, {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.fieldErrors);
  useSaved(state, onDone);
  const err = (k: string) => (state.fieldErrors?.[k] ? t(state.fieldErrors[k]) : undefined);
  const isPocket = kind === "pocket";
  // Al editar se muestra el saldo de hoy (no el inicial): es lo que la persona compara con su banco.
  const initial = account ? (account.kind === "credit" ? Math.abs(account.balance) : account.balance) : null;

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {account ? <input type="hidden" name="id" value={account.id} /> : null}
      <input type="hidden" name="kind" value={kind} />
      {isPocket ? <input type="hidden" name="parent_id" value={account?.parent_id ?? pocketParent ?? ""} /> : null}

      {!isPocket && !account ? (
        <RadioSegments
          name="kind_pick"
          legend={t("accounts.kind")}
          showLegend
          value={kind}
          options={(["bank", "cash", "credit"] as const).map((k) => ({ value: k as AccountKind, label: t(k === "credit" ? "accounts.kindCredit" : `accounts.kinds.${k}`) }))}
          onChange={setKind}
        />
      ) : null}

      <Field label={t("accounts.name")} error={err("name")}>
        {(p) => (
          <input
            {...p}
            name="name"
            maxLength={40}
            autoComplete="off"
            autoFocus={!account}
            defaultValue={account?.name ?? ""}
            placeholder={t(isPocket ? "accounts.pocketPlaceholder" : "accounts.namePlaceholder")}
            className={inputClass}
          />
        )}
      </Field>

      <Field
        label={t(kind === "credit" ? "accounts.initialCredit" : "accounts.initial")}
        hint={t(kind === "credit" ? "accounts.initialCreditHint" : kind === "pocket" ? "accounts.initialPocketHint" : "accounts.initialHint")}
        error={err("initial_balance")}
      >
        {(p) => (
          <input
            {...p}
            name="initial_balance"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={initial !== null ? amountToInput(initial, locale) : ""}
            placeholder="0"
            className={`${inputClass} num min-h-16 text-[1.75rem]! font-semibold`}
          />
        )}
      </Field>

      {kind !== "credit" ? (
        <Field label={t("accounts.rate")} hint={t("accounts.rateHint")} error={err("interest_rate")}>
          {(p) => (
            <div className="relative">
              <input
                {...p}
                name="interest_rate"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={account?.interest_rate != null ? String(account.interest_rate).replace(".", locale === "es" ? "," : ".") : ""}
                placeholder={locale === "es" ? "Ej: 9,5" : "E.g. 9.5"}
                className={`${inputClass} num pr-9 font-semibold`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-soft" aria-hidden>
                %
              </span>
            </div>
          )}
        </Field>
      ) : null}

      {isPocket ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label={t("accounts.goalAmount")} error={err("goal_amount")}>
            {(p) => (
              <input
                {...p}
                name="goal_amount"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={account?.goal_amount != null ? amountToInput(account.goal_amount, locale) : ""}
                placeholder="0"
                className={`${inputClass} num font-semibold`}
              />
            )}
          </Field>
          <Field label={t("accounts.goalDate")} error={err("goal_date")}>
            {(p) => <input {...p} type="date" name="goal_date" defaultValue={account?.goal_date ?? ""} className={inputClass} />}
          </Field>
        </div>
      ) : null}

      {/* La TRM es pesos por dólar: con otra moneda principal no aplica. */}
      {kind === "credit" && (currency === "COP" || hasUsd) ? (
        <div className="flex flex-col gap-4 rounded-cell bg-cell p-4">
          {hasUsd ? <input type="hidden" name="has_usd" value="on" /> : null}
          <button type="button" role="switch" aria-checked={hasUsd} onClick={() => setHasUsd((v) => !v)} className="flex min-h-11 cursor-pointer items-center gap-3 text-left">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t("accounts.usdToggle")}</span>
              <span className="block text-detail text-ink-soft">{t("accounts.usdToggleHint")}</span>
            </span>
            <span className={`flex h-8 w-[52px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-150 ${hasUsd ? "bg-primary" : "bg-rail"}`} aria-hidden>
              <span className={`size-[26px] rounded-full bg-white shadow-knob transition-transform duration-150 ${hasUsd ? "translate-x-5" : ""}`} />
            </span>
          </button>
          {hasUsd ? (
            <Field label={t("accounts.usdInitial")} error={err("usd_balance")}>
              {(p) => (
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-soft" aria-hidden>
                    US$
                  </span>
                  <input
                    {...p}
                    name="usd_balance"
                    inputMode="decimal"
                    autoComplete="off"
                    defaultValue={account?.usd_balance != null ? amountToInput(Math.abs(account.usd_balance), locale) : ""}
                    placeholder="0"
                    className={`${inputClass} num pl-13 font-semibold`}
                  />
                </div>
              )}
            </Field>
          ) : err("usd_balance") ? (
            <FormAlert tone="error">{err("usd_balance")}</FormAlert>
          ) : null}
        </div>
      ) : null}

      {kind === "credit" ? (
        <>
          <Field label={t("accounts.creditLimit")} error={err("credit_limit")}>
            {(p) => (
              <input
                {...p}
                name="credit_limit"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={account?.credit_limit != null ? amountToInput(account.credit_limit, locale) : ""}
                placeholder="0"
                className={`${inputClass} num font-semibold`}
              />
            )}
          </Field>
          <div>
            <div className="grid grid-cols-2 gap-5">
              {(["statement_day", "payment_day"] as const).map((name) => (
                <Field key={name} label={t(name === "statement_day" ? "accounts.statementDay" : "accounts.paymentDay")} error={err(name)}>
                  {(p) => (
                    <input
                      {...p}
                      name={name}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={2}
                      defaultValue={account?.[name] ?? ""}
                      placeholder={name === "statement_day" ? "15" : "5"}
                      className={`${inputClass} num font-semibold`}
                    />
                  )}
                </Field>
              ))}
            </div>
            <p className="mt-2 text-detail text-ink-soft">{t("accounts.dayHint")}</p>
          </div>
        </>
      ) : null}

      <fieldset>
        <legend className="mb-2 font-semibold">{t("accounts.color")}</legend>
        <div className="flex flex-wrap gap-3">
          {NOTE_COLORS.map((c) => (
            <label
              key={c}
              className={`card-${c} surface-card relative flex h-11 w-[58px] cursor-pointer items-center justify-center rounded-xl has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary ${
                color === c ? "outline-2 outline-offset-2 outline-ink" : ""
              }`}
            >
              <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} className="sr-only" />
              <span className="sr-only">{t(`accounts.colors.${c}`)}</span>
              {color === c ? <Check size={18} strokeWidth={2.5} aria-hidden /> : null}
            </label>
          ))}
        </div>
      </fieldset>

      {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
      <SubmitButton pendingLabel={t("accounts.saving")} className="min-h-[52px] w-full">
        {t("accounts.save")}
      </SubmitButton>
    </form>
  );
}

const STARTERS = [
  { key: "bancolombia", label: "starterBancolombia", color: "gold" },
  { key: "nu", label: "starterNu", color: "purple" },
  { key: "cash", label: "starterCash", color: "green" },
  { key: "credit", label: "starterCredit", color: "slate" },
] as const;

/** Bienvenida: crea de una vez las cuentas más comunes. */
export function StarterAccounts() {
  const t = useTranslations();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(STARTERS.map((s) => s.key)));
  const [state, formAction] = useActionState(createStarterAccounts, {});
  useSaved(state);

  if (state.ok) return <FormAlert tone="success">{t("accounts.setBalances")}</FormAlert>;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="cash_name" value={t("accounts.starterCash")} />
      <input type="hidden" name="credit_name" value={t("accounts.starterCredit")} />
      <fieldset>
        <legend className="sr-only">{t("accounts.emptyTitle")}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STARTERS.map((s) => {
            const on = picked.has(s.key);
            return (
              <label
                key={s.key}
                className={`card-${s.color} flex min-h-14 cursor-pointer items-center gap-2.5 rounded-2xl px-3 text-support font-semibold transition-colors duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                  on ? "surface-card" : "bg-bg text-ink inset-ring inset-ring-rail"
                }`}
              >
                <input
                  type="checkbox"
                  name="starter"
                  value={s.key}
                  checked={on}
                  onChange={() =>
                    setPicked((prev) => {
                      const next = new Set(prev);
                      if (next.has(s.key)) next.delete(s.key);
                      else next.add(s.key);
                      return next;
                    })
                  }
                  className="sr-only"
                />
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-md border-[1.5px] ${on ? "border-white bg-white text-black" : "border-rail"}`} aria-hidden>
                  {on ? <Check size={14} strokeWidth={3} /> : null}
                </span>
                {t(`accounts.${s.label}`)}
              </label>
            );
          })}
        </div>
      </fieldset>
      {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
      <SubmitButton pendingLabel={t("accounts.creating")} className="w-full sm:w-fit">
        {t("accounts.createStarters")}
      </SubmitButton>
    </form>
  );
}
