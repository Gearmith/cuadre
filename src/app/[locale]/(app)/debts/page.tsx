import { ChevronRight, HandCoins } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DebtRow } from "@/components/debt-row";
import { DebtSheetButton } from "@/components/debt-sheet";
import { Figure, Page, PageTitle } from "@/components/page";
import { Segments, segmentClass } from "@/components/segmented";
import { EmptyState } from "@/components/states";
import { FormAlert } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getDebts, getPrefs } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import type { DebtDirection } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("debts");
  return { title: t("title") };
}

export default async function DebtsPage({ searchParams }: PageProps<"/[locale]/debts">) {
  const [{ view, deleted }, locale, prefs, t, debts] = await Promise.all([
    searchParams,
    getLocale(),
    getPrefs(),
    getTranslations(),
    getDebts(),
  ]);
  const direction: DebtDirection = view === "owed_to_me" ? "owed_to_me" : "i_owe";

  let totalIOwe = 0;
  let totalOwed = 0;
  for (const d of debts) {
    if (d.direction === "i_owe") totalIOwe += d.remaining;
    else totalOwed += d.remaining;
  }

  const list = debts.filter((d) => d.direction === direction);
  const open = list.filter((d) => d.remaining > 0);
  const settled = list.filter((d) => d.remaining <= 0);
  const money = { locale, currency: prefs.currency };

  const total = direction === "i_owe" ? totalIOwe : totalOwed;

  return (
    <Page
      head={
        <>
          <PageTitle title={t("debts.title")}>
            <DebtSheetButton defaultDirection={direction} />
          </PageTitle>
          <nav aria-label={t("debts.view")} className="mt-3 md:max-w-sm">
            <Segments columns={2}>
              {(["i_owe", "owed_to_me"] as const).map((key) => (
                <Link key={key} href={{ pathname: "/debts", query: key === "i_owe" ? {} : { view: key } }} aria-current={key === direction ? "page" : undefined} className={segmentClass(key === direction)}>
                  {t(key === "i_owe" ? "debts.iOwe" : "debts.owedToMe")}
                </Link>
              ))}
            </Segments>
          </nav>
          <div className="mt-4">
            <Figure label={t(direction === "i_owe" ? "debts.totalIOwe" : "debts.totalOwed")} value={formatMoney(total, locale, prefs.currency)} />
          </div>
        </>
      }
    >
      {deleted ? <FormAlert tone="success">{t("toast.debtDeleted")}</FormAlert> : null}

      {open.length ? (
        <ul className="lg:grid lg:grid-cols-2 lg:gap-x-10">
          {open.map((d) => (
            <li key={d.id} className="border-t border-line first:border-0 lg:nth-2:border-0">
              <DebtRow debt={d} today={prefs.today} {...money} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={HandCoins} title={t(direction === "i_owe" ? "debts.emptyIOwe" : "debts.emptyOwed")}>
          <p className="max-w-sm text-support text-ink-soft">{t("debts.emptyHint")}</p>
        </EmptyState>
      )}

      {settled.length ? (
        <details className="group rounded-cell bg-cell px-4">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
            {t("debts.settledSection", { count: settled.length })}
            <ChevronRight size={20} className="transition-transform duration-150 group-open:rotate-90" aria-hidden />
          </summary>
          <ul>
            {settled.map((d) => (
              <li key={d.id} className="border-t border-line">
                <DebtRow debt={d} today={prefs.today} {...money} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Page>
  );
}
