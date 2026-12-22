import { getLocale, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { BottomNav, SideNav } from "@/components/app-nav";
import { AppClockStrip } from "@/components/clock-strip";
import { GuillocheDefs } from "@/components/guilloche";
import { PrefsProvider } from "@/components/prefs";
import { TimezoneSync } from "@/components/timezone-sync";
import { LiveNavProvider } from "@/components/live-nav";
import { ToastProvider } from "@/components/toast";
import { TxSheetProvider } from "@/components/tx-sheet";
import { getAccounts, getEntryHints, getPrefs } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/[locale]">) {
  const [user, locale, prefs, cookieStore, t] = await Promise.all([getUser(), getLocale(), getPrefs(), cookies(), getTranslations("nav")]);
  if (!user) redirect({ href: "/login", locale });
  const [allAccounts, hints] = await Promise.all([getAccounts(), getEntryHints()]);
  const accounts = allAccounts.map(({ id, name, kind, parent_id, color, archived, balance, usd_balance, usd_rate }) => ({ id, name, kind, parent_id, color, archived, balance, usd_balance, usd_rate }));

  return (
    <PrefsProvider value={{ locale, currency: prefs.currency, today: prefs.today, accounts, hints }}>
      <ToastProvider>
        <LiveNavProvider>
          <TxSheetProvider>
            <GuillocheDefs />
            <AppClockStrip />
            <TimezoneSync current={cookieStore.get("tz")?.value} />
            <a href="#main" className="sr-only z-50 rounded-full bg-primary px-4 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
              {t("skip")}
            </a>
            <div className="flex min-h-dvh md:bg-[linear-gradient(160deg,var(--green-1),var(--green-2))]">
              <SideNav />
              <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col px-5 pt-[26px] pb-32 outline-none md:px-11 md:pt-6 md:pb-3">
                <div className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col">{children}</div>
              </main>
            </div>
            <BottomNav />
          </TxSheetProvider>
        </LiveNavProvider>
      </ToastProvider>
    </PrefsProvider>
  );
}
