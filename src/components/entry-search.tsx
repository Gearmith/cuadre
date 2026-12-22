"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { accountLabel } from "@/lib/accounts";
import { CATEGORIES } from "@/lib/categories";
import { filterQuery, PERIODS, readFilters, type EntryFilters } from "@/lib/entry-search";
import type { Account } from "@/lib/types";
import { useLiveNav } from "./live-nav";
import { buttonStyles, inputClass } from "./styles";

/** Buscador de movimientos. Todo vive en la URL: se puede compartir, guardar o volver atrás. */
export function EntrySearch({ filters, accounts, month, locale }: { filters: EntryFilters; accounts: Account[]; month: string | null; locale: string }) {
  const { go } = useLiveNav();
  const t = useTranslations();
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const account = filters.accountId ? byId.get(filters.accountId) : undefined;
  const type = filters.type === "income" || (filters.category && !CATEGORIES.expense.some((c) => c.key === filters.category)) ? "income" : "expense";
  const active = [
    filters.period === "month" ? "" : t(`tx.periods.${filters.period}`),
    filters.category ? t(`categories.${type}.${filters.category}`) : "",
    account ? accountLabel(account, byId) : "",
  ].filter(Boolean);
  const categories =
    filters.type === "transfer" ? [] : filters.type === "all" ? (["expense", "income"] as const) : [filters.type];

  return (
    <Form
      // Los campos no controlados se reinician cuando cambian los filtros desde un enlace.
      key={JSON.stringify({ ...filters, type: null })}
      action={`/${locale}/transactions`}
      onSubmit={(e) => {
        e.preventDefault();
        const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        go({ pathname: "/transactions", query: { ...(values.m ? { m: values.m } : {}), ...filterQuery(readFilters(values)) } });
      }}
      role="search"
      className="flex flex-col gap-3"
    >
      {month ? <input type="hidden" name="m" value={month} /> : null}
      {filters.type === "all" ? null : <input type="hidden" name="type" value={filters.type} />}
      <div className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={80}
          enterKeyHint="search"
          aria-label={t("tx.search")}
          placeholder={t("tx.searchPlaceholder")}
          className={`${inputClass} min-w-0 flex-1`}
        />
        <button type="submit" className={`${buttonStyles.secondary} min-h-[50px] shrink-0`}>
          <Search size={18} strokeWidth={1.75} aria-hidden />
          <span className="sr-only sm:not-sr-only">{t("tx.search")}</span>
        </button>
      </div>
      <details className="rounded-cell bg-cell">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 text-support font-semibold">
          <SlidersHorizontal size={18} strokeWidth={1.75} className="shrink-0" aria-hidden />
          {t("tx.filters")}
          {active.length ? <span className="min-w-0 truncate font-normal text-ink-soft">{active.join(" · ")}</span> : null}
        </summary>
        <div className="grid grid-cols-1 gap-3 border-t border-line p-4 sm:grid-cols-3">
          <label className="flex min-w-0 flex-col gap-2 font-semibold">
            {t("tx.period")}
            <select name="period" defaultValue={filters.period} className={`${inputClass} font-normal`}>
              {PERIODS.map((p) => (
                <option key={p} value={p}>
                  {t(`tx.periods.${p}`)}
                </option>
              ))}
            </select>
          </label>
          {categories.length ? (
            <label className="flex min-w-0 flex-col gap-2 font-semibold">
              {t("tx.category")}
              <select name="cat" defaultValue={filters.category ?? ""} className={`${inputClass} font-normal`}>
                <option value="">{t("tx.anyCategory")}</option>
                {categories.map((type) => (
                  <optgroup key={type} label={t(type === "expense" ? "tx.expenses" : "tx.incomes")}>
                    {CATEGORIES[type]
                      // "other" existe en ambos tipos: con "Todo" se ofrece una sola vez.
                      .filter((c) => !(filters.type === "all" && type === "income" && c.key === "other"))
                      .map((c) => (
                        <option key={c.key} value={c.key}>
                          {filters.type === "all" && c.key === "other"
                            ? `${t("categories.expense.other")} / ${t("categories.income.other").toLowerCase()}`
                            : t(`categories.${type}.${c.key}`)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          ) : null}
          <label className="flex min-w-0 flex-col gap-2 font-semibold">
            {t("tx.account")}
            <select name="account" defaultValue={filters.accountId ?? ""} className={`${inputClass} font-normal`}>
              <option value="">{t("tx.anyAccount")}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {accountLabel(a, byId)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${buttonStyles.primary} sm:col-span-3 sm:w-fit`}>
            {t("tx.apply")}
          </button>
        </div>
      </details>
    </Form>
  );
}
