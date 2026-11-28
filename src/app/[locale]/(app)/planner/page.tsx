import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CompoundCalculator } from "@/components/compound-calculator";
import { getAccounts, getDebts, getMonthlyAverages, getPrefs, getTotals } from "@/lib/data";
import { formatMoney } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("planner");
  return { title: t("title") };
}

export default async function PlannerPage() {
  const [locale, prefs, t] = await Promise.all([getLocale(), getPrefs(), getTranslations("planner")]);
  const [totals, debts, accounts, avg] = await Promise.all([getTotals(), getDebts(), getAccounts(), getMonthlyAverages(prefs.today)]);

  let iOwe = 0;
  let owedToMe = 0;
  for (const d of debts) {
    if (d.direction === "i_owe") iOwe += d.remaining;
    else owedToMe += d.remaining;
  }
  const netWorth = totals.balance + owedToMe - iOwe;
  const saving = avg.income - avg.expense;
  const savingsRate = avg.income > 0 ? Math.round((saving / avg.income) * 100) : null;
  const runway = avg.expense > 0 ? Math.floor(Math.max(totals.balance, 0) / avg.expense) : null;

  // Tasa promedio ponderada por saldo de las cuentas que rinden.
  let weighted = 0;
  let base = 0;
  for (const a of accounts) {
    if (a.interest_rate && a.balance > 0 && !a.archived) {
      weighted += a.interest_rate * a.balance;
      base += a.balance;
    }
  }
  const avgRate = base > 0 ? weighted / base : null;
  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const pct = (v: number) => new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }).format(v) + " %";
  const hasMonths = avg.months > 0;

  const stats = [
    { label: t("netWorth"), value: fmt(netWorth), hint: t("netWorthHint"), tone: netWorth < 0 ? "text-expense" : "" },
    {
      label: t("avgSaving"),
      value: hasMonths ? fmt(saving) : "—",
      hint: hasMonths ? t("basedOn", { count: avg.months }) : null,
      tone: hasMonths ? (saving < 0 ? "text-expense" : "text-income") : "text-ink-soft",
    },
    {
      label: t("savingsRate"),
      value: savingsRate !== null ? `${savingsRate} %` : "—",
      hint: savingsRate !== null ? t("savingsRateValue", { pct: savingsRate }) : null,
      tone: savingsRate === null ? "text-ink-soft" : savingsRate < 0 ? "text-expense" : "",
    },
    {
      label: t("runway"),
      value: runway !== null ? t("runwayValue", { months: runway }) : "—",
      hint: runway !== null ? t("runwayHint") : null,
      tone: runway === null ? "text-ink-soft" : "",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>

      <section aria-labelledby="how">
        <h2 id="how" className="mb-3 font-display text-xl font-bold">
          {t("how")}
        </h2>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col bg-surface px-4 py-4">
              <dt className="text-sm font-semibold text-ink-soft">{s.label}</dt>
              <dd className={`num mt-1 text-2xl leading-tight font-bold md:text-[1.75rem] ${s.tone}`}>{s.value}</dd>
              {s.hint ? <dd className="mt-1 text-sm text-ink-soft">{s.hint}</dd> : null}
            </div>
          ))}
        </dl>
        {!hasMonths ? <p className="mt-3 text-sm text-ink-soft">{t("notEnough")}</p> : null}
      </section>

      <section aria-labelledby="calc">
        <h2 id="calc" className="font-display text-xl font-bold">
          {t("calc")}
        </h2>
        <p className="mt-1 mb-4 text-ink-soft">
          {t("calcLead")}
          {avgRate ? ` ${t("avgRate", { rate: pct(avgRate) })}` : ""}
        </p>
        <CompoundCalculator
          defaults={{ initial: Math.max(totals.balance, 0), monthly: Math.max(saving, 0), rate: avgRate ?? 10, years: 10 }}
          locale={locale}
          currency={prefs.currency}
        />
      </section>
    </div>
  );
}
