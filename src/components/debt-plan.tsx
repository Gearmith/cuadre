"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { formatDay } from "@/lib/dates";
import { payoffBalances, payoffPlan, type RatePeriod } from "@/lib/finance";
import { typedAmount } from "@/lib/amount-input";
import { amountToInput, currencySymbol, formatMoney, parseAmount } from "@/lib/money";
import { SliderField } from "./slider-field";
import { FormAlert } from "./ui";

/** Con más columnas que esto, cada una quedaría demasiado delgada. */
const MAX_BARS = 30;

/** Redondea a una cifra cómoda para el riel (20.000, 500, 5…). */
function stepFor(payment: number) {
  const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, payment))) - 1);
  return Math.max(1, magnitude);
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
  payment: number;
  locale: string;
  currency: string;
  today: string;
}) {
  const t = useTranslations("debts");
  const money = (v: number) => formatMoney(v, locale, currency);
  const base = payoffPlan(remaining, rate, period, payment);
  const [text, setText] = useState(amountToInput(payment, locale));
  const trial = parseAmount(text, locale) ?? 0;
  const plan = payoffPlan(remaining, rate, period, trial);
  const symbol = currencySymbol(locale, currency);

  const baseBars = payoffBalances(remaining, rate, period, payment);
  const trialBars = payoffBalances(remaining, rate, period, trial);
  const months = Math.max(baseBars.length, trialBars.length);
  const every = Math.max(1, Math.ceil(months / MAX_BARS));
  const bars = Array.from({ length: Math.ceil(months / every) }, (_, i) => ({ base: baseBars[i * every] ?? 0, trial: trialBars[i * every] ?? 0 }));

  const endDate = (count: number) => {
    const [y, m] = today.split("-").map(Number);
    const month = new Date(Date.UTC(y, m - 1 + count, 1, 12)).toISOString().slice(0, 7);
    return formatDay(`${month}-01`, locale, { month: "long", year: "numeric" }).toLowerCase().replace(/^\w/, (c) => (locale === "en" ? c.toUpperCase() : c));
  };

  const step = stepFor(payment);
  const min = Math.ceil((base.nextInterest + 1) / step) * step;
  const max = Math.max(Math.ceil((payment * 3) / step) * step, min + step * 10);

  let note: string;
  if (plan.months === null) note = t("planShort", { payment: money(trial), interest: money(plan.nextInterest) });
  else if (base.months === null || trial === payment) note = t("planTry");
  else if (plan.months < base.months) note = t("whatIfSaves", { months: base.months - plan.months, payment: money(payment), amount: money(base.totalInterest - plan.totalInterest) });
  else if (plan.months > base.months) note = t("whatIfWorse", { months: plan.months - base.months, payment: money(payment), amount: money(plan.totalInterest - base.totalInterest) });
  else note = t("whatIfSame");

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
      <div>
        <p className="text-title" aria-live="polite">
          {plan.months === null ? t("planNever") : t("planEnds", { date: endDate(plan.months) })}
        </p>
        {bars.length ? (
          <>
            <div role="img" aria-label={t("planChart")} className="mt-5 flex h-[180px] items-end gap-[3px]">
              {bars.map((bar, i) => (
                <div key={i} className="relative h-full min-w-0 flex-1">
                  <div className="absolute inset-x-0 bottom-0 rounded-sm bg-line" style={{ height: `${(Math.max(bar.base, bar.trial) / remaining) * 100}%` }} />
                  <div className="absolute inset-x-0 bottom-0 rounded-sm bg-primary" style={{ height: `${(bar.trial / remaining) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-detail text-ink-soft">
              <span>{t("planToday")}</span>
              <span>{endDate(months)}</span>
            </div>
          </>
        ) : null}
      </div>
      <div>
        <SliderField
          id="whatif"
          label={t("whatIfLabel")}
          min={min}
          max={max}
          step={step}
          value={trial}
          text={text ? symbol + text : ""}
          onSlide={(v) => setText(amountToInput(v, locale))}
          onType={(v) => setText(typedAmount(v, locale))}
        >
          <div aria-live="polite" className="mt-1">
            {plan.months === null ? <FormAlert tone="error">{note}</FormAlert> : <p className="text-pretty">{note}</p>}
          </div>
        </SliderField>
        <dl className="mt-5">
          {[
            { label: t("planPayments"), value: plan.months === null ? "—" : String(plan.months) },
            { label: t("planNext"), value: money(plan.nextInterest) },
            { label: t("planInterest"), value: plan.months === null ? "—" : money(plan.totalInterest) },
            { label: t("planTotal"), value: plan.months === null ? "—" : money(remaining + plan.totalInterest) },
          ].map((row) => (
            <div key={row.label} className="flex min-h-[50px] items-center justify-between gap-3 border-t border-line">
              <dt>{row.label}</dt>
              <dd className="num font-semibold">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
