"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { payoffPlan, type RatePeriod } from "@/lib/finance";
import { amountToInput, formatMoney, parseAmount } from "@/lib/money";
import { inputClass } from "./styles";

function addMonths(isoDate: string, months: number) {
  const d = new Date(isoDate + "T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

/** Plan de pagos de una deuda con interés y simulador de cuota. */
export function DebtPlan({
  remaining,
  rate,
  period,
  payment,
  locale,
  currency,
  today,
}: {
  remaining: number;
  rate: number;
  period: RatePeriod;
  payment: number | null;
  locale: string;
  currency: string;
  today: string;
}) {
  const t = useTranslations("debts");
  const money = (v: number) => formatMoney(v, locale, currency);
  const base = payment ? payoffPlan(remaining, rate, period, payment) : null;
  const [trial, setTrial] = useState(payment ? amountToInput(Math.round(payment * 1.2), locale) : "");
  const trialValue = parseAmount(trial, locale);
  const trialPlan = trialValue ? payoffPlan(remaining, rate, period, trialValue) : null;
  const monthFmt = new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  if (!payment || !base) {
    return (
      <p className="rounded-panel border border-dashed border-line px-4 py-5 text-ink-soft">
        {t("noPlan")}
      </p>
    );
  }

  if (base.months === null) {
    return (
      <p role="alert" className="rounded-panel bg-expense-tint px-4 py-4 text-danger">
        {t("planShort", { payment: money(payment), interest: money(base.nextInterest) })}
      </p>
    );
  }

  let whatIf: string | null = null;
  if (trialPlan && trialValue && trialValue !== payment) {
    if (trialPlan.months === null) whatIf = t("whatIfShort");
    else if (trialPlan.months < base.months)
      whatIf = t("whatIfSaves", { months: base.months - trialPlan.months, amount: money(base.totalInterest - trialPlan.totalInterest) });
    else if (trialPlan.months > base.months)
      whatIf = t("whatIfWorse", { months: trialPlan.months - base.months, amount: money(trialPlan.totalInterest - base.totalInterest) });
    else whatIf = t("whatIfSame");
  }
  const better = trialPlan && trialPlan.months !== null && trialPlan.months < base.months;

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line">
        <div className="bg-surface px-4 py-3">
          <dt className="text-sm text-ink-soft">{t("planMonths", { count: base.months })}</dt>
          <dd className="num mt-0.5 text-xl font-bold">{monthFmt.format(addMonths(today, base.months))}</dd>
        </div>
        <div className="bg-surface px-4 py-3">
          <dt className="text-sm text-ink-soft">{t("planNext")}</dt>
          <dd className="num mt-0.5 text-xl font-bold text-expense">{money(base.nextInterest)}</dd>
        </div>
        <div className="bg-surface px-4 py-3">
          <dt className="text-sm text-ink-soft">{t("planInterest")}</dt>
          <dd className="num mt-0.5 text-xl font-bold text-expense">{money(base.totalInterest)}</dd>
        </div>
        <div className="bg-surface px-4 py-3">
          <dt className="text-sm text-ink-soft">{t("planTotal")}</dt>
          <dd className="num mt-0.5 text-xl font-bold">{money(remaining + base.totalInterest)}</dd>
        </div>
      </dl>

      <div className="rounded-panel border border-line bg-surface p-4">
        <p className="font-display text-lg font-bold">{t("whatIf")}</p>
        <label htmlFor="whatif" className="mt-3 block text-sm font-semibold">
          {t("whatIfLabel")}
        </label>
        <input
          id="whatif"
          inputMode="decimal"
          autoComplete="off"
          value={trial}
          onChange={(e) => setTrial(e.target.value)}
          className={`${inputClass} num mt-1.5 text-xl! font-bold`}
          aria-describedby="whatif-result"
        />
        <p id="whatif-result" aria-live="polite" className={`mt-2 text-sm font-semibold ${better ? "text-income" : "text-ink-soft"}`}>
          {whatIf}
        </p>
      </div>
    </div>
  );
}
