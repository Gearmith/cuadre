import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CompoundCalculator } from "@/components/compound-calculator";
import { Page, PageTitle, SectionTitle } from "@/components/page";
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
    { label: t("netWorth"), value: fmt(netWorth), hint: t("netWorthHint"), tone: netWorth < 0 ? "text-danger" : "" },
    {
      label: t("avgSaving"),
      value: hasMonths ? fmt(saving) : "—",
      hint: hasMonths ? t("basedOn", { count: avg.months }) : null,
      tone: hasMonths ? (saving < 0 ? "text-danger" : "text-income") : "text-ink-soft",
    },
    {
      label: t("savingsRate"),
      value: savingsRate !== null ? `${savingsRate} %` : "—",
      hint: savingsRate !== null ? t("savingsRateValue", { pct: savingsRate }) : null,
      tone: savingsRate === null ? "text-ink-soft" : savingsRate < 0 ? "text-danger" : "",
    },
    {
      label: t("runway"),
      value: runway !== null ? t("runwayValue", { months: runway }) : "—",
      hint: runway !== null ? t("runwayHint") : null,
      tone: runway === null ? "text-ink-soft" : "",
    },
  ];

  return (
    <Page head={<PageTitle title={t("title")} />}>
      <section aria-labelledby="calc">
        <SectionTitle id="calc">{t("calc")}</SectionTitle>
        <p className="mb-5 text-pretty text-ink-soft">
          {t("calcLead")}
          {avgRate ? ` ${t("avgRate", { rate: pct(avgRate) })}` : ""}
        </p>
        <CompoundCalculator
          defaults={{ initial: Math.max(totals.balance, 0), monthly: Math.max(saving, 0), rate: avgRate ?? 10, years: 10 }}
          locale={locale}
          currency={prefs.currency}
        />
      </section>

      <section aria-labelledby="how">
        <SectionTitle id="how">{t("how")}</SectionTitle>
        <dl className="md:grid md:grid-cols-2 md:gap-x-10">
          {stats.map((s) => (
            <div key={s.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-t border-line py-3.5 first:border-0 md:nth-2:border-0">
              <dt className="font-medium">{s.label}</dt>
              <dd className={`num text-right font-semibold ${s.tone}`}>{s.value}</dd>
              {s.hint ? <dd className="col-span-2 mt-0.5 text-detail text-ink-soft">{s.hint}</dd> : null}
            </div>
          ))}
        </dl>
        {!hasMonths ? <p className="mt-3 text-support text-ink-soft">{t("notEnough")}</p> : null}
      </section>
    </Page>
  );
}
