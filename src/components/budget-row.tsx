import { CircleAlert, TriangleAlert } from "lucide-react";
import { createElement } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { NEAR_LIMIT, type BudgetRow as Row } from "@/lib/budgets";
import { categoryIcon } from "@/lib/categories";
import { formatMoney } from "@/lib/money";
import { ProgressBar } from "./progress-bar";

/** Una categoría con límite: lo que queda, avance y gastado. Lleva a su detalle. */
export async function BudgetRow({ row, month, isCurrentMonth, locale, currency }: { row: Row; month: string; isCurrentMonth: boolean; locale: string; currency: string }) {
  const t = await getTranslations();
  const fmt = (v: number) => formatMoney(v, locale, currency);
  const { limit, left } = row;
  const percent = limit ? Math.round((row.spent / limit) * 100) : 0;
  const over = left !== null && left < 0;
  const near = !over && percent >= NEAR_LIMIT;

  return (
    <Link
      href={{ pathname: `/budgets/${row.category}`, query: isCurrentMonth ? {} : { m: month } }}
      className="flex min-h-[62px] min-w-0 flex-1 gap-3 rounded-lg py-3 transition-colors duration-150 hover:bg-cell"
    >
      {createElement(categoryIcon(row.category), { size: 23, strokeWidth: 1.75, className: "shrink-0", "aria-hidden": true })}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-x-2.5">
          <span className="font-semibold">{t(`categories.expense.${row.category}`)}</span>
          {limit === null || left === null ? (
            <span className="num">{fmt(row.spent)}</span>
          ) : (
            <span className={`num flex items-center gap-1.5 text-support ${over ? "font-semibold text-danger" : near ? "font-semibold text-warn" : ""}`}>
              {over ? <CircleAlert size={17} aria-hidden /> : near ? <TriangleAlert size={17} aria-hidden /> : null}
              {left === 0 ? t("budgets.exact") : t(over ? "budgets.over" : near ? "budgets.near" : "budgets.left", { amount: fmt(Math.abs(left)) })}
            </span>
          )}
        </span>
        {limit === null ? null : (
          <>
            <ProgressBar className="mt-1.5 mb-1" percent={percent} label={t("budgets.progress", { percent })} tone={over ? "over" : near ? "warn" : "plain"} />
            <span className="num flex justify-between gap-3 text-detail text-ink-soft">
              <span>{t("budgets.ofLimit", { spent: fmt(row.spent), limit: fmt(limit) })}</span>
              <span>{percent} %</span>
            </span>
          </>
        )}
      </span>
    </Link>
  );
}
