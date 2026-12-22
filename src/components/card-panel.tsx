import { CircleAlert, CircleCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cardCycle, cardDeltas, cardStatement } from "@/lib/cards";
import { getEntries } from "@/lib/data";
import { formatDay } from "@/lib/dates";
import { amountToInput, formatMoney } from "@/lib/money";
import { formatUsd, fullBalance, usdToCop } from "@/lib/usd";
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

  if (limit === null && !hasCycle && account.usd_balance === null) {
    return (
      <section>
        <h2 className="text-section">{t("cardSetupTitle")}</h2>
        <p className="mt-1.5 mb-4 text-ink-soft">{t("cardSetupBody")}</p>
        <AccountSheetButton variant="edit" account={account} label={t("cardSetup")} primary className="min-h-[52px] w-full md:w-auto" />
      </section>
    );
  }

  const cycle = hasCycle ? cardCycle(today, statementDay, paymentDay) : null;
  const since = cycle ? (await getEntries({ start: cycle.lastCut, accountId: account.id })).filter((e) => e.occurred_on > cycle.lastCut) : [];
  const statement = cardStatement(account.balance, cardDeltas(since, account.id, "cop"));
  const hasUsd = account.usd_balance !== null;
  const usdStatement = cardStatement(account.usd_balance ?? 0, cardDeltas(since, account.id, "usd"));
  const usdOwed = Math.max(0, -(account.usd_balance ?? 0));
  const usd = (v: number) => formatUsd(v, locale);
  const approx = (v: number) => (account.usd_rate && v ? t("usdApprox", { amount: fmt(usdToCop(v, account.usd_rate)) }) : null);
  const toPay = statement.toPay > 0 || usdStatement.toPay > 0;
  const overdue = cycle !== null && toPay && cycle.due < today;
  const daysLeft = cycle ? Math.round((Date.parse(cycle.due) - Date.parse(today)) / 86_400_000) : 0;

  const owed = Math.max(0, -account.balance);
  // El cupo es uno solo: cuenta los pesos y los dólares.
  const used = Math.max(0, -fullBalance(account));
  const available = limit === null ? 0 : limit - used;
  const percent = limit === null ? 0 : Math.round((used / limit) * 100);
  const canPay = owed > 0 && !account.archived;
  const canPayUsd = usdOwed > 0 && !account.archived;
  const payButtons = (statementDue: number, usdDue: number) =>
    canPay || canPayUsd ? (
      <div className={`grid gap-2 ${canPay && canPayUsd ? "sm:grid-cols-2" : ""}`}>
        {canPay ? <PayCardButton cardId={account.id} statement={statementDue} owed={owed} label={hasUsd ? t("payCop") : undefined} /> : null}
        {canPayUsd ? <PayCardButton cardId={account.id} statement={usdDue} owed={usdOwed} usd={{ rate: account.usd_rate }} label={t("payUsd")} /> : null}
      </div>
    ) : null;
  const perCurrency = (cop: number, dollars: number) => (
    <dl className="mt-1">
      {[
        { label: t("copOwed"), value: fmt(cop), note: null },
        { label: t("usdOwed"), value: usd(dollars), note: approx(dollars) },
      ].map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-3 py-1">
          <dt>{row.label}</dt>
          <dd className="num text-right">
            <span className="block text-section">{row.value}</span>
            {row.note ? <span className="block text-detail text-ink-soft">{row.note}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );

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
          {hasUsd ? perCurrency(statement.toPay, usdStatement.toPay) : <p className="figure mt-0.5 text-title font-semibold!">{fmt(statement.toPay)}</p>}
          <p className="mt-0.5 text-support">
            {toPay ? t(overdue ? "cardOverdue" : "cardDue", { date: day(cycle.due), days: daysLeft }) : t("cardUpToDate")}
          </p>
          {canPay || canPayUsd ? <div className="mt-3.5">{payButtons(statement.toPay, usdStatement.toPay)}</div> : null}
        </section>
      ) : (
        payButtons(0, 0)
      )}

      {hasUsd ? <p className="num text-detail text-ink-soft">{account.usd_rate ? t("trmToday", { rate: `$${amountToInput(account.usd_rate, locale)}` }) : t("trmMissing")}</p> : null}

      {limit !== null ? (
        <section>
          <p className="flex flex-wrap justify-between gap-x-2.5 font-semibold">
            <span>{t(available < 0 ? "cardOverLimit" : "cardAvailable")}</span>
            <span className={`num ${available < 0 ? "text-danger" : ""}`}>{fmt(Math.abs(available))}</span>
          </p>
          <ProgressBar thick className="mt-2 mb-1.5" percent={percent} label={t("cardUsed", { used: fmt(used), percent, limit: fmt(limit) })} tone={available < 0 ? "over" : percent >= 85 ? "warn" : "plain"} />
          <p className="num text-detail text-ink-soft">{t("cardUsed", { used: fmt(used), percent, limit: fmt(limit) })}</p>
        </section>
      ) : null}

      {cycle ? (
        <section>
          <p className="flex flex-wrap items-baseline justify-between gap-x-2.5">
            <span className="text-[1.25rem] font-bold tracking-[-0.02em]">{t("cardNew")}</span>
            {hasUsd ? null : <span className="num font-semibold">{fmt(statement.newCharges)}</span>}
          </p>
          {hasUsd ? perCurrency(statement.newCharges, usdStatement.newCharges) : null}
          <p className="mt-1 text-detail text-ink-soft">{t("cardNextCut", { date: day(cycle.nextCut) })}</p>
          <p className="mt-1 text-detail text-ink-soft">{t("cardNote")}</p>
        </section>
      ) : null}
    </div>
  );
}
