import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDayMonth, formatShortDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Debt } from "@/lib/types";
import { Ring } from "./ring";

/** Una deuda: avance, a quién y cuánto falta. `named`: dice de quién es cuando la lista mezcla ambas. */
export async function DebtRow({ debt, locale, currency, today, named = false }: { debt: Debt; locale: string; currency: string; today: string; named?: boolean }) {
  const t = await getTranslations("debts");
  const pct = Math.min(100, Math.round((debt.paid / debt.amount) * 100));
  const settled = debt.remaining <= 0;
  const overdue = !settled && debt.due_on !== null && debt.due_on < today;
  const progress = settled ? t("settled") : t("progress", { percent: pct });
  const due = debt.due_on && !settled ? t(overdue ? "overdue" : "dueOn", { date: debt.due_on.slice(0, 4) === today.slice(0, 4) ? formatDayMonth(debt.due_on, locale) : formatShortDate(debt.due_on, locale) }) : null;

  return (
    <Link href={`/debts/${debt.id}`} className="flex min-h-[78px] items-center gap-3.5 rounded-lg py-3 transition-colors duration-150 hover:bg-cell">
      <Ring percent={pct} label={progress} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{named ? t(debt.direction === "i_owe" ? "rowIOwe" : "rowOwed", { person: debt.person }) : debt.person}</span>
        {due ? (
          <span className={`block text-detail ${overdue ? "font-semibold text-danger" : "text-ink-soft"}`}>{due}</span>
        ) : debt.description ? (
          <span className="block truncate text-detail text-ink-soft">{debt.description}</span>
        ) : null}
      </span>
      <span className="shrink-0 text-right">
        <span className="num block font-semibold">{formatMoney(debt.remaining, locale, currency)}</span>
        <span className="block text-detail text-ink-soft">{progress}</span>
      </span>
    </Link>
  );
}
