import { CircleAlert, ReceiptText, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { BudgetSheetButton } from "@/components/budget-sheet";
import { Ledger } from "@/components/ledger";
import { Live } from "@/components/live-nav";
import { MonthSwitcher } from "@/components/month-switcher";
import { BackHeader, Figure, Page, SectionTitle } from "@/components/page";
import { ProgressBar } from "@/components/progress-bar";
import { FigureSkeleton, RowsSkeleton } from "@/components/skeletons";
import { EmptyState } from "@/components/states";
import { NEAR_LIMIT } from "@/lib/budgets";
import { isValidCategory } from "@/lib/categories";
import { getAccounts, getBudgets, getMonthEntries, getPrefs, getToday } from "@/lib/data";
import { formatDay, isMonthKey, monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export async function generateMetadata({ params }: PageProps<"/[locale]/budgets/[category]">): Promise<Metadata> {
  const [{ category }, t] = await Promise.all([params, getTranslations()]);
  return { title: isValidCategory("expense", category) ? t(`categories.expense.${category}`) : "" };
}

/** Una categoría en un mes: cuánto queda del límite y en qué se gastó. */
export default async function BudgetCategoryPage({ params, searchParams }: PageProps<"/[locale]/budgets/[category]">) {
  const [{ category }, { m }, today] = await Promise.all([params, searchParams, getToday()]);
  if (!isValidCategory("expense", category)) notFound();
  const currentMonth = monthOf(today);
  const month = isMonthKey(m) && m <= currentMonth ? m : currentMonth;
  const isCurrentMonth = month === currentMonth;
  const [locale, prefs, t, accounts, budgets, monthEntries] = await Promise.all([
    getLocale(),
    getPrefs(),
    getTranslations(),
    getAccounts(),
    getBudgets(),
    getMonthEntries(month),
  ]);
  const entries = monthEntries.filter((e) => e.kind === "tx" && e.type === "expense" && e.category === category);

  const spent = entries.reduce((s, e) => s + e.amount, 0);
  const limit = budgets.find((b) => b.category === category)?.amount ?? null;
  const left = limit === null ? 0 : limit - spent;
  const percent = limit === null ? 0 : Math.round((spent / limit) * 100);
  const over = left < 0;
  const near = !over && percent >= NEAR_LIMIT;
  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const monthName = formatDay(`${month}-01`, locale, { month: "long" }).toLowerCase();
  const label = limit === null ? "budgets.spentHere" : over ? "budgets.totalOverPast" : isCurrentMonth ? "budgets.totalLeft" : "budgets.totalLeftPast";

  return (
    <Page
      head={
        <>
          <BackHeader href={{ pathname: "/budgets", query: isCurrentMonth ? {} : { m: month } }} label={t("budgets.back")} title={t(`categories.expense.${category}`)} />
          <div className="mt-4 md:max-w-2xl">
            <Live fallback={<FigureSkeleton />}>
              <Figure
                label={
                  <span className={`flex items-center gap-1.5 ${over ? "font-semibold text-danger" : near ? "font-semibold text-warn" : ""}`}>
                    {over ? <CircleAlert size={19} aria-hidden /> : near ? <TriangleAlert size={19} aria-hidden /> : null}
                    {t(label)}
                  </span>
                }
                value={fmt(limit === null ? spent : Math.abs(left))}
              />
              {limit === null ? null : (
                <>
                  <ProgressBar thick className="mt-3 mb-2.5" percent={percent} label={t("budgets.progress", { percent })} tone={over ? "over" : near ? "warn" : "plain"} />
                  <p className="num flex justify-between gap-3">
                    <span>{t("budgets.ofLimit", { spent: fmt(spent), limit: fmt(limit) })}</span>
                    <span>{percent} %</span>
                  </p>
                </>
              )}
            </Live>
            <div className="mt-4">
              <BudgetSheetButton key={limit} category={category} limit={limit} spent={spent} />
            </div>
          </div>
        </>
      }
    >
      <section aria-labelledby="movements" className="md:max-w-2xl">
        <SectionTitle id="movements" action={<MonthSwitcher month={month} currentMonth={currentMonth} locale={locale} basePath={`/budgets/${category}`} />}>
          {t("tx.title")}
        </SectionTitle>
        <Live fallback={<RowsSkeleton />}>
          {entries.length ? (
            <Ledger flat byNote entries={entries} accounts={accounts} today={prefs.today} locale={locale} currency={prefs.currency} />
          ) : (
            <EmptyState icon={ReceiptText} title={t("budgets.emptyCategory", { month: monthName })} />
          )}
        </Live>
      </section>
    </Page>
  );
}
