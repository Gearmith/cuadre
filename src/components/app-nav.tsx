"use client";

import { ArrowLeftRight, ChartPie, HandCoins, LayoutGrid, Settings, TrendingUp, WalletCards } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { AddFab } from "./tx-sheet";

const TABS = [
  { href: "/", key: "summary", icon: LayoutGrid },
  { href: "/transactions", key: "transactions", icon: ArrowLeftRight },
  { href: "/accounts", key: "accounts", icon: WalletCards },
  { href: "/debts", key: "debts", icon: HandCoins },
] as const;

/** En computador hay espacio para todo; en celular Presupuesto, Proyección y Ajustes se abren desde el Resumen. */
const SIDE_ITEMS = [
  ...TABS.slice(0, 3),
  { href: "/budgets", key: "budgets", icon: ChartPie },
  TABS[3],
  { href: "/planner", key: "planner", icon: TrendingUp },
  { href: "/settings", key: "settings", icon: Settings },
] as const;

export function SideNav() {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 p-3 md:block">
      <div className="on-green flex h-full flex-col rounded-3xl bg-white/10 px-3 py-5 inset-ring inset-ring-white/20">
        <Link href="/" translate="no" className="mb-5 px-3 text-section">
          {t("meta.appName")}
        </Link>
        <nav aria-label={t("nav.main")}>
          <ul className="flex flex-col gap-0.5">
            {SIDE_ITEMS.map(({ href, key, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    prefetch
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-field px-3 transition-colors duration-150 ${
                      active ? "bg-primary font-bold text-on-primary" : "font-medium hover:bg-cell"
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.75} aria-hidden />
                    {t(`nav.${key}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
}

/** Barra flotante del celular: cuatro destinos y el botón de agregar. */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const current = Math.max(0, TABS.findIndex((tab) => tab.href !== "/" && pathname.startsWith(tab.href)));
  return (
    <div className="fixed inset-x-3.5 bottom-[calc(14px+env(safe-area-inset-bottom))] z-20 flex gap-2 md:hidden">
      <nav aria-label={t("main")} className="glass min-w-0 flex-1 rounded-full p-1 [--glass:var(--nav)]">
        <ul className="relative grid h-[54px] grid-cols-4">
          <li
            role="presentation"
            className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-line transition-transform duration-350 ease-[cubic-bezier(.3,1.2,.45,1)]"
            style={{ transform: `translateX(${current * 100}%)` }}
          />
          {TABS.map(({ href, key, icon: Icon }, i) => (
            <li key={href} className="relative min-w-0">
              <Link
                prefetch
                href={href}
                aria-current={i === current ? (pathname === href ? "page" : "true") : undefined}
                className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-[0.6875rem] font-semibold tracking-[-0.025em] max-[359px]:text-[0.625rem] ${i === current ? "text-primary" : ""}`}
              >
                <Icon size={22} strokeWidth={1.9} aria-hidden />
                {t(key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <AddFab />
    </div>
  );
}
