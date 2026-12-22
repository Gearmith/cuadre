"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { typedAmount } from "@/lib/amount-input";
import { compoundGrowth } from "@/lib/finance";
import { amountToInput, currencySymbol, formatMoney, parseAmount } from "@/lib/money";
import { SliderField } from "./slider-field";
import { buttonStyles, inputClass } from "./styles";

type Defaults = { initial: number; monthly: number; rate: number; years: number };
const MAX_YEARS = 40;

/** Tope del riel: tres veces lo que se ahorra hoy, en una cifra redonda. */
function railMax(monthly: number) {
  const target = Math.max(monthly * 3, 100);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  return Math.ceil(target / magnitude) * magnitude;
}

/** Interés compuesto: cuánto habría y qué parte serían intereses. */
export function CompoundCalculator({ defaults, locale, currency }: { defaults: Defaults; locale: string; currency: string }) {
  const t = useTranslations("planner");
  const money = (v: number) => formatMoney(v, locale, currency);
  const symbol = currencySymbol(locale, currency);
  const amountText = (v: number) => (v > 0 ? amountToInput(Math.round(v), locale) : "");
  const rateText = String(Math.round(defaults.rate * 100) / 100).replace(".", locale === "es" ? "," : ".");
  const [initial, setInitial] = useState(amountText(defaults.initial));
  const [monthly, setMonthly] = useState(amountText(defaults.monthly));
  const [rate, setRate] = useState(rateText);
  const [years, setYears] = useState(String(defaults.years));

  const reset = () => {
    setInitial(amountText(defaults.initial));
    setMonthly(amountText(defaults.monthly));
    setRate(rateText);
    setYears(String(defaults.years));
  };

  const p = parseAmount(initial, locale) ?? 0;
  const c = parseAmount(monthly, locale) ?? 0;
  const r = Math.min(Math.max(Number(rate.replace(",", ".")) || 0, 0), 100);
  const n = Math.min(Math.max(Math.round(Number(years)) || 1, 1), MAX_YEARS);
  const rows = [{ year: 0, contributed: p, interest: 0, total: p }, ...compoundGrowth(p, c, r, n)];
  const last = rows[rows.length - 1];
  const max = Math.max(last.total, 1);
  const top = (pick: (row: (typeof rows)[number]) => number) => rows.map((row) => `${((row.year / n) * 100).toFixed(2)} ${(100 - (pick(row) / max) * 100).toFixed(2)}`).join("L");
  const total = money(last.total);
  const monthlyMax = railMax(defaults.monthly);

  return (
    <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
      <div>
        <h2 className="text-ink-soft">{t("result", { count: n })}</h2>
        <p className={`figure ${total.length > 13 ? "text-title font-semibold!" : "text-display"}`} aria-live="polite">
          {total}
        </p>
        <p className="mt-1.5">{t("earnedNote", { amount: money(last.interest) })}</p>
        <figure className="mt-4">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={t("chartLabel")} className="h-44 w-full lg:h-60">
            <path d={`M${top((row) => row.total)}L100 100L0 100Z`} fill="var(--primary)" />
            <path d={`M${top((row) => row.contributed)}L100 100L0 100Z`} fill="var(--rail)" />
          </svg>
          <figcaption className="mt-2.5 flex flex-wrap gap-x-[18px] gap-y-1 text-detail">
            <span className="flex items-center gap-[7px]">
              <span className="size-3 rounded-[3px] bg-rail" aria-hidden />
              {t("contributed")}: <span className="num font-semibold">{money(last.contributed)}</span>
            </span>
            <span className="flex items-center gap-[7px]">
              <span className="size-3 rounded-[3px] bg-primary" aria-hidden />
              {t("legendInterest")}: <span className="num font-semibold">{money(last.interest)}</span>
            </span>
          </figcaption>
        </figure>
      </div>
      <div className="flex flex-col gap-2">
        <SliderField id="calc-years" label={t("years")} min={1} max={MAX_YEARS} step={1} value={n} text={years} onSlide={(v) => setYears(String(v))} onType={(v) => setYears(v.replace(/\D/g, "").slice(0, 2))} onLeave={() => setYears(String(n))} />
        <SliderField
          id="calc-monthly"
          label={t("monthlyContribution")}
          min={0}
          max={monthlyMax}
          step={monthlyMax / 100}
          value={c}
          text={symbol + (monthly || "0")}
          onSlide={(v) => setMonthly(amountText(v))}
          onType={(v) => setMonthly(typedAmount(v, locale))}
        />
        {[
          { id: "calc-initial", label: t("initial"), value: symbol + (initial || "0"), set: (v: string) => setInitial(typedAmount(v, locale)) },
          { id: "calc-rate", label: t("rate"), value: rate, set: (v: string) => setRate(v.replace(/[^\d.,]/g, "").slice(0, 6)) },
        ].map((f) => (
          <div key={f.id} className="flex min-h-[58px] items-center justify-between gap-3 border-t border-line py-2">
            <label htmlFor={f.id} className="font-semibold">
              {f.label}
            </label>
            <input id={f.id} inputMode="decimal" autoComplete="off" value={f.value} onChange={(e) => f.set(e.target.value)} className={`${inputClass} num w-[9.5rem]! shrink-0 text-right font-semibold`} />
          </div>
        ))}
        <p className="text-detail text-ink-soft">{t("tip")}</p>
        <button type="button" onClick={reset} className={`${buttonStyles.secondary} mt-1 w-fit`}>
          <RotateCcw size={18} aria-hidden />
          {t("useMine")}
        </button>
      </div>
    </div>
  );
}
