import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Page, PageTitle } from "@/components/page";
import { CurrencyForm, LanguageSelect, ThemeSelect } from "@/components/settings-controls";
import { buttonStyles } from "@/components/styles";
import { signOut } from "@/lib/actions/auth";
import { getPrefs } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-cell bg-cell p-4 md:p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <div className="[--cell:var(--line)]">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const [locale, prefs, t] = await Promise.all([getLocale(), getPrefs(), getTranslations("settings")]);
  return (
    <Page head={<PageTitle title={t("title")} />}>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Section title={t("theme")}>
          <ThemeSelect />
        </Section>
        <Section title={t("language")}>
          <LanguageSelect />
        </Section>
        <Section title={t("currency")}>
          <CurrencyForm current={prefs.currency} />
        </Section>
        <Section title={t("account")}>
          <p className="text-detail text-ink-soft">{t("signedInAs")}</p>
          <p className="break-all">{prefs.email}</p>
          <form action={signOut} className="mt-4">
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className={buttonStyles.secondary}>
              <LogOut size={18} aria-hidden />
              {t("signOut")}
            </button>
          </form>
        </Section>
      </div>
    </Page>
  );
}
