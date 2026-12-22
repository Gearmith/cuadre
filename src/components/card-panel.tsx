import { CircleAlert, CircleCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cardCycle, cardStatement } from "@/lib/cards";
import { getEntries } from "@/lib/data";
import { formatDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Account } from "@/lib/types";
import { AccountSheetButton } from "./account-sheet";
import { PayCardButton } from "./pay-card";
import { ProgressBar } from "./progress-bar";


/** Cupo, corte y pago de una tarjeta de crédito. */
export async function CardPanel({ account, locale, currency, today }: { account: Account; locale: string; currency: string; today: string }) {
  const t = await getTranslations("accounts");
  const fmt = (v: number) => formatMoney(v, locale, currency);
  const day = (iso: string) => formatDay(iso, locale, { day: "numeric", month: "long" }).toLowerCase();
  const { credit_limit: limit, statement_day: statementDay, payment_day: paymentDay } = account;
  const hasCycle = statementDay !== null && paymentDay !== null;

  if (limit === null && !hasCycle) {
    return (
      <section>
        <h2 className="text-section">{t("cardSetupTitle")}</h2>
        <p className="mt-1.5 mb-4 text-ink-soft">{t("cardSetupBody")}</p>
        <AccountSheetButton variant="edit" account={account} label={t("cardSetup")} primary className="min-h-[52px] w-full md:w-auto" />
      </section>
    );
  }

  const cycle = hasCycle ? cardCycle(today, statementDay, paymentDay) : null;
  const since = cycle
    ? (await getEntries({ start: cycle.lastCut, accountId: account.id }))
        .filter((e) => e.occurred_on > cycle.lastCut)
        .map((e) => ({ delta: (e.kind === "tx" ? e.type === "income" : e.to_account_id === account.id) ? e.amount : -e.amount }))
    : [];
  const statement = cardStatement(account.balance, since);
  const overdue = cycle !== null && statement.toPay > 0 && cycle.due < today;
  const daysLeft = cycle ? Math.round((Date.parse(cycle.due) - Date.parse(today)) / 86_400_000) : 0;

  const owed = Math.max(0, -account.balance);
  const available = limit === null ? 0 : limit - owed;
  const percent = limit === null ? 0 : Math.round((owed / limit) * 100);
  const canPay = owed > 0 && !account.archived;

  return (
    <div className="flex flex-col gap-5">
      {cycle ? (
        <section className={`rounded-cell p-4 ${overdue ? "bg-danger-tint" : "bg-ok-tint"}`}>
          <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1">
            <h2>{t("cardToPay")}</h2>
            <span className={`flex items-center gap-1.5 text-support font-semibold ${overdue ? "text-danger" : "text-income"}`}>
              {overdue ? <CircleAlert size={18} aria-hidden /> : <CircleCheck size={18} aria-hidden />}
              {t(overdue ? "cardLate" : "cardOnTime")}
            </span>
          </div>
          <p className="figure mt-0.5 text-title font-semibold!">{fmt(statement.toPay)}</p>
          <p className="mt-0.5 text-support">
            {statement.toPay > 0 ? t(overdue ? "cardOverdue" : "cardDue", { date: day(cycle.due), days: daysLeft }) : t("cardUpToDate")}
          </p>
          {canPay ? (
            <div className="mt-3.5">
              <PayCardButton cardId={account.id} statement={statement.toPay} owed={owed} />
            </div>
          ) : null}
        </section>
      ) : canPay ? (
        <PayCardButton cardId={account.id} statement={0} owed={owed} />
      ) : null}

      {limit !== null ? (
        <section>
          <p className="flex flex-wrap justify-between gap-x-2.5 font-semibold">
            <span>{t(available < 0 ? "cardOverLimit" : "cardAvailable")}</span>
            <span className={`num ${available < 0 ? "text-danger" : ""}`}>{fmt(Math.abs(available))}</span>
          </p>
          <ProgressBar thick className="mt-2 mb-1.5" percent={percent} label={t("cardUsed", { used: fmt(owed), percent, limit: fmt(limit) })} tone={available < 0 ? "over" : percent >= 85 ? "warn" : "plain"} />
          <p className="num text-detail text-ink-soft">{t("cardUsed", { used: fmt(owed), percent, limit: fmt(limit) })}</p>
        </section>
      ) : null}

      {cycle ? (
        <section>
          <p className="flex flex-wrap items-baseline justify-between gap-x-2.5">
            <span className="text-[1.25rem] font-bold tracking-[-0.02em]">{t("cardNew")}</span>
            <span className="num font-semibold">{fmt(statement.newCharges)}</span>
          </p>
          <p className="mt-1 text-detail text-ink-soft">{t("cardNextCut", { date: day(cycle.nextCut) })}</p>
          <p className="mt-1 text-detail text-ink-soft">{t("cardNote")}</p>
        </section>
      ) : null}
    </div>
  );
}
