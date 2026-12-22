import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { AccountSwatch } from "@/components/account-picker";
import { AccountSheetButton, StarterAccounts } from "@/components/account-sheet";
import { AccountsView } from "@/components/accounts-view";
import { GoalProgress } from "@/components/goal-progress";
import { Page, PageTitle, SectionTitle } from "@/components/page";
import { FormAlert } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { groupAccounts } from "@/lib/accounts";
import { getAccounts, getPrefs } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import { fullBalance } from "@/lib/usd";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("accounts");
  return { title: t("title") };
}

export default async function AccountsPage({ searchParams }: PageProps<"/[locale]/accounts">) {
  const [{ deleted }, locale, prefs, t, accounts] = await Promise.all([searchParams, getLocale(), getPrefs(), getTranslations(), getAccounts()]);
  const active = groupAccounts(accounts.filter((a) => !a.archived));
  const pockets = active.flatMap(({ account, pockets }) => pockets.map((pocket) => ({ pocket, parent: account.name })));
  const archived = accounts.filter((a) => a.archived && !a.parent_id);
  const money = { locale, currency: prefs.currency };
  const fmt = (v: number) => formatMoney(v, locale, prefs.currency);

  return (
    <Page head={<PageTitle title={t("accounts.title")}>{active.length ? <AccountSheetButton variant="new" /> : null}</PageTitle>}>
      {deleted ? <FormAlert tone="success">{t("toast.accountDeleted")}</FormAlert> : null}

      {active.length ? (
        <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
          <section aria-label={t("accounts.title")} className="min-w-0">
            <AccountsView groups={active} />
          </section>
          {pockets.length ? (
            <section aria-labelledby="pockets" className="min-w-0">
              <SectionTitle id="pockets">{t("accounts.pocketsOf")}</SectionTitle>
              <ul>
                {pockets.map(({ pocket, parent }) => (
                  <li key={pocket.id} className="border-t border-line first:border-0">
                    <Link href={`/accounts/${pocket.id}`} className="flex min-h-[62px] flex-col justify-center gap-2 rounded-lg py-3 transition-colors duration-150 hover:bg-cell">
                      <span className="flex items-center gap-3">
                        <AccountSwatch account={pocket} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{pocket.name}</span>
                          <span className="block truncate text-detail text-ink-soft">{t("accounts.pocketIn", { account: parent })}</span>
                        </span>
                        <span className="num">{fmt(pocket.balance)}</span>
                      </span>
                      <GoalProgress account={pocket} today={prefs.today} compact {...money} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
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

      {archived.length ? (
        <details className="group rounded-cell bg-cell px-4">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
            {t("accounts.archivedSection", { count: archived.length })}
            <ChevronRight size={20} className="transition-transform duration-150 group-open:rotate-90" aria-hidden />
          </summary>
          <ul>
            {archived.map((a) => (
              <li key={a.id} className="border-t border-line">
                <Link href={`/accounts/${a.id}`} className="flex min-h-14 items-center justify-between gap-3">
                  <span className="truncate">{a.name}</span>
                  <span className="num text-ink-soft">{fmt(fullBalance(a))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Page>
  );
}
