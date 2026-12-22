import { ArrowLeftRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { accountLabel } from "@/lib/accounts";
import { categoryIcon } from "@/lib/categories";
import { formatDay, formatDayMonth, shiftDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Account, Entry } from "@/lib/types";
import { formatUsd } from "@/lib/usd";
import { Money } from "./money";
import { EditEntryButton } from "./tx-sheet";

type Props = {
  entries: Entry[];
  accounts: Account[];
  locale: string;
  currency: string;
  today: string;
  headingLevel?: "h2" | "h3";
  /** Sin agrupar por día: la fecha va en cada fila. Para listas cortas. */
  flat?: boolean;
  /** Todas son de la misma categoría: el título de cada fila es la nota. */
  byNote?: boolean;
  /** En la página de una cuenta: los movimientos entre cuentas se ven como + o − para esa cuenta. */
  focusAccountId?: string;
};

/** Efecto de una fila sobre el saldo (o sobre el día, en la vista general). */
function effect(entry: Entry, focusAccountId?: string) {
  if (entry.kind === "tx") return entry.type === "income" ? entry.amount : -entry.amount;
  if (!focusAccountId) return 0;
  return entry.to_account_id === focusAccountId ? entry.amount : -entry.amount;
}

function groupByDay(entries: Entry[], focusAccountId?: string) {
  const groups = new Map<string, { net: number; items: Entry[] }>();
  for (const e of entries) {
    let g = groups.get(e.occurred_on);
    if (!g) {
      g = { net: 0, items: [] };
      groups.set(e.occurred_on, g);
    }
    g.items.push(e);
    g.net += effect(e, focusAccountId);
  }
  return [...groups.entries()];
}

/** Lista de movimientos agrupada por día. */
export function Ledger({ entries, accounts, locale, currency, today, headingLevel: Heading = "h3", flat = false, byNote = false, focusAccountId }: Props) {
  const t = useTranslations();
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const name = (id: string | null) => {
    const a = id ? byId.get(id) : undefined;
    return a ? accountLabel(a, byId) : "";
  };

  /** Entre una cuenta y su propio bolsillo basta el nombre corto: "Bancolombia → Arriendo". */
  const routeNames = (fromId: string, toId: string) => {
    const from = byId.get(fromId);
    const to = byId.get(toId);
    const sameFamily = from && to && (to.parent_id === from.id || from.parent_id === to.id);
    return sameFamily ? { from: from.name, to: to.name } : { from: name(fromId), to: name(toId) };
  };

  const renderRow = (entry: Entry) => {
    const day = flat && entry.occurred_on !== today ? formatDayMonth(entry.occurred_on, locale) : null;
    if (entry.kind === "transfer") {
      const signed = effect(entry, focusAccountId);
      return (
        <li key={`tr-${entry.id}`} className="border-t border-line in-data-flat:first:border-0">
          <EditEntryButton
            entry={entry}
            label={t("tx.editTransferRow", { amount: formatMoney(entry.amount, locale, currency), from: name(entry.from_account_id), to: name(entry.to_account_id) })}
          >
            <ArrowLeftRight size={23} strokeWidth={1.75} className="shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-medium break-words">{t("tx.transferRow", routeNames(entry.from_account_id, entry.to_account_id))}</span>
              <span className="block truncate text-detail text-ink-soft">{[day, entry.usd_amount === null ? null : formatUsd(entry.usd_amount, locale), entry.note || t("tx.transfers")].filter(Boolean).join(" · ")}</span>
            </span>
            <Money value={signed || entry.amount} locale={locale} currency={currency} tone={signed ? "signed" : "plain"} className={signed ? "" : "text-ink-soft"} />
          </EditEntryButton>
        </li>
      );
    }
    const Icon = categoryIcon(entry.category);
    const categoryLabel = t(`categories.${entry.type}.${entry.category}`);
    const isIncome = entry.type === "income";
    const sub = [day, entry.usd_amount === null ? null : formatUsd(entry.usd_amount, locale), byNote ? null : entry.note, focusAccountId ? null : name(entry.account_id)].filter(Boolean).join(" · ");
    return (
      <li key={entry.id} className="border-t border-line in-data-flat:first:border-0">
        <EditEntryButton
          entry={entry}
          label={t("tx.editRow", { category: categoryLabel, amount: formatMoney(isIncome ? entry.amount : -entry.amount, locale, currency, true) })}
        >
          <Icon size={23} strokeWidth={1.75} className="shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{(byNote && entry.note) || categoryLabel}</span>
            {sub ? <span className="block truncate text-detail text-ink-soft">{sub}</span> : null}
          </span>
          <Money value={entry.amount} locale={locale} currency={currency} tone={isIncome ? "income" : "expense"} />
        </EditEntryButton>
      </li>
    );
  };

  if (flat) {
    return (
      <ul data-flat className="w-full min-w-0">
        {entries.map(renderRow)}
      </ul>
    );
  }

  return (
    <div className="flex w-full max-w-full min-w-0 flex-col gap-6">
      {groupByDay(entries, focusAccountId).map(([day, { net, items }]) => (
        <section key={day} id={`day-${day}`} aria-labelledby={`h-${day}`} className="scroll-mt-20">
          <header className="flex items-baseline justify-between gap-3 pb-1.5">
            <Heading id={`h-${day}`} className="font-semibold">
              {day === today ? t("summary.today") : day === shiftDay(today, -1) ? t("tx.yesterday") : formatDay(day, locale, { weekday: "long", day: "numeric", month: day.slice(0, 7) === today.slice(0, 7) ? undefined : "short" })}
            </Heading>
            <span className="text-support text-ink-soft">
              <span className="sr-only">{t("tx.dayNet")}: </span>
              <span className="num">{formatMoney(net, locale, currency, true)}</span>
            </span>
          </header>
          <ul>{items.map(renderRow)}</ul>
        </section>
      ))}
    </div>
  );
}
