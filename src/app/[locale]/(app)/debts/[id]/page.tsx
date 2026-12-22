import { CircleAlert, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { DebtPlan } from "@/components/debt-plan";
import { DebtSheetButton, PaymentSheetButton } from "@/components/debt-sheet";
import { Money } from "@/components/money";
import { BackHeader, Figure, Hint, Page, SectionTitle } from "@/components/page";
import { ProgressBar } from "@/components/progress-bar";
import { buttonStyles } from "@/components/styles";
import { deleteDebt, deletePayment } from "@/lib/actions/debts";
import { isUuid } from "@/lib/actions/helpers";
import { formatShortDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { getDebt, getPrefs } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("debts");
  return { title: t("title") };
}

export default async function DebtPage({ params }: PageProps<"/[locale]/debts/[id]">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [locale, prefs, t, result] = await Promise.all([getLocale(), getPrefs(), getTranslations(), getDebt(id)]);
  if (!result) notFound();

  const { debt, payments } = result;
  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const money = { locale, currency: prefs.currency };
  const pct = Math.min(100, Math.round((debt.paid / debt.amount) * 100));
  const settled = debt.remaining <= 0;
  const overdue = !settled && debt.due_on !== null && debt.due_on < prefs.today;
  const iOwe = debt.direction === "i_owe";

  return (
    <Page
      head={
        <>
          <BackHeader href={iOwe ? "/debts" : { pathname: "/debts", query: { view: "owed_to_me" } }} label={t("debts.back")} title={debt.person}>
            <DebtSheetButton debt={debt} />
          </BackHeader>
          <div className="mt-4 md:max-w-2xl">
            <Figure label={t(settled ? "debts.settled" : iOwe ? "debts.youOwe" : "debts.theyOwe")} value={fmt(debt.remaining)} />
            <ProgressBar thick className="mt-3 mb-2.5" percent={pct} label={t("debts.progress", { percent: pct })} tone="plain" />
            <p className="num text-support">{t("debts.paidOf", { paid: fmt(debt.paid), total: fmt(debt.amount) })}</p>
            <p className={`mt-1 text-support ${overdue ? "flex items-center gap-1.5 font-semibold text-danger" : "text-ink-soft"}`}>
              {overdue ? <CircleAlert size={18} aria-hidden /> : null}
              {debt.due_on && !settled
                ? t(overdue ? "debts.overdue" : "debts.dueOn", { date: formatShortDate(debt.due_on, locale) })
                : t("debts.created", { date: formatShortDate(debt.created_at.slice(0, 10), locale) })}
            </p>
            {debt.description ? <p className="mt-2 break-words">{debt.description}</p> : null}
            {!settled ? (
              <div className="mt-4">
                <PaymentSheetButton debt={debt} />
              </div>
            ) : null}
          </div>
        </>
      }
    >
      {!settled ? (
        <section aria-labelledby="interest">
          <SectionTitle
            id="interest"
            action={
              debt.interest_rate ? (
                <span className="num text-support font-semibold text-ink-soft">
                  {new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }).format(debt.interest_rate)} % {t(debt.rate_period === "monthly" ? "debts.monthly" : "debts.annual")}
                </span>
              ) : null
            }
          >
            {t("debts.interestSection")}
          </SectionTitle>
          {debt.interest_rate && debt.payment_amount ? (
            <DebtPlan
              key={`${debt.remaining}|${debt.payment_amount}`}
              remaining={debt.remaining}
              rate={debt.interest_rate}
              period={debt.rate_period}
              payment={debt.payment_amount}
              locale={locale}
              currency={prefs.currency}
              today={prefs.today}
            />
          ) : (
            <Hint>{t("debts.noPlan")}</Hint>
          )}
          {debt.interestPaid > 0 ? (
            <p className="mt-3 text-support text-ink-soft">
              {t("debts.interestPaid")}: <Money value={debt.interestPaid} {...money} className="font-semibold text-ink" />
            </p>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="payments" className="md:max-w-2xl">
        <SectionTitle id="payments">{t("debts.payments")}</SectionTitle>
        {payments.length ? (
          <ul>
            {payments.map((p) => (
              <li key={p.id} className="flex min-h-[62px] items-center gap-3 border-t border-line py-2 first:border-0">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{formatShortDate(p.paid_on, locale)}</p>
                  {p.note || p.interest > 0 ? (
                    <p className="text-detail break-words text-ink-soft">{[p.note, p.interest > 0 ? t("debts.paymentInterestRow", { amount: fmt(p.interest) }) : null].filter(Boolean).join(" · ")}</p>
                  ) : null}
                </div>
                <Money value={p.amount} {...money} />
                <ConfirmDelete
                  action={deletePayment}
                  fields={{ id: p.id }}
                  icon={<Trash2 size={20} strokeWidth={1.75} aria-hidden />}
                  label={<span className="sr-only">{t("debts.deletePayment", { amount: fmt(p.amount) })}</span>}
                  title={t("debts.confirmDeletePayment")}
                  question={t("debts.deletePaymentHint", { amount: fmt(p.amount) })}
                  triggerClassName="-mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-cell hover:text-danger"
                />
              </li>
            ))}
          </ul>
        ) : (
          <Hint>{t("debts.noPayments")}</Hint>
        )}
      </section>

      <div>
        <ConfirmDelete action={deleteDebt} fields={{ id: debt.id, locale }} label={t("debts.delete")} question={t("debts.confirmDelete")} triggerClassName={buttonStyles.dangerQuiet} />
      </div>
    </Page>
  );
}
