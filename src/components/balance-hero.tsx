"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { curvePath } from "@/lib/day-balance";
import { formatDay, formatDayMonth, formatMonth, monthRange, shiftMonth } from "@/lib/dates";
import { Rose } from "./guilloche";
import { LiveLink, useLiveNav } from "./live-nav";
import { useMoney, usePrefs } from "./prefs";

/** Total, frase del día y curva del mes. Al deslizar sobre la curva se ve cuánto había cada día. */
export function BalanceHero({
  month,
  total,
  balances,
  nets,
  monthNet,
  actions,
}: {
  month: string;
  total: number;
  balances: number[];
  /** Lo que entró menos lo que salió cada día. */
  nets: number[];
  monthNet: number;
  actions: ReactNode;
}) {
  const t = useTranslations();
  const { locale, today } = usePrefs();
  const money = useMoney();
  // Mientras llega otro mes: título y fechas del mes pedido, y la cifra y la curva atenuadas.
  const { target } = useLiveNav();
  const shownMonth = target ? (target.query.m ?? today.slice(0, 7)) : month;
  const waiting = target ? "animate-pulse opacity-40 motion-reduce:animate-none" : "transition-opacity duration-200";
  const isCurrent = month === today.slice(0, 7);
  const canGoNext = shownMonth !== today.slice(0, 7);
  const nextMonth = shiftMonth(shownMonth, 1);
  const last = balances.length;
  const [day, setDay] = useState(last);
  const { days } = monthRange(month);
  const { points, line, area } = curvePath(balances, days);
  const point = points[day - 1];
  const atEnd = day === last;
  const iso = `${month}-${String(day).padStart(2, "0")}`;
  const value = money(atEnd && isCurrent ? total : balances[day - 1]);
  const shortDay = (date: string) => formatDayMonth(date, locale);
  const reset = () => setDay(last);

  const dayNote = (net: number, today: boolean) =>
    net === 0 ? t(today ? "summary.todayNone" : "summary.dayNone") : t(`summary.${today ? "today" : "day"}${net < 0 ? "Out" : "In"}`, { amount: money(Math.abs(net)) });
  const monthNote = monthNet === 0 ? (isCurrent ? "" : t("summary.pastMonthEven")) : t(`summary.${isCurrent ? "month" : "pastMonth"}${monthNet < 0 ? "Losing" : "Winning"}`, { amount: money(Math.abs(monthNet)) });
  const note = !atEnd ? dayNote(nets[day - 1], false) : isCurrent ? `${dayNote(nets[day - 1], true)} ${monthNote}` : monthNote;

  const arrow = "-my-3 flex size-11 items-center justify-center rounded-full hover:bg-cell";
  return (
    <>
      <header className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="font-semibold">{target ? formatMonth(shownMonth, locale) : isCurrent || !atEnd ? formatDay(iso, locale) : formatMonth(month, locale)}</h1>
        {actions}
      </header>
      <section aria-busy={target ? true : undefined} className={`mt-3.5 flex flex-col gap-2 ${waiting} md:mt-5 md:flex-row md:items-end md:justify-between md:gap-10`}>
        <div className="min-w-0">
          <p className="md:text-[1.1875rem]">{t(!atEnd ? "summary.hadTotal" : isCurrent ? "summary.total" : "summary.endedWith")}</p>
          <p className={`figure whitespace-nowrap ${value.length > 14 ? "text-title font-semibold!" : value.length > 12 ? "text-[2.5rem] leading-[1.1]" : "text-hero"} max-[359px]:text-title md:text-[clamp(3rem,6.5vw,5.5rem)]! md:leading-[1.05]`}>{value}</p>
        </div>
        <p className="min-h-[2.75rem] text-pretty md:mb-3 md:max-w-[300px] md:text-[1.1875rem] md:leading-[1.35]">{note}</p>
      </section>
      <section aria-label={t("summary.curve")} className="relative mt-2 md:mt-4">
        <div className={`relative h-32 md:h-56 ${waiting}`}>
          {last / days < 0.74 ? <Rose className="absolute top-5 -right-1.5 size-[88px] md:top-3 md:right-[2%] md:size-[200px]" /> : null}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <path d={area} fill="#fff" opacity="0.12" />
            <path d={line} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span
            className="glass absolute flex h-[60px] w-11 -translate-1/2 items-center justify-center rounded-full [backdrop-filter:none] md:h-[76px] md:w-[52px]"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            aria-hidden
          >
            <span className="size-3 rounded-full bg-white" />
          </span>
          {last > 1 ? (
            <input
              type="range"
              min={1}
              max={last}
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
              onPointerUp={reset}
              onPointerCancel={reset}
              onBlur={reset}
              aria-label={t("summary.pickDay")}
              aria-valuetext={`${formatDay(iso, locale)}: ${value}`}
              className="scrub peer absolute inset-y-0 left-0 h-full"
              style={{ width: `${points[last - 1].x}%` }}
            />
          ) : null}
          <span className="pointer-events-none absolute inset-0 hidden rounded-field outline-3 outline-offset-2 outline-white peer-focus-visible:block" aria-hidden />
        </div>
        <div className="mt-2 flex items-center justify-between text-detail">
          <span className="-ml-3 flex items-center">
            <LiveLink prefetch href={{ pathname: "/", query: { m: shiftMonth(shownMonth, -1) } }} className={arrow} aria-label={t("month.prev")}>
              <ChevronLeft size={20} aria-hidden />
            </LiveLink>
            <span className="num">{shortDay(`${shownMonth}-01`)}</span>
          </span>
          <span className={`flex items-center ${canGoNext ? "-mr-3" : ""}`}>
            <span className="num">{shortDay(monthRange(shownMonth).end)}</span>
            {!canGoNext ? null : (
              <LiveLink
                prefetch
                href={{ pathname: "/", query: nextMonth === today.slice(0, 7) ? {} : { m: nextMonth } }}
                className={arrow}
                aria-label={t("month.next")}
              >
                <ChevronRight size={20} aria-hidden />
              </LiveLink>
            )}
          </span>
        </div>
      </section>
    </>
  );
}
