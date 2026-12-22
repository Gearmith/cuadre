import { ChartPie } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { createElement } from "react";
import { BudgetRow } from "@/components/budget-row";
import { BudgetSheetButton } from "@/components/budget-sheet";
import { Live } from "@/components/live-nav";
import { MonthSwitcher } from "@/components/month-switcher";
import { Figure, Hint, Page, PageTitle, SectionTitle } from "@/components/page";
import { ProgressBar } from "@/components/progress-bar";
import { FigureSkeleton, RowsSkeleton } from "@/components/skeletons";
import { EmptyState } from "@/components/states";
import { Link } from "@/i18n/navigation";
import { budgetOverview, NEAR_LIMIT } from "@/lib/budgets";
import { CATEGORIES, categoryIcon } from "@/lib/categories";
import { getBudgets, getMonthEntries, getPrefs, getToday } from "@/lib/data";
import { formatDay, isMonthKey, monthOf, monthRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("budgets");
  return { title: t("title") };
}

export default async function BudgetsPage({ searchParams }: PageProps<"/[locale]/budgets">) {
  const [{ m }, today] = await Promise.all([searchParams, getToday()]);
  const currentMonth = monthOf(today);
  const month = isMonthKey(m) && m <= currentMonth ? m : currentMonth;
  const isCurrentMonth = month === currentMonth;
  const [locale, prefs, t, entries, budgets] = await Promise.all([getLocale(), getPrefs(), getTranslations(), getMonthEntries(month), getBudgets()]);
  const overview = budgetOverview(entries.filter((e) => e.kind === "tx"), budgets);
  const limited = overview.rows.filter((r) => r.limit !== null);
  // Primero las que tienen gasto; luego el resto, para poder ponerles límite.
  const spentBy = new Map(overview.rows.map((r) => [r.category, r.spent]));
  const free = CATEGORIES.expense
    .map((c) => ({ category: c.key, spent: spentBy.get(c.key) ?? 0 }))
    .filter((c) => !budgets.some((b) => b.category === c.category))
    .sort((a, b) => b.spent - a.spent);

  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const left = overview.limit - overview.spentInLimits;
  const percent = overview.limit ? Math.round((overview.spentInLimits / overview.limit) * 100) : 0;
  const totalLabel = left < 0 ? (isCurrentMonth ? "totalOver" : "totalOverPast") : isCurrentMonth ? "totalLeft" : "totalLeftPast";
  const daysLeft = monthRange(month).days - Number(prefs.today.slice(8, 10));
  const monthQuery = isCurrentMonth ? {} : { m: month };

  return (
    <Page
      head={
        <>
          <PageTitle title={t("budgets.title")}>
            <MonthSwitcher month={month} currentMonth={currentMonth} locale={locale} basePath="/budgets" />
          </PageTitle>
          <div className="mt-3 md:max-w-2xl">
            <Live fallback={<FigureSkeleton />}>
              {limited.length ? (
                <>
                  <Figure label={t(`budgets.${totalLabel}`)} value={fmt(Math.abs(left))} />
                  <ProgressBar thick className="mt-3 mb-2.5" percent={percent} label={t("budgets.progress", { percent })} tone={left < 0 ? "over" : percent >= NEAR_LIMIT ? "warn" : "plain"} />
                  <p className="text-pretty">
                    {t("budgets.totalOf", { spent: fmt(overview.spentInLimits), limit: fmt(overview.limit) })}{" "}
                    {isCurrentMonth ? t("budgets.daysLeft", { count: daysLeft }) : t("budgets.currentLimits")}
                  </p>
                </>
              ) : (
                <Figure label={t("budgets.spentTotal")} value={fmt(overview.spent)} />
              )}
            </Live>
          </div>
        </>
      }
    >
      <Live fallback={<RowsSkeleton rows={8} />}>
        {limited.length ? (
          <section aria-labelledby="withLimit">
            <SectionTitle id="withLimit">{t("budgets.withLimit")}</SectionTitle>
            <ul className="md:grid md:grid-cols-2 md:gap-x-9">
              {limited.map((row) => (
                <li key={row.category} className="flex border-t border-line first:border-0 md:nth-2:border-0">
                  <BudgetRow row={row} month={month} isCurrentMonth={isCurrentMonth} locale={locale} currency={prefs.currency} />
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <Hint>{t("budgets.emptyHint")}</Hint>
        )}

        {free.length ? (
          <section aria-labelledby="withoutLimit">
            <SectionTitle id="withoutLimit">{t("budgets.withoutLimit")}</SectionTitle>
            <ul className="md:grid md:grid-cols-2 md:gap-x-9">
              {free.map(({ category, spent }) => (
                <li key={category} className="flex min-h-[62px] items-center gap-3 border-t border-line first:border-0 md:nth-2:border-0">
                  <Link href={{ pathname: `/budgets/${category}`, query: monthQuery }} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2 hover:bg-cell">
                    {createElement(categoryIcon(category), { size: 23, strokeWidth: 1.75, className: "shrink-0", "aria-hidden": true })}
                    <span className="min-w-0">
                      <span className="block font-medium">{t(`categories.expense.${category}`)}</span>
                      <span className="num block text-detail text-ink-soft">{spent ? fmt(spent) : t("budgets.noSpending")}</span>
                    </span>
                  </Link>
                  <BudgetSheetButton link category={category} spent={spent} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {entries.length || limited.length ? null : (
          <EmptyState icon={ChartPie} title={t("budgets.empty", { month: formatDay(`${month}-01`, locale, { month: "long" }).toLowerCase() })} />
        )}
      </Live>
    </Page>
  );
}
