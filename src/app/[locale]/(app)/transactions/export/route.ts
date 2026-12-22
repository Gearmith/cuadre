import type { NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { entryNames } from "@/lib/accounts";
import { entriesToCsv } from "@/lib/csv";
import { getAccounts, getEntries, getPrefs } from "@/lib/data";
import { isMonthKey, monthOf } from "@/lib/dates";
import { matchEntries, periodRange, readFilters } from "@/lib/entry-search";
import { getUser } from "@/lib/supabase/server";

/** Descarga en CSV los mismos movimientos que muestra la pantalla, con sus filtros. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ locale: string }> }) {
  if (!(await getUser())) return new Response(null, { status: 401 });
  const locale = (await params).locale === "en" ? "en" : "es";
  const query = Object.fromEntries(request.nextUrl.searchParams);
  const filters = readFilters(query);
  const [prefs, t] = await Promise.all([getPrefs(), getTranslations({ locale })]);
  const month = isMonthKey(query.m) ? query.m : monthOf(prefs.today);
  const range = periodRange(filters.period, month, prefs.today);
  const [entries, accounts] = await Promise.all([getEntries({ ...range, accountId: filters.accountId ?? undefined }), getAccounts()]);
  const names = entryNames(accounts, (type, key) => t(`categories.${type}.${key}`));

  const csv = entriesToCsv(matchEntries(entries, filters, names), {
    locale,
    currency: prefs.currency,
    names,
    types: { expense: t("tx.expense"), income: t("tx.income"), transfer: t("tx.transfers") },
    head: {
      date: t("tx.date"),
      type: t("accounts.kind"),
      category: t("tx.category"),
      account: t("tx.account"),
      toAccount: t("csv.toAccount"),
      amount: t("tx.amount"),
      currency: t("csv.currency"),
      note: t("csv.note"),
      usd: t("csv.usd"),
    },
  });
  const suffix = filters.period === "month" ? month : filters.period === "all" ? "" : `${range.start}_${range.end}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${[t("csv.file"), suffix].filter(Boolean).join("-")}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
