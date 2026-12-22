import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { ClockStrip } from "./clock-strip";
import { GuillocheDefs, Rose } from "./guilloche";

/** Marco de las pantallas de entrada: la marca sobre verde y el formulario debajo (al lado en computador). */
export async function AuthShell({ title, lead, children, footer, path }: { title: string; lead: string; children: ReactNode; footer?: ReactNode; path: string }) {
  const [t, tAuth, locale] = await Promise.all([getTranslations("meta"), getTranslations("auth"), getLocale()]);
  const other = routing.locales.find((l) => l !== locale) ?? "en";
  return (
    <main className="flex min-h-dvh flex-col md:flex-row">
      <GuillocheDefs />
      <ClockStrip green />
      <div className="surface-green on-green relative overflow-hidden rounded-b-[38px] px-5 pt-6 pb-8 md:flex md:flex-1 md:flex-col md:rounded-none md:p-11">
        <div className="flex min-h-11 items-center justify-between">
          <span translate="no" className="text-section">
            {t("appName")}
          </span>
          <Link href={path} locale={other} lang={other} className="glass flex min-h-11 items-center rounded-full px-4 text-support font-semibold">
            {other === "en" ? "English" : "Español"}
          </Link>
        </div>
        <div className="mt-6 flex items-center justify-between gap-4 md:my-auto md:flex-col-reverse md:items-start md:gap-10">
          <p className="max-w-[14ch] text-title md:text-[3.25rem]">{tAuth("tagline")}</p>
          <Rose className="size-24 shrink-0 md:size-56" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-[28rem] px-5 pt-7 pb-10 md:my-auto md:flex-1 md:px-8">
        <h1 className="text-section">{title}</h1>
        <p className="mt-1 mb-6 text-ink-soft">{lead}</p>
        {children}
        {footer ? <div className="mt-6 text-center text-support text-ink-soft">{footer}</div> : null}
      </div>
    </main>
  );
}
