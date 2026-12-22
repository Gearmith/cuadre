import { getTranslations } from "next-intl/server";
import { cardCycle, cardStatement } from "@/lib/cards";
import { getEntries } from "@/lib/data";
import { formatDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Account } from "@/lib/types";
import { ProgressBar } from "./progress-bar";
import { MoveMoneyButton } from "./tx-sheet";

/** Cupo, corte y pago de una tarjeta de crédito. */
export async function CardPanel({ account, locale, currency, today }: { account: Account; locale: string; currency: string; today: string }) {
  const t = await getTranslations("accounts");
  const fmt = (v: number) => formatMoney(v, locale, currency);
  const day = (iso: string) => formatDay(iso, locale, { day: "numeric", month: "long" }).toLowerCase();
  const { credit_limit: limit, statement_day: statementDay, payment_day: paymentDay } = account;
  const hasCycle = statementDay !== null && paymentDay !== null;

  if (limit === null && !hasCycle) {
    return <p className="rounded-panel border border-dashed border-line px-4 py-5 text-ink-soft">{t("noCard")}</p>;
  }

  const cycle = hasCycle ? cardCycle(today, statementDay, paymentDay) : null;
  const since = cycle
    ? (await getEntries({ start: cycle.lastCut, accountId: account.id }))
        .filter((e) => e.occurred_on > cycle.lastCut)
        .map((e) => ({ delta: (e.kind === "tx" ? e.type === "income" : e.to_account_id === account.id) ? e.amount : -e.amount }))
    : [];
  const statement = cardStatement(account.balance, since);
  const overdue = cycle !== null && statement.toPay > 0 && cycle.due < today;

  const owed = Math.max(0, -account.balance);
  const available = limit === null ? 0 : limit - owed;
  const percent = limit === null ? 0 : Math.round((owed / limit) * 100);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-panel border border-line bg-surface">
        {cycle ? (
          <dl className="grid grid-cols-2 gap-px bg-line">
            <div className="flex flex-col bg-surface px-4 py-4 sm:px-5">
              <dt className="text-sm text-ink-soft">{t("cardToPay")}</dt>
              <dd className="num mt-0.5 text-2xl font-bold">{fmt(statement.toPay)}</dd>
              <dd className={`mt-0.5 text-sm ${overdue ? "font-semibold text-warn" : statement.toPay > 0 ? "" : "text-income"}`}>
                {statement.toPay > 0 ? t(overdue ? "cardOverdue" : "cardDue", { date: day(cycle.due) }) : t("cardUpToDate")}
              </dd>
            </div>
            <div className="flex flex-col bg-surface px-4 py-4 sm:px-5">
              <dt className="text-sm text-ink-soft">{t("cardNew")}</dt>
              <dd className="num mt-0.5 text-2xl font-bold">{fmt(statement.newCharges)}</dd>
              <dd className="mt-0.5 text-sm">{t("cardNextCut", { date: day(cycle.nextCut) })}</dd>
            </div>
          </dl>
        ) : null}
        {limit !== null ? (
          <div className={`px-4 py-4 sm:px-5 ${cycle ? "border-t border-line" : ""}`}>
            <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm text-ink-soft">{t("cardAvailable")}</span>
              <span className="num text-xl font-bold">{fmt(Math.max(0, available))}</span>
            </p>
            <ProgressBar percent={percent} label={t("cardUsed", { percent, limit: fmt(limit) })} tone={available < 0 ? "over" : percent >= 85 ? "warn" : "plain"} />
            <p className={`mt-1.5 text-sm ${available < 0 ? "font-semibold text-expense" : "text-ink-soft"}`}>
              {available < 0 ? t("cardOverLimit", { amount: fmt(-available) }) : t("cardUsed", { percent, limit: fmt(limit) })}
            </p>
          </div>
        ) : null}
      </div>
      {cycle ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">{t("cardNote")}</p>
          {statement.toPay > 0 && !account.archived ? <MoveMoneyButton to={account.id} amount={statement.toPay} label={t("cardPay")} /> : null}
        </div>
      ) : null}
    </div>
  );
}
