"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useCallback, useEffect, useState } from "react";
import { typedAmount } from "@/lib/amount-input";
import { saveTransfer } from "@/lib/actions/transactions";
import { amountToInput, currencySymbol, parseAmount } from "@/lib/money";
import { formatUsd, usdToCop } from "@/lib/usd";
import { AccountSwatch, orderedAccounts } from "./account-picker";
import { useMoney, usePrefs } from "./prefs";
import { Sheet } from "./sheet";
import { buttonStyles, inputClass } from "./styles";
import { useToast } from "./toast";
import { Field, FormAlert, SubmitButton } from "./ui";

type PayProps = {
  cardId: string;
  statement: number;
  owed: number;
  /** Paga la deuda en dólares: `statement` y `owed` van en dólares. `rate` es la TRM de hoy, si se conoce. */
  usd?: { rate: number | null };
  label?: string;
};

/** Botón + hoja para pagar la tarjeta: cuánto y de dónde sale. Guarda un movimiento entre cuentas. */
export function PayCardButton({ label, ...pay }: PayProps) {
  const t = useTranslations("accounts");
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" className={`${buttonStyles.primary} min-h-[52px] w-full`} onClick={() => setOpen(true)}>
        {label ?? t("cardPay")}
      </button>
      <Sheet open={open} onClose={close} title={label ?? t("cardPay")}>
        <PayForm {...pay} onDone={close} />
      </Sheet>
    </>
  );
}

type Choice = "statement" | "all" | "other";

function PayForm({ cardId, statement, owed, usd, onDone }: Omit<PayProps, "label"> & { onDone: () => void }) {
  const t = useTranslations();
  const toast = useToast();
  const money = useMoney();
  const { accounts, locale, currency, today } = usePrefs();
  const sources = orderedAccounts(accounts).filter((a) => a.kind !== "credit");
  const options = ([
    { key: "statement", label: t("accounts.payStatement"), value: statement },
    { key: "all", label: t("accounts.payAll"), value: owed },
    { key: "other", label: t("accounts.payOther"), value: null },
  ] as { key: Choice; label: string; value: number | null }[]).filter((o) => o.value === null || o.value > 0);
  const [choice, setChoice] = useState<Choice>(options[0].key);
  const [other, setOther] = useState("");
  const chosen = options.find((o) => o.key === choice)?.value ?? parseAmount(other, locale) ?? 0;
  // En dólares, los pesos que salen se calculan con la TRM hasta que la persona escribe los que cobró su banco.
  const [ownPesos, setOwnPesos] = useState<string | null>(null);
  const pesosText = ownPesos ?? (usd?.rate && chosen ? amountToInput(usdToCop(chosen, usd.rate), locale) : "");
  const amount = usd ? (parseAmount(pesosText, locale) ?? 0) : chosen;
  const show = (v: number) => (usd ? formatUsd(v, locale) : money(v));
  const [from, setFrom] = useState(() => (sources.find((a) => a.balance >= amount) ?? sources[0])?.id ?? "");
  const [state, formAction] = useActionState(saveTransfer, {});
  useEffect(() => {
    if (!state.ok) return;
    if (state.message) toast(t(state.message));
    onDone();
  }, [state, toast, t, onDone]);
  const err = (k: string) => (state.fieldErrors?.[k] ? t(state.fieldErrors[k]) : undefined);

  return (
    <form action={formAction} className="flex flex-col" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="to_account_id" value={cardId} />
      <input type="hidden" name="from_account_id" value={from} />
      <input type="hidden" name="occurred_on" value={today} />
      <input type="hidden" name="amount" value={amount ? amountToInput(amount, locale) : ""} />
      {usd ? (
        <>
          <input type="hidden" name="currency" value="usd" />
          <input type="hidden" name="usd_amount" value={chosen ? amountToInput(chosen, locale) : ""} />
        </>
      ) : null}
      <fieldset>
        <legend className="sr-only">{t(usd ? "accounts.usdCovered" : "tx.amount")}</legend>
        {options.map((o) => (
          <label key={o.key} className="flex min-h-[58px] cursor-pointer items-center gap-3 border-b border-line last-of-type:border-0">
            <input type="radio" name="choice" checked={choice === o.key} onChange={() => setChoice(o.key)} className="peer sr-only" />
            <span className="size-6 shrink-0 rounded-full border-[1.5px] border-rail peer-checked:border-[7px] peer-checked:border-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" aria-hidden />
            <span className="flex-1">{o.label}</span>
            {o.value === null ? null : <span className="num font-semibold">{show(o.value)}</span>}
          </label>
        ))}
      </fieldset>
      {choice === "other" ? (
        <Field label={t(usd ? "accounts.usdCovered" : "tx.amount")} error={chosen ? undefined : err(usd ? "usd_amount" : "amount")}>
          {(p) => (
            <input
              {...p}
              autoFocus
              inputMode="decimal"
              autoComplete="off"
              value={other ? (usd ? "US$" : currencySymbol(locale, currency)) + other : ""}
              onChange={(e) => setOther(typedAmount(e.target.value, locale))}
              placeholder={show(0)}
              className={`${inputClass} num font-semibold`}
            />
          )}
        </Field>
      ) : null}
      {usd ? (
        <div className="mt-4">
          <Field label={t("accounts.copPaid")} hint={t(usd.rate ? "accounts.copPaidHint" : "accounts.copPaidEmpty")} error={amount ? undefined : err("amount")}>
            {(p) => (
              <input
                {...p}
                inputMode="decimal"
                autoComplete="off"
                value={pesosText ? currencySymbol(locale, currency) + pesosText : ""}
                onChange={(e) => setOwnPesos(typedAmount(e.target.value, locale))}
                placeholder={money(0)}
                className={`${inputClass} num font-semibold`}
              />
            )}
          </Field>
        </div>
      ) : null}
      <p id="pay-from" className="mt-4 mb-1.5 text-detail text-ink-soft">
        {t("tx.fromAccount")}
      </p>
      <ul aria-labelledby="pay-from" className="mb-3 max-h-60 overflow-y-auto rounded-card bg-cell px-3.5">
        {sources.map((a) => (
          <li key={a.id} className="border-t border-line first:border-0">
            <button type="button" aria-pressed={a.id === from} onClick={() => setFrom(a.id)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-1.5 text-left">
              <AccountSwatch account={a} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{a.name}</span>
                <span className={`num block text-detail ${a.balance < amount ? "text-danger" : "text-ink-soft"}`}>
                  {t(a.balance < amount ? "accounts.notEnough" : "accounts.availableAmount", { amount: money(a.balance) })}
                </span>
              </span>
              {a.id === from ? <Check size={20} strokeWidth={2.4} className="shrink-0 text-primary" aria-hidden /> : null}
            </button>
          </li>
        ))}
      </ul>
      {err("from_account_id") ? <FormAlert tone="error">{err("from_account_id")}</FormAlert> : null}
      {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
      <SubmitButton pendingLabel={t("tx.saving")} className="mt-2 min-h-[52px] w-full">
        {chosen && amount ? t("accounts.payAmount", { amount: show(chosen) }) : t("accounts.cardPay")}
      </SubmitButton>
    </form>
  );
}
