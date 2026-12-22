import { ChevronRight, HandCoins } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DebtRow } from "@/components/debt-row";
import { DebtsView } from "@/components/debts-view";
import { EmptyState } from "@/components/states";
import { FormAlert } from "@/components/ui";
import { getDebts, getPrefs } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import type { DebtDirection } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("debts");
  return { title: t("title") };
}

export default async function DebtsPage({ searchParams }: PageProps<"/[locale]/debts">) {
  const [{ deleted }, locale, prefs, t, debts] = await Promise.all([
    searchParams,
    getLocale(),
    getPrefs(),
    getTranslations(),
    getDebts(),
  ]);

  let totalIOwe = 0;
  let totalOwed = 0;
  for (const d of debts) {
    if (d.direction === "i_owe") totalIOwe += d.remaining;
    else totalOwed += d.remaining;
  }

  const money = { locale, currency: prefs.currency };

  const renderList = (direction: DebtDirection) => {
    const list = debts.filter((d) => d.direction === direction);
    const open = list.filter((d) => d.remaining > 0);
    const settled = list.filter((d) => d.remaining <= 0);
    return (
      <>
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
      </>
    );
  };

  return (
    <DebtsView
      totals={{ i_owe: formatMoney(totalIOwe, locale, prefs.currency), owed_to_me: formatMoney(totalOwed, locale, prefs.currency) }}
      lists={{ i_owe: renderList("i_owe"), owed_to_me: renderList("owed_to_me") }}
      notice={deleted ? <FormAlert tone="success">{t("toast.debtDeleted")}</FormAlert> : null}
    />
  );
}
