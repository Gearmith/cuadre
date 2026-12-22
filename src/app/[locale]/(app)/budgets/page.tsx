import { ChartPie } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { BudgetRow } from "@/components/budget-row";
import { BudgetSheetButton } from "@/components/budget-sheet";
import { MonthSwitcher } from "@/components/month-switcher";
import { ProgressBar } from "@/components/progress-bar";
import { EmptyState } from "@/components/states";
import { budgetOverview } from "@/lib/budgets";
import { CATEGORIES } from "@/lib/categories";
import { getBudgets, getMonthEntries, getPrefs } from "@/lib/data";
import { formatDay, isMonthKey, monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("budgets");
  return { title: t("title") };
}

export default async function BudgetsPage({ searchParams }: PageProps<"/[locale]/budgets">) {
  const [{ m }, locale, prefs, t] = await Promise.all([searchParams, getLocale(), getPrefs(), getTranslations("budgets")]);
  const currentMonth = monthOf(prefs.today);
  const month = isMonthKey(m) && m <= currentMonth ? m : currentMonth;
  const isCurrentMonth = month === currentMonth;
  const [entries, budgets] = await Promise.all([getMonthEntries(month), getBudgets()]);
  const overview = budgetOverview(entries.filter((e) => e.kind === "tx"), budgets);
  const limited = overview.rows.filter((r) => r.limit !== null);
  const free = overview.rows.filter((r) => r.limit === null);
  const available = CATEGORIES.expense.map((c) => c.key).filter((key) => !budgets.some((b) => b.category === key));

  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const rowProps = { month, isCurrentMonth, locale, currency: prefs.currency };
  const left = overview.limit - overview.spentInLimits;
  const percent = overview.limit ? Math.round((overview.spentInLimits / overview.limit) * 100) : 0;
  const totalLabel = left < 0 ? (isCurrentMonth ? "totalOver" : "totalOverPast") : isCurrentMonth ? "totalLeft" : "totalLeftPast";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>
        {available.length ? <BudgetSheetButton key={available[0]} options={available} /> : null}
      </header>

      <MonthSwitcher month={month} currentMonth={currentMonth} locale={locale} basePath="/budgets" />

      {limited.length ? (
        <section className="rounded-panel border border-line bg-surface px-5 py-5" aria-labelledby="left">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <h2 id="left" className="font-semibold text-ink-soft">
                {t(totalLabel)}
              </h2>
              <p className={`num mt-1 text-[2.5rem] leading-none font-extrabold ${left < 0 ? "text-expense" : ""}`}>{fmt(Math.abs(left))}</p>
            </div>
            <p className="text-sm text-ink-soft">
              {t("spentTotal")} <span className="num text-base font-bold text-ink">{fmt(overview.spent)}</span>
            </p>
          </div>
          <ProgressBar className="mt-4" percent={percent} label={t("progress", { percent })} tone={left < 0 ? "over" : percent >= 85 ? "warn" : "plain"} />
          <p className="mt-2 text-sm text-ink-soft">{t("totalOf", { spent: fmt(overview.spentInLimits), limit: fmt(overview.limit) })}</p>
          {isCurrentMonth ? null : <p className="mt-1 text-sm text-ink-soft">{t("currentLimits")}</p>}
        </section>
      ) : (
        <p className="rounded-panel border border-dashed border-line px-4 py-5 text-ink-soft">{t("emptyHint")}</p>
      )}

      {[
        { key: "withLimit", rows: limited },
        { key: "withoutLimit", rows: free },
      ].map(({ key, rows }) =>
        rows.length ? (
          <section key={key} aria-labelledby={key}>
            <h2 id={key} className="mb-3 font-display text-xl font-bold">
              {t(key)}
            </h2>
            <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
              {rows.map((row) => (
                <li key={row.category} className="flex">
                  <BudgetRow row={row} {...rowProps} />
                  <BudgetSheetButton key={row.limit} category={row.category} limit={row.limit} />
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}

      {overview.rows.length ? null : (
        <EmptyState icon={ChartPie} title={t("empty", { month: formatDay(`${month}-01`, locale, { month: "long" }).toLowerCase() })} />
      )}
    </div>
  );
}
