"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatMonth, shiftMonth } from "@/lib/dates";
import { LiveLink, useLiveNav } from "./live-nav";

type Props = { month: string; currentMonth: string; locale: string; basePath: string; query?: Record<string, string> };

/** Flechas de mes. El mes cambia al tocar, aunque sus datos no hayan llegado: se puede seguir avanzando. */
export function MonthSwitcher({ month: loadedMonth, currentMonth, locale, basePath, query = {} }: Props) {
  const t = useTranslations("month");
  const { target } = useLiveNav();
  const month = target ? (target.query.m ?? currentMonth) : loadedMonth;
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const canGoNext = next <= currentMonth;
  const href = (m: string) => ({ pathname: basePath, query: { ...query, ...(m === currentMonth ? {} : { m }) } as Record<string, string> });
  const arrow =
    "flex size-11 items-center justify-center rounded-full transition-colors duration-150 hover:bg-cell";

  return (
    <nav aria-label={formatMonth(month, locale)} className="-ml-2.5 flex items-center">
      <LiveLink prefetch href={href(prev)} className={arrow} aria-label={t("prev")}>
        <ChevronLeft size={22} strokeWidth={1.75} aria-hidden />
      </LiveLink>
      <span className="text-center font-semibold" aria-current="date">
        {formatMonth(month, locale)}
      </span>
      {canGoNext ? (
        <LiveLink prefetch href={href(next)} className={arrow} aria-label={t("next")}>
          <ChevronRight size={22} strokeWidth={1.75} aria-hidden />
        </LiveLink>
      ) : (
        <span className={`${arrow} pointer-events-none opacity-35`} aria-hidden>
          <ChevronRight size={22} strokeWidth={1.75} />
        </span>
      )}
    </nav>
  );
}
