"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { monthGrid, weekdayNames } from "@/lib/calendar";
import { formatDay, formatMonth, monthOf, shiftDay, shiftMonth } from "@/lib/dates";
import { usePrefs } from "./prefs";
import { buttonStyles } from "./styles";

/** Calendario de un mes. Los días que aún no llegan no se pueden elegir. */
export function DateStep({ value, onPick }: { value: string; onPick: (date: string) => void }) {
  const t = useTranslations();
  const { locale, today } = usePrefs();
  const [month, setMonth] = useState(monthOf(value > today ? today : value));
  const isLast = month >= monthOf(today);
  const arrow = "flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-cell disabled:cursor-default disabled:text-ink-soft disabled:hover:bg-transparent";
  return (
    <div className="flex flex-col">
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className={buttonStyles.secondary} onClick={() => onPick(today)}>
          {t("summary.today")}
        </button>
        <button type="button" className={buttonStyles.secondary} onClick={() => onPick(shiftDay(today, -1))}>
          {t("tx.yesterday")}
        </button>
      </div>
      <div className="mt-5 flex items-center justify-between">
        <button type="button" className={arrow} aria-label={t("month.prev")} onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <span aria-live="polite" className="font-semibold">
          {formatMonth(month, locale)}
        </span>
        <button type="button" className={arrow} aria-label={t("month.next")} disabled={isLast} onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>
      <div className="num mt-2 grid grid-cols-7 justify-items-center gap-y-0.5">
        {weekdayNames(locale).map((d) => (
          <abbr key={d.long} title={d.long} className="py-1.5 text-detail text-ink-soft no-underline">
            {d.short}
          </abbr>
        ))}
        {monthGrid(month, locale).map((day, i) =>
          day === null ? (
            <span key={`gap-${i}`} />
          ) : (
            <button
              key={day}
              type="button"
              disabled={day > today}
              aria-label={formatDay(day, locale)}
              aria-pressed={day === value}
              aria-current={day === today ? "date" : undefined}
              onClick={() => onPick(day)}
              className={`flex size-11 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:text-ink-soft disabled:line-through ${
                day === value ? "bg-primary font-bold text-on-primary" : `enabled:hover:bg-cell ${day === today ? "font-bold underline underline-offset-4" : ""}`
              }`}
            >
              {Number(day.slice(8))}
            </button>
          ),
        )}
      </div>
      <p className="mt-4 text-detail text-ink-soft">{t("tx.futureHint")}</p>
    </div>
  );
}
