import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { TransactionsView } from "@/components/transactions-view";
import { entryNames } from "@/lib/accounts";
import { getAccounts, getEntries, getToday } from "@/lib/data";
import { isMonthKey, monthOf } from "@/lib/dates";
import { matchEntries, periodRange, readFilters } from "@/lib/entry-search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tx");
  return { title: t("title") };
}

export default async function TransactionsPage({ searchParams }: PageProps<"/[locale]/transactions">) {
  const [params, today, t] = await Promise.all([searchParams, getToday(), getTranslations()]);
  const currentMonth = monthOf(today);
  const month = isMonthKey(params.m) && params.m <= currentMonth ? params.m : currentMonth;
  const filters = readFilters(params);
  const [all, accounts] = await Promise.all([
    getEntries({ ...periodRange(filters.period, month, today), accountId: filters.accountId ?? undefined }),
    getAccounts(),
  ]);
  // El tipo lo filtra la pantalla, para cambiarlo sin esperar. Con categoría no: "Otros" existe en ambos tipos.
  const entries = matchEntries(all, filters.category ? filters : { ...filters, type: "all" }, entryNames(accounts, (type, key) => t(`categories.${type}.${key}`)));
  return <TransactionsView entries={entries} accounts={accounts} />;
}
