"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { compoundGrowth } from "@/lib/finance";
import { amountToInput, formatMoney, parseAmount } from "@/lib/money";
import { Banknote, NoteLabel } from "./banknote";
import { buttonStyles, inputClass } from "./styles";

type Defaults = { initial: number; monthly: number; rate: number; years: number };

function pctToInput(v: number, locale: string) {
  return String(Math.round(v * 100) / 100).replace(".", locale === "es" ? "," : ".");
}

/** Calculadora de interés compuesto con gráfica año por año. */
export function CompoundCalculator({ defaults, locale, currency }: { defaults: Defaults; locale: string; currency: string }) {
  const t = useTranslations("planner");
  const money = (v: number) => formatMoney(v, locale, currency);
  const [initial, setInitial] = useState(amountToInput(Math.round(defaults.initial), locale));
  const [monthly, setMonthly] = useState(amountToInput(Math.round(defaults.monthly), locale));
  const [rate, setRate] = useState(pctToInput(defaults.rate, locale));
  const [years, setYears] = useState(defaults.years);

  const reset = () => {
    setInitial(amountToInput(Math.round(defaults.initial), locale));
    setMonthly(amountToInput(Math.round(defaults.monthly), locale));
    setRate(pctToInput(defaults.rate, locale));
    setYears(defaults.years);
  };

  const p = initial.trim() === "" || /^0+$/.test(initial.trim()) ? 0 : (parseAmount(initial, locale) ?? 0);
  const c = monthly.trim() === "" || /^0+$/.test(monthly.trim()) ? 0 : (parseAmount(monthly, locale) ?? 0);
  const r = Math.min(Math.max(Number(rate.replace(",", ".")) || 0, 0), 100);
  const rows = compoundGrowth(p, c, r, years);
  const last = rows.at(-1) ?? { year: years, contributed: p, interest: 0, total: p };
  const max = Math.max(...rows.map((row) => row.total), 1);

  const field = (id: string, label: string, value: string, set: (v: string) => void, suffix?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => set(e.target.value)}
          className={`${inputClass} num text-xl! font-bold ${suffix ? "pr-9" : ""}`}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-soft" aria-hidden>
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-5">
      <div className="order-2 flex flex-col gap-4 self-start rounded-panel border border-line bg-surface p-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {field("calc-initial", t("initial"), initial, setInitial)}
        {field("calc-monthly", t("monthlyContribution"), monthly, setMonthly)}
        {field("calc-rate", t("rate"), rate, setRate, "%")}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="calc-years" className="flex items-baseline justify-between text-sm font-semibold">
            {t("years")}
            <span className="num text-xl font-bold">{years}</span>
          </label>
          <input
            id="calc-years"
            type="range"
            min={1}
            max={40}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="h-11 w-full cursor-pointer accent-[var(--primary)]"
          />
        </div>
        <button type="button" onClick={reset} className={`${buttonStyles.quiet} -ml-2 w-fit`}>
          <RotateCcw size={16} strokeWidth={1.75} aria-hidden />
          {t("useMine")}
        </button>
      </div>

      <div className="order-1 lg:col-start-2 lg:row-start-1">
        <Banknote color="green">
          <div className="px-5 pt-5 pb-4 md:px-7 md:pt-6">
            <NoteLabel>{t("result", { count: years })}</NoteLabel>
            <p className="num mt-2 text-[2.75rem] leading-[0.95] font-extrabold md:text-[3.75rem]" aria-live="polite">
              {money(last.total)}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-note-accent/30 bg-note-accent/30">
            <div className="bg-note-bg px-5 py-3 md:px-7">
              <dt className="text-sm opacity-80">{t("contributed")}</dt>
              <dd className="num mt-0.5 text-xl font-bold">{money(last.contributed)}</dd>
            </div>
            <div className="bg-note-bg px-5 py-3 md:px-7">
              <dt className="text-sm opacity-80">{t("earned")}</dt>
              <dd className="num mt-0.5 text-xl font-bold text-note-accent">+{money(last.interest)}</dd>
            </div>
          </dl>
        </Banknote>
      </div>

      <div className="order-3 flex flex-col gap-4 lg:col-start-2 lg:row-start-2">
        <figure className="rounded-panel border border-line bg-surface p-4">
          <figcaption className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            <span className="sr-only">{t("chartLabel")}</span>
            <span className="flex items-center gap-1.5" aria-hidden>
              <span className="size-3 rounded-[3px] bg-ink-soft/45" />
              {t("legendContributed")}
            </span>
            <span className="flex items-center gap-1.5" aria-hidden>
              <span className="size-3 rounded-[3px] bg-income" />
              {t("legendInterest")}
            </span>
          </figcaption>
          <div className="flex h-44 items-end gap-[3px]" aria-hidden>
            {rows.map((row) => (
              <div key={row.year} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${t("yearShort", { year: row.year })}: ${money(row.total)}`}>
                <div className="rounded-t-[3px] bg-income" style={{ height: `${(Math.max(row.interest, 0) / max) * 100}%` }} />
                <div className="bg-ink-soft/45" style={{ height: `${(row.contributed / max) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="num mt-2 flex justify-between text-xs text-ink-soft" aria-hidden>
            <span>{t("yearShort", { year: 1 })}</span>
            <span>{t("yearShort", { year: years })}</span>
          </div>
          <table className="sr-only">
            <caption>{t("chartLabel")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("years")}</th>
                <th scope="col">{t("legendContributed")}</th>
                <th scope="col">{t("legendInterest")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.year}>
                  <th scope="row">{row.year}</th>
                  <td>{money(row.contributed)}</td>
                  <td>{money(row.interest)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
        <p className="text-sm text-ink-soft">{t("tip")}</p>
      </div>
    </div>
  );
}
