"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Account } from "@/lib/types";
import { Rose, Waves } from "./guilloche";
import { fullBalance } from "@/lib/usd";
import { useMoney } from "./prefs";
import { buttonStyles } from "./styles";
import { QuickActions } from "./tx-sheet";

const CARD = 220;
const STRIP = 56;
const GAP = 24;

export type Group = { account: Account; pockets: Account[]; total: number };

/** Pila de tarjetas. Al tocar una sube, se abre con lo disponible y sus bolsillos, y las demás quedan debajo. */
export function AccountStack({ groups, withPockets }: { groups: Group[]; withPockets: boolean }) {
  const t = useTranslations();
  const money = useMoney();
  const [openId, setOpenId] = useState<string | null>(null);
  const [detailHeight, setDetailHeight] = useState(0);
  const detail = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = detail.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setDetailHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, [openId]);

  const isOpen = openId !== null && groups.some((g) => g.account.id === openId);
  const base = isOpen ? CARD + detailHeight + GAP : 0;
  const rest = groups.filter((g) => !isOpen || g.account.id !== openId);
  const tops = new Map(rest.map((g, i) => [g.account.id, base + i * STRIP]));
  const height = rest.length ? base + (rest.length - 1) * STRIP + CARD : base;

  const toggle = (id: string) => {
    const next = openId === id ? null : id;
    setOpenId(next);
    // La tarjeta abierta sube al inicio de la pila: que quede a la vista.
    if (next && root.current && root.current.getBoundingClientRect().top < 0) root.current.scrollIntoView({ block: "start" });
  };

  return (
    <ul ref={root} className="relative scroll-mt-6 transition-[height] duration-450 ease-[cubic-bezier(.3,1.15,.4,1)]" style={{ height }}>
      {groups.map(({ account, pockets, total }) => {
        const shown = withPockets ? total : fullBalance(account);
        const open = isOpen && account.id === openId;
        const kind = [t(`accounts.kinds.${account.kind}`), pockets.length ? t("accounts.pockets", { count: pockets.length }) : null].filter(Boolean).join(" · ");
        return (
          <li key={account.id} className="absolute inset-x-0 top-0 transition-transform duration-450 ease-[cubic-bezier(.3,1.15,.4,1)]" style={{ transform: `translateY(${open ? 0 : tops.get(account.id)}px)` }}>
            <button
              type="button"
              aria-expanded={open}
              aria-label={`${account.name}, ${money(shown)}`}
              onClick={() => toggle(account.id)}
              className={`card-${account.color} surface-card relative block w-full cursor-pointer overflow-hidden rounded-card text-left shadow-[inset_0_1px_0_rgb(255_255_255/.45),inset_0_0_0_.5px_rgb(255_255_255/.3),0_-4px_16px_rgb(0_0_0/.16)] active:brightness-90`}
              style={{ height: CARD }}
            >
              <Waves />
              <Rose className="absolute top-14 right-3.5 size-[92px]" />
              <span className="absolute inset-x-[18px] top-[15px] flex justify-between gap-3.5 font-semibold">
                <span className={open ? "min-w-0 break-words" : "min-w-0 truncate"}>{account.name}</span>
                <span className="num shrink-0">{money(shown)}</span>
              </span>
              {open ? null : <span className="absolute bottom-4 left-[18px] text-support">{kind}</span>}
            </button>
            {open ? (
              <>
                <div className="on-green absolute inset-x-3.5" style={{ top: CARD - 60 }}>
                  <QuickActions accountId={account.id} />
                </div>
                <div ref={detail} className="pt-4">
                  <p className="text-ink-soft">{t(account.kind === "credit" ? "accounts.owedToday" : "accounts.available")}</p>
                  <p className="figure text-[2.5rem] leading-[1.15]">{money(account.kind === "credit" ? Math.max(0, -fullBalance(account)) : account.balance)}</p>
                  {pockets.length ? (
                    <ul className="mt-3.5">
                      {pockets.map((p) => (
                        <li key={p.id} className="border-t border-line">
                          <Link href={`/accounts/${p.id}`} className="flex min-h-[58px] items-center justify-between gap-3 hover:bg-cell">
                            <span className="min-w-0">
                              <span className="block truncate font-medium">{p.name}</span>
                              <span className="block text-detail text-ink-soft">{t("accounts.kinds.pocket")}</span>
                            </span>
                            <span className="num">{money(p.balance)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <Link href={`/accounts/${account.id}`} className={`${buttonStyles.secondary} mt-4 w-full`}>
                    {t(account.kind === "credit" ? "accounts.openCard" : "accounts.open")}
                  </Link>
                </div>
              </>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
