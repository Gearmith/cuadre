import { ArrowLeftRight, Download, Search } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { EntrySearch } from "@/components/entry-search";
import { Ledger } from "@/components/ledger";
import { Money } from "@/components/money";
import { MonthSwitcher } from "@/components/month-switcher";
import { Page, PageTitle } from "@/components/page";
import { Segments, segmentClass } from "@/components/segmented";
import { EmptyState } from "@/components/states";
import { buttonStyles } from "@/components/styles";
import { AddButtons } from "@/components/tx-sheet";
import { Link } from "@/i18n/navigation";
import { entryNames } from "@/lib/accounts";
import { formatDay, isMonthKey, monthOf } from "@/lib/dates";
import { getAccounts, getEntries, getPrefs } from "@/lib/data";
import { ENTRY_TYPES, filterQuery, isSearching, matchEntries, periodRange, readFilters, type EntryType } from "@/lib/entry-search";

/** Más filas harían lenta la pantalla; el CSV siempre lleva todas. */
const MAX_ROWS = 300;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tx");
  return { title: t("title") };
}

export default async function TransactionsPage({ searchParams }: PageProps<"/[locale]/transactions">) {
  const [params, locale, prefs, t] = await Promise.all([searchParams, getLocale(), getPrefs(), getTranslations()]);
  const currentMonth = monthOf(prefs.today);
  const month = isMonthKey(params.m) && params.m <= currentMonth ? params.m : currentMonth;
  const filters = readFilters(params);
  const filter = filters.type;
  const searching = isSearching(filters);

  const [all, accounts] = await Promise.all([
    getEntries({ ...periodRange(filters.period, month, prefs.today), accountId: filters.accountId ?? undefined }),
    getAccounts(),
  ]);
  const shown = matchEntries(all, filters, entryNames(accounts, (type, key) => t(`categories.${type}.${key}`)));

  let totalIn = 0;
  let totalOut = 0;
  // Al buscar, los totales son de lo encontrado; si no, del mes completo.
  for (const e of searching ? shown : all) {
    if (e.kind !== "tx") continue;
    if (e.type === "income") totalIn += e.amount;
    else totalOut += e.amount;
  }

  const money = { locale, currency: prefs.currency };
  const monthName = formatDay(`${month}-01`, locale, { month: "long" }).toLowerCase();
  const filterLabels: Record<EntryType, string> = { all: t("tx.all"), expense: t("tx.expenses"), income: t("tx.incomes"), transfer: t("tx.moves") };
  const monthQuery: Record<string, string> = month === currentMonth ? {} : { m: month };
  // Al cambiar de tipo, una categoría del otro tipo ya no aplica.
  const query = (type: EntryType) => ({ ...monthQuery, ...filterQuery({ ...filters, type, category: type === filter ? filters.category : null }) });
  const exportQuery = new URLSearchParams({ m: month, ...filterQuery(filters) });
  const usesMonth = filters.period === "month" || filters.period === "3m";

  const maxTotal = Math.max(totalIn, totalOut, 1);

  return (
    <Page
      head={
        <>
          <PageTitle title={t("tx.title")}>
            <AddButtons />
          </PageTitle>
          <div className="mt-1.5">
            {usesMonth ? (
              <MonthSwitcher month={month} currentMonth={currentMonth} locale={locale} basePath="/transactions" query={filterQuery(filters)} />
            ) : (
              <p className="flex min-h-11 items-center font-semibold">{t(`tx.periods.${filters.period}`)}</p>
            )}
          </div>
          {(searching ? shown : all).length ? (
            <dl className="mt-2 flex flex-col gap-2 md:max-w-2xl">
              {[
                { label: t("summary.in"), value: totalIn, bar: "bg-primary" },
                { label: t("summary.out"), value: totalOut, bar: "bg-ink md:bg-ink-soft" },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-3">
                  <dt className="w-14 shrink-0">{row.label}</dt>
                  <dd className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="h-2.5 flex-1" aria-hidden>
                      <span className={`block h-full rounded-full ${row.bar}`} style={{ width: `${row.value ? Math.max(2, (row.value / maxTotal) * 100) : 0}%` }} />
                    </span>
                    <Money value={row.value} {...money} className="font-semibold" />
                  </dd>
                </div>
              ))}
              <div className="flex justify-between text-support">
                <dt className="text-ink-soft">{t("tx.net")}</dt>
                <dd>
                  <Money value={totalIn - totalOut} {...money} tone="signed" />
                </dd>
              </div>
            </dl>
          ) : null}
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <nav aria-label={t("tx.filter")} className="md:max-w-[34rem]">
          <Segments columns={4}>
            {ENTRY_TYPES.map((f) => (
              <Link key={f} href={{ pathname: "/transactions", query: query(f) }} aria-current={filter === f ? "page" : undefined} className={segmentClass(filter === f)}>
                {filterLabels[f]}
              </Link>
            ))}
          </Segments>
        </nav>
        <EntrySearch filters={filters} accounts={accounts} month={month === currentMonth ? null : month} locale={locale} />
      {searching || shown.length ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p role="status" className="font-semibold">
            {t("tx.results", { count: shown.length })}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {searching ? (
              <Link href={{ pathname: "/transactions", query: { ...monthQuery, ...(filter === "all" ? {} : { type: filter }) } }} className={buttonStyles.quiet}>
                {t("tx.clear")}
              </Link>
            ) : null}
            {shown.length ? (
              <a href={`/${locale}/transactions/export?${exportQuery}`} download className={buttonStyles.quiet}>
                <Download size={18} aria-hidden />
                {t("tx.export")}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
      </div>

      {shown.length ? (
        <>
          {shown.length > MAX_ROWS ? <p className="text-support text-ink-soft">{t("tx.capped", { shown: MAX_ROWS, count: shown.length })}</p> : null}
          <Ledger entries={shown.slice(0, MAX_ROWS)} accounts={accounts} today={prefs.today} headingLevel="h2" {...money} />
        </>
      ) : searching ? (
        <EmptyState icon={Search} title={t("tx.noResults")}>
          <p className="text-support text-ink-soft">{t("tx.noResultsHint")}</p>
          {filters.period === "all" ? null : (
            <Link href={{ pathname: "/transactions", query: { ...monthQuery, ...filterQuery({ ...filters, period: "all" }) } }} className={buttonStyles.secondary}>
              {t("tx.searchAll")}
            </Link>
          )}
        </EmptyState>
      ) : (
        <EmptyState
          icon={ArrowLeftRight}
          title={
            filter === "all"
              ? t("tx.empty", { month: monthName })
              : t("tx.emptyFilter", { kind: (filter === "transfer" ? t("tx.emptyMoves") : filterLabels[filter]).toLowerCase(), month: monthName })
          }
        >
          <p className="text-support text-ink-soft">{t("tx.emptyHint")}</p>
        </EmptyState>
      )}
    </Page>
  );
}
