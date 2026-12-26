"use client";

import { ArrowLeftRight, Download, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { formatDay, isMonthKey, monthOf } from "@/lib/dates";
import { ENTRY_TYPES, filterQuery, isSearching, matchesType, readFilters, type EntryType } from "@/lib/entry-search";
import type { Account, Entry } from "@/lib/types";
import { EntrySearch } from "./entry-search";
import { Ledger } from "./ledger";
import { Live, LiveLink, useLiveNav } from "./live-nav";
import { Money } from "./money";
import { MonthSwitcher } from "./month-switcher";
import { Page, PageTitle } from "./page";
import { usePrefs } from "./prefs";
import { Segments, segmentClass } from "./segmented";
import { FigureSkeleton, RowsSkeleton } from "./skeletons";
import { EmptyState } from "./states";
import { buttonStyles } from "./styles";
import { AddButtons } from "./tx-sheet";

/** Más filas harían lenta la pantalla; el CSV siempre lleva todas. */
const MAX_ROWS = 300;

/** Movimientos. `entries` ya cumple todos los filtros menos el tipo, que se aplica aquí al instante. */
export function TransactionsView({ entries: all, accounts }: { entries: Entry[]; accounts: Account[] }) {
  const t = useTranslations();
  const { locale, currency, today } = usePrefs();
  const { target } = useLiveNav();
  const committed = Object.fromEntries(useSearchParams());
  const params: Record<string, string> = target?.query ?? committed;
  const currentMonth = monthOf(today);
  const month = isMonthKey(params.m) && params.m <= currentMonth ? params.m : currentMonth;
  const filters = readFilters(params);
  const filter = filters.type;
  const searching = isSearching(filters);
  const shown = all.filter((e) => matchesType(e, filter));

  let totalIn = 0;
  let totalOut = 0;
  // Al buscar, los totales son de lo encontrado; si no, del mes completo.
  for (const e of searching ? shown : all) {
    if (e.kind !== "tx") continue;
    if (e.type === "income") totalIn += e.amount;
    else totalOut += e.amount;
  }

  const money = { locale, currency };
  const monthName = formatDay(`${month}-01`, locale, { month: "long" }).toLowerCase();
  const filterLabels: Record<EntryType, string> = { all: t("tx.all"), expense: t("tx.expenses"), income: t("tx.incomes"), transfer: t("tx.moves") };
  const monthQuery: Record<string, string> = month === currentMonth ? {} : { m: month };
  // Al cambiar de tipo, una categoría del otro tipo ya no aplica.
  const query = (type: EntryType) => ({ ...monthQuery, ...filterQuery({ ...filters, type, category: type === filter ? filters.category : null }) });
  const exportQuery = new URLSearchParams({ m: month, ...filterQuery(filters) });
  const usesMonth = filters.period === "month" || filters.period === "3m";

  // Los movimientos de los demás tipos ya están aquí, salvo si se busca una categoría o viene otro mes en camino.
  const canSwitchType = !target && !filters.category;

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
          <Live fallback={<div className="mt-2"><FigureSkeleton /></div>}>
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
          </Live>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <nav aria-label={t("tx.filter")} className="md:max-w-[34rem]">
          <Segments columns={4} active={ENTRY_TYPES.indexOf(filter)}>
            {ENTRY_TYPES.map((f) => (
              <LiveLink key={f} prefetch={false} href={{ pathname: "/transactions", query: query(f) }} local={canSwitchType} aria-current={filter === f ? "page" : undefined} className={segmentClass(filter === f)}>
                {filterLabels[f]}
              </LiveLink>
            ))}
          </Segments>
        </nav>
        <EntrySearch filters={filters} accounts={accounts} month={month === currentMonth ? null : month} locale={locale} />
      {!target && (searching || shown.length) ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p role="status" className="font-semibold">
            {t("tx.results", { count: shown.length })}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {searching ? (
              <LiveLink href={{ pathname: "/transactions", query: { ...monthQuery, ...(filter === "all" ? {} : { type: filter }) } }} className={buttonStyles.quiet}>
                {t("tx.clear")}
              </LiveLink>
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

      <Live fallback={<RowsSkeleton rows={8} />}>
        {shown.length ? (
          <>
            {shown.length > MAX_ROWS ? <p className="text-support text-ink-soft">{t("tx.capped", { shown: MAX_ROWS, count: shown.length })}</p> : null}
            <Ledger entries={shown.slice(0, MAX_ROWS)} accounts={accounts} today={today} headingLevel="h2" {...money} />
          </>
        ) : searching ? (
          <EmptyState icon={Search} title={t("tx.noResults")}>
            <p className="text-support text-ink-soft">{t("tx.noResultsHint")}</p>
            {filters.period === "all" ? null : (
              <LiveLink href={{ pathname: "/transactions", query: { ...monthQuery, ...filterQuery({ ...filters, period: "all" }) } }} className={buttonStyles.secondary}>
                {t("tx.searchAll")}
              </LiveLink>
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
      </Live>
    </Page>
  );
}
