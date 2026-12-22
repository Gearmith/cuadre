import { createElement } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { BudgetRow as Row } from "@/lib/budgets";
import { categoryIcon } from "@/lib/categories";
import { formatMoney } from "@/lib/money";
import { ProgressBar } from "./progress-bar";

/** Una categoría del mes: gastado, límite y lo que queda. Lleva a sus movimientos. */
export async function BudgetRow({ row, month, isCurrentMonth, locale, currency }: { row: Row; month: string; isCurrentMonth: boolean; locale: string; currency: string }) {
  const t = await getTranslations();
  const fmt = (v: number) => formatMoney(v, locale, currency);
  const percent = row.limit ? Math.round((row.spent / row.limit) * 100) : 0;
  const over = row.left !== null && row.left < 0;
  const near = !over && percent >= 85;

  return (
    <Link
      href={{ pathname: "/transactions", query: { type: "expense", cat: row.category, ...(isCurrentMonth ? {} : { m: month }) } }}
      className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-surface-2 focus-visible:-outline-offset-2"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink" aria-hidden>
        {createElement(categoryIcon(row.category), { size: 20, strokeWidth: 1.75 })}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-semibold">{t(`categories.expense.${row.category}`)}</span>
          <span className="num text-lg font-semibold">{fmt(row.spent)}</span>
        </span>
        {row.limit !== null && row.left !== null ? (
          <>
            <ProgressBar className="mt-1.5" percent={percent} label={t("budgets.progress", { percent })} tone={over ? "over" : near ? "warn" : "plain"} />
            <span className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm text-ink-soft">
              <span className={over ? "font-semibold text-expense" : near ? "font-semibold text-warn" : ""}>
                {row.left === 0 ? t("budgets.exact") : t(over ? "budgets.over" : "budgets.left", { amount: fmt(Math.abs(row.left)) })}
              </span>
              <span>{t("budgets.ofLimit", { spent: fmt(row.spent), limit: fmt(row.limit) })}</span>
            </span>
          </>
        ) : null}
      </span>
    </Link>
  );
}
