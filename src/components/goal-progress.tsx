import { getTranslations } from "next-intl/server";
import { formatShortDate } from "@/lib/dates";
import { goalPlan } from "@/lib/goals";
import { formatMoney } from "@/lib/money";
import type { Account } from "@/lib/types";
import { ProgressBar } from "./progress-bar";

type Props = { account: Account; locale: string; currency: string; today: string };

/** Avance de la meta de un bolsillo. `compact`: sólo barra y una línea, para listas. */
export async function GoalProgress({ account, locale, currency, today, compact = false }: Props & { compact?: boolean }) {
  if (account.goal_amount === null) return null;
  const t = await getTranslations("accounts");
  const plan = goalPlan(account.balance, account.goal_amount, account.goal_date, today);
  const fmt = (v: number) => formatMoney(v, locale, currency);
  const date = account.goal_date ? formatShortDate(account.goal_date, locale) : "";
  const progress = t("goalProgress", { percent: plan.percent });
  const bar = <ProgressBar percent={plan.percent} label={progress} tone={plan.status === "reached" ? "good" : plan.status === "late" ? "warn" : "plain"} />;
  const of = t("goalOf", { saved: fmt(account.balance), goal: fmt(account.goal_amount) });

  if (compact) {
    return (
      <span className="block">
        {bar}
        <span className="mt-1 flex flex-wrap justify-between gap-x-3 text-sm text-ink-soft">
          <span>{progress}</span>
          <span>{of}</span>
        </span>
      </span>
    );
  }

  const message =
    plan.status === "reached"
      ? t("goalReached", { goal: fmt(account.goal_amount) })
      : plan.status === "late"
        ? t("goalLate", { date, amount: fmt(plan.missing) })
        : plan.perMonth !== null
          ? t("goalPerMonth", { amount: fmt(Math.ceil(plan.perMonth)), date })
          : t("goalNoDate");

  return (
    <div className="rounded-panel border border-line bg-surface px-5 py-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="num text-xl font-bold">{plan.status === "reached" ? progress : t("goalMissing", { amount: fmt(plan.missing) })}</p>
        <p className="text-sm text-ink-soft">{of}</p>
      </div>
      {bar}
      <p className={`mt-3 ${plan.status === "late" ? "text-warn" : plan.status === "reached" ? "text-income" : ""}`}>{message}</p>
    </div>
  );
}
