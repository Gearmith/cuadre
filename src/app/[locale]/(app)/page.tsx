import { ArrowLeftRight, ChartPie, ChevronRight, HandCoins, TrendingUp, UserRound } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { MiniCard } from "@/components/account-card";
import { AccountSheetButton, StarterAccounts } from "@/components/account-sheet";
import { AccountStack } from "@/components/account-stack";
import { BalanceHero } from "@/components/balance-hero";
import { BudgetRow } from "@/components/budget-row";
import { DebtRow } from "@/components/debt-row";
import { Ledger } from "@/components/ledger";
import { SectionTitle } from "@/components/page";
import { ProgressBar } from "@/components/progress-bar";
import { EmptyState } from "@/components/states";
import { textLink } from "@/components/styles";
import { AddButtons } from "@/components/tx-sheet";
import { FormAlert } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { groupAccounts } from "@/lib/accounts";
import { budgetOverview, NEAR_LIMIT } from "@/lib/budgets";
import { getAccounts, getBudgets, getDebts, getEntries, getPrefs, getTotals } from "@/lib/data";
import { formatDay, isMonthKey, monthOf, monthRange } from "@/lib/dates";
import { dayBalances } from "@/lib/day-balance";
import { formatMoney } from "@/lib/money";
import type { Transaction } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("summary");
  return { title: t("title") };
}

export default async function SummaryPage({ searchParams }: PageProps<"/[locale]">) {
  const [{ m, password }, locale, prefs, t] = await Promise.all([searchParams, getLocale(), getPrefs(), getTranslations()]);
  const currentMonth = monthOf(prefs.today);
  const month = isMonthKey(m) && m <= currentMonth ? m : currentMonth;
  const isCurrentMonth = month === currentMonth;
  const { start, end } = monthRange(month);

  // Sin fecha final: para saber cuánto había cada día hay que deshacer todo lo posterior.
  const [totals, since, debts, accounts, budgets] = await Promise.all([getTotals(), getEntries({ start }), getDebts(), getAccounts(), getBudgets()]);

  const entries = since.filter((e) => e.occurred_on <= end);
  const isTx = (e: (typeof since)[number]) => e.kind === "tx";
  const txs = entries.filter(isTx) as Transaction[];
  const balances = dayBalances(totals.balance, since.filter(isTx) as Transaction[], month, prefs.today);
  const nets = new Array<number>(balances.length).fill(0);
  let monthNet = 0;
  for (const tx of txs) {
    const signed = tx.type === "income" ? tx.amount : -tx.amount;
    monthNet += signed;
    const day = Number(tx.occurred_on.slice(8, 10));
    if (day <= nets.length) nets[day - 1] += signed;
  }

  const openDebts = debts.filter((d) => d.remaining > 0);
  const iOwe = openDebts.filter((d) => d.direction === "i_owe").reduce((s, d) => s + d.remaining, 0);
  const owedToMe = openDebts.filter((d) => d.direction === "owed_to_me").reduce((s, d) => s + d.remaining, 0);

  const overview = budgetOverview(txs, budgets);
  const topCategories = overview.rows.slice(0, 4);
  const budgetLeft = overview.limit - overview.spentInLimits;
  const budgetPercent = overview.limit ? Math.round((overview.spentInLimits / overview.limit) * 100) : 0;
  const groups = groupAccounts(accounts.filter((a) => !a.archived));
  const money = { locale, currency: prefs.currency };
  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const monthName = formatDay(start, locale, { month: "long" }).toLowerCase();
  const monthQuery = isCurrentMonth ? {} : { m: month };

  const accountsLink = groups.length ? (
    <Link href="/accounts" className={textLink}>
      {t("summary.seeAllAccounts")}
    </Link>
  ) : null;

  return (
    <div className="flex flex-1 flex-col">
      <div className="on-green -mx-5 -mt-[26px] overflow-x-clip rounded-b-[38px] px-5 pt-[26px] pb-4 max-md:bg-[linear-gradient(160deg,var(--green-1),var(--green-2))] md:m-0 md:overflow-visible md:p-0 md:pb-4">
        <BalanceHero
          key={`${month}|${prefs.today}`}
          month={month}
          total={totals.balance}
          balances={balances}
          nets={nets}
          monthNet={monthNet}
          actions={
            <>
              <AddButtons />
              <Link href="/settings" aria-label={t("nav.settings")} className="glass flex size-11 shrink-0 items-center justify-center rounded-full md:hidden">
                <UserRound size={21} strokeWidth={1.75} aria-hidden />
              </Link>
            </>
          }
        />
      </div>

      <div className="mt-6 flex flex-col gap-7 md:-mx-8 md:mt-0 md:flex-1 md:rounded-[28px] md:bg-bg md:px-8 md:py-7">
        {password === "updated" ? <FormAlert tone="success">{t("summary.passwordUpdated")}</FormAlert> : null}

        <div className="grid gap-7 lg:grid-cols-2 lg:gap-9 xl:grid-cols-3">
          <section aria-labelledby="accounts" className="min-w-0">
            <SectionTitle id="accounts" action={accountsLink}>
              {t("summary.accounts")}
            </SectionTitle>
            {groups.length ? (
              <>
                <ul className="scroll-x -mx-5 flex gap-2.5 px-5 pt-1 pb-3 md:hidden">
                  {groups.map(({ account, total }) => (
                    <li key={account.id} className="shrink-0">
                      <Link href={`/accounts/${account.id}`} className="block rounded-2xl active:brightness-90">
                        <MiniCard account={account} amount={fmt(total)} />
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 hidden md:block">
                  <AccountStack groups={groups} />
                </div>
              </>
            ) : (
              <div className="rounded-cell bg-cell p-5">
                <p className="font-semibold">{t("accounts.emptyTitle")}</p>
                <p className="mt-1 mb-4 text-ink-soft">{t("accounts.emptyBody")}</p>
                <StarterAccounts />
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-support text-ink-soft">
                  {t("accounts.orCustom")}
                  <AccountSheetButton variant="new" />
                </div>
              </div>
            )}
          </section>

          <Link href={{ pathname: "/budgets", query: monthQuery }} className="block rounded-cell bg-cell px-4 py-3.5 transition-colors duration-150 hover:bg-cell-hover md:hidden">
            <span className="flex items-center justify-between gap-3 font-semibold">
              <span className="flex items-center gap-2.5">
                <ChartPie size={22} strokeWidth={1.75} aria-hidden />
                {t("budgets.title")}
              </span>
              <ChevronRight size={20} aria-hidden />
            </span>
            {overview.limit ? (
              <>
                <ProgressBar className="mt-3 mb-2" percent={budgetPercent} label={t("budgets.progress", { percent: budgetPercent })} tone={budgetLeft < 0 ? "over" : budgetPercent >= NEAR_LIMIT ? "warn" : "plain"} />
                <span className="num flex flex-wrap justify-between gap-x-3 text-support">
                  <span>{t(budgetLeft < 0 ? "budgets.over" : "budgets.left", { amount: fmt(Math.abs(budgetLeft)) })}</span>
                  <span className="text-ink-soft">{t("budgets.ofLimit", { spent: fmt(overview.spentInLimits), limit: fmt(overview.limit) })}</span>
                </span>
              </>
            ) : (
              <span className="mt-1.5 block text-support text-ink-soft">{t("budgets.emptyHint")}</span>
            )}
          </Link>

          <section aria-labelledby="recent" className="min-w-0">
            <SectionTitle
              id="recent"
              action={
                entries.length ? (
                  <Link href={{ pathname: "/transactions", query: monthQuery }} className={textLink}>
                    {t("summary.seeAll")}
                  </Link>
                ) : null
              }
            >
              {t("summary.recent")}
            </SectionTitle>
            {entries.length ? (
              <Ledger flat entries={entries.slice(0, 5)} accounts={accounts} today={prefs.today} {...money} />
            ) : (
              <EmptyState icon={ArrowLeftRight} title={t("tx.empty", { month: monthName })}>
                <p className="text-support text-ink-soft">{t("tx.emptyHint")}</p>
              </EmptyState>
            )}
          </section>

          <section aria-labelledby="debts-summary" className="hidden min-w-0 md:block">
            <SectionTitle
              id="debts-summary"
              action={
                <Link href="/debts" className={textLink}>
                  {t("summary.seeDebts")}
                </Link>
              }
            >
              {t("debts.title")}
            </SectionTitle>
            {openDebts.length ? (
              <ul>
                {openDebts.slice(0, 4).map((d) => (
                  <li key={d.id} className="border-t border-line first:border-0">
                    <DebtRow debt={d} today={prefs.today} named {...money} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">{t("debts.none")}</p>
            )}
          </section>
        </div>

        {topCategories.length ? (
          <section aria-labelledby="where">
            <SectionTitle
              id="where"
              action={
                <Link href={{ pathname: "/budgets", query: monthQuery }} className={textLink}>
                  {t("budgets.see")}
                </Link>
              }
            >
              {t("budgets.where")}
            </SectionTitle>
            <ul className="md:grid md:grid-cols-2 md:gap-x-9">
              {topCategories.map((row) => (
                <li key={row.category} className="flex border-t border-line first:border-0 md:nth-2:border-0">
                  <BudgetRow row={row} month={month} isCurrentMonth={isCurrentMonth} {...money} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5 md:hidden">
          {[
            { href: "/planner", icon: TrendingUp, title: t("summary.howCard"), body: t("summary.howCardLink") },
            { href: "/debts", icon: HandCoins, title: t("debts.title"), body: iOwe ? t("summary.youOwe", { amount: fmt(iOwe) }) : owedToMe ? t("summary.owedToYou", { amount: fmt(owedToMe) }) : t("debts.none") },
          ].map(({ href, icon: Icon, title, body }) => (
            <Link key={href} href={href} className="flex min-h-28 flex-col gap-3 rounded-cell bg-cell p-4 transition-colors duration-150 hover:bg-cell-hover">
              <Icon size={24} strokeWidth={1.75} aria-hidden />
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="num block text-detail text-ink-soft">{body}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
