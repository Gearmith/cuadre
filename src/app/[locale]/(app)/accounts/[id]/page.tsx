import { ArrowLeftRight } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { AccountHero } from "@/components/account-card";
import { AccountSwatch } from "@/components/account-picker";
import { AccountSheetButton } from "@/components/account-sheet";
import { CardPanel } from "@/components/card-panel";
import { ConfirmDelete } from "@/components/confirm-delete";
import { GoalProgress } from "@/components/goal-progress";
import { Ledger } from "@/components/ledger";
import { Live } from "@/components/live-nav";
import { MonthSwitcher } from "@/components/month-switcher";
import { BackHeader, Hint, Page, SectionTitle } from "@/components/page";
import { RowsSkeleton } from "@/components/skeletons";
import { EmptyState } from "@/components/states";
import { buttonStyles } from "@/components/styles";
import { MoveMoneyButton, QuickActions, RegisterYieldButton } from "@/components/tx-sheet";
import { yieldFor } from "@/lib/finance";
import { Link } from "@/i18n/navigation";
import { archiveAccount, deleteAccount } from "@/lib/actions/accounts";
import { isUuid } from "@/lib/actions/helpers";
import { formatDay, isMonthKey, monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatUsd, fullBalance, missingRate } from "@/lib/usd";
import { getAccounts, getMonthEntries, getPrefs, getToday } from "@/lib/data";

export async function generateMetadata({ params }: PageProps<"/[locale]/accounts/[id]">): Promise<Metadata> {
  const { id } = await params;
  const accounts = isUuid(id) ? await getAccounts() : [];
  return { title: accounts.find((a) => a.id === id)?.name ?? "" };
}

export default async function AccountPage({ params, searchParams }: PageProps<"/[locale]/accounts/[id]">) {
  const [{ id }, { m }, today] = await Promise.all([params, searchParams, getToday()]);
  if (!isUuid(id)) notFound();
  const currentMonth = monthOf(today);
  const month = isMonthKey(m) && m <= currentMonth ? m : currentMonth;
  const [locale, prefs, t, accounts, entries] = await Promise.all([getLocale(), getPrefs(), getTranslations(), getAccounts(), getMonthEntries(month, id)]);
  const account = accounts.find((a) => a.id === id);
  if (!account) notFound();

  const parent = account.parent_id ? accounts.find((a) => a.id === account.parent_id) : undefined;
  const pockets = accounts.filter((a) => a.parent_id === id && !a.archived);
  const inPockets = pockets.reduce((s, p) => s + p.balance, 0);
  const total = fullBalance(account) + inPockets;
  const money = { locale, currency: prefs.currency };
  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);
  const monthName = formatDay(`${month}-01`, locale, { month: "long" }).toLowerCase();
  // Rendimiento sólo sobre el saldo propio (los bolsillos tienen su propia tasa).
  const yields = yieldFor(Math.max(account.balance, 0), account.interest_rate ?? 0);
  const pct = (v: number) => new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 2 }).format(v) + " %";

  const isCard = account.kind === "credit";
  const hasUsd = account.usd_balance !== null;

  return (
    <Page
      head={
        <>
          <BackHeader href={parent ? `/accounts/${parent.id}` : "/accounts"} label={parent ? t("accounts.backTo", { account: parent.name }) : t("accounts.back")} title={account.name}>
            <AccountSheetButton variant="edit" account={account} label={t("accounts.editShort")} />
          </BackHeader>
          <div className="mt-4 md:max-w-lg">
            <AccountHero
              account={account}
              label={t(isCard ? (missingRate(account) ? "accounts.owedNoUsd" : hasUsd ? "accounts.owedTotal" : "accounts.owedToday") : pockets.length ? "accounts.balance" : "accounts.available")}
              amount={fmt(isCard ? Math.max(0, -total) : total)}
            >
              {pockets.length ? (
                <p className="num mt-2 text-support">{t("accounts.split", { available: fmt(account.balance), pockets: fmt(inPockets) })}</p>
              ) : null}
              {hasUsd ? (
                <p className="num mt-2 text-support">
                  {t("accounts.usdSplit", { cop: fmt(Math.max(0, -account.balance)), usd: formatUsd(Math.max(0, -(account.usd_balance ?? 0)), locale) })}
                </p>
              ) : null}
            </AccountHero>
          </div>
          {account.archived ? <p className="mt-3 text-ink-soft">{t("accounts.archivedNote")}</p> : null}
          {!account.archived && !isCard ? <QuickActions accountId={account.id} className="mt-3 md:max-w-lg" /> : null}
        </>
      }
    >
      <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-7">
          {isCard ? <CardPanel account={account} today={prefs.today} {...money} /> : null}

          {account.kind === "pocket" ? (
            <section aria-labelledby="goal">
              <SectionTitle id="goal">{t("accounts.goal")}</SectionTitle>
              {account.goal_amount !== null ? <GoalProgress account={account} today={prefs.today} {...money} /> : <Hint>{t("accounts.noGoal")}</Hint>}
              {!account.archived ? (
                <div className="mt-3">
                  <MoveMoneyButton to={account.id} from={account.parent_id ?? undefined} label={t("accounts.addMoney")} />
                </div>
              ) : null}
            </section>
          ) : null}

          {account.kind !== "pocket" && !isCard && !account.archived ? (
            <section aria-labelledby="pockets">
              <SectionTitle id="pockets">{t("accounts.pocketsOf")}</SectionTitle>
              {pockets.length ? (
                <ul className="mb-3">
                  {pockets.map((p) => (
                    <li key={p.id} className="border-t border-line first:border-0">
                      <Link href={`/accounts/${p.id}`} className="flex min-h-[62px] flex-col justify-center gap-2 rounded-lg py-3 transition-colors duration-150 hover:bg-cell">
                        <span className="flex items-center gap-3">
                          <AccountSwatch account={p} />
                          <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                          <span className="num">{fmt(p.balance)}</span>
                        </span>
                        <GoalProgress account={p} today={prefs.today} compact {...money} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-3 text-ink-soft">{t("accounts.noPockets")}</p>
              )}
              <AccountSheetButton variant="pocket" parentId={account.id} parentColor={account.color} />
            </section>
          ) : null}

          {!isCard && !account.archived ? (
            <section aria-labelledby="yields">
              <SectionTitle id="yields" action={account.interest_rate ? <span className="num font-semibold text-ink-soft">{t("accounts.rateBadge", { rate: pct(account.interest_rate) })}</span> : null}>
                {t("accounts.yields")}
              </SectionTitle>
              {account.interest_rate ? (
                <>
                  <dl>
                    {[
                      { label: t("accounts.yieldDay"), value: yields.daily },
                      { label: t("accounts.yieldMonth"), value: yields.monthly },
                      { label: t("accounts.yieldYear"), value: yields.yearly },
                    ].map((y) => (
                      <div key={y.label} className="flex min-h-[50px] items-center justify-between gap-3 border-t border-line first:border-0">
                        <dt>{y.label}</dt>
                        <dd className="num font-semibold text-income">+{fmt(y.value)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mb-3 text-detail text-ink-soft">{t("accounts.yieldNote")}</p>
                  <RegisterYieldButton accountId={account.id} amount={yields.monthly} note={t("accounts.yields")} />
                </>
              ) : (
                <Hint>{t("accounts.noRate")}</Hint>
              )}
            </section>
          ) : null}
        </div>

        <section aria-labelledby="movements" className="min-w-0">
          <SectionTitle id="movements" action={<MonthSwitcher month={month} currentMonth={currentMonth} locale={locale} basePath={`/accounts/${id}`} />}>
            {t("tx.title")}
          </SectionTitle>
          <Live fallback={<RowsSkeleton />}>
            {entries.length ? (
              <Ledger entries={entries} accounts={accounts} today={prefs.today} focusAccountId={id} {...money} />
            ) : (
              <EmptyState icon={ArrowLeftRight} title={t("accounts.noMovements", { month: monthName })} />
            )}
          </Live>
        </section>
      </div>

      <section className="flex flex-col gap-2 sm:flex-row">
        <ConfirmDelete
          action={archiveAccount}
          fields={{ id: account.id, archived: account.archived ? "false" : "true" }}
          label={t(account.archived ? "accounts.restore" : "accounts.archive")}
          question={t(account.archived ? "accounts.confirmRestore" : "accounts.confirmArchive")}
          confirmLabel={t(account.archived ? "accounts.restore" : "accounts.archive")}
          triggerClassName={buttonStyles.secondary}
        />
        <ConfirmDelete
          action={deleteAccount}
          fields={{ id: account.id, locale }}
          label={t("accounts.delete")}
          question={t("accounts.confirmDelete")}
          triggerClassName={buttonStyles.dangerQuiet}
        />
      </section>
    </Page>
  );
}
