"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { updateCurrency } from "@/lib/actions/auth";
import { CURRENCIES } from "@/lib/money";
import { RadioSegments } from "./segmented";
import { inputClass } from "./styles";
import { useToast } from "./toast";
import { FormAlert, SubmitButton } from "./ui";

const subscribe = () => () => {};

export function ThemeSelect() {
  const t = useTranslations("settings");
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const options = [
    { key: "light", label: t("light"), icon: Sun },
    { key: "dark", label: t("dark"), icon: Moon },
    { key: "system", label: t("system"), icon: Monitor },
  ] as const;
  return (
    <RadioSegments
      name="theme"
      legend={t("theme")}
      value={mounted ? (theme as (typeof options)[number]["key"]) : undefined}
      options={options.map(({ key, label, icon: Icon }) => ({
        value: key,
        label: (
          <span className="flex flex-col items-center gap-0.5 py-1.5 sm:flex-row sm:gap-2">
            <Icon size={18} strokeWidth={1.75} aria-hidden />
            {label}
          </span>
        ),
      }))}
      onChange={setTheme}
    />
  );
}

const LANGUAGE_NAMES: Record<string, string> = { es: "Español", en: "English" };

export function LanguageSelect() {
  const t = useTranslations("settings");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <RadioSegments
      name="language"
      legend={t("language")}
      value={locale}
      options={routing.locales.map((l) => ({ value: l as string, label: LANGUAGE_NAMES[l], lang: l }))}
      onChange={(l) => router.replace(pathname, { locale: l as (typeof routing.locales)[number] })}
    />
  );
}

export function CurrencyForm({ current }: { current: string }) {
  const t = useTranslations();
  const toast = useToast();
  const [value, setValue] = useState(current);
  const [state, formAction] = useActionState(updateCurrency, {});
  useEffect(() => {
    if (state.ok && state.message) toast(t(state.message));
  }, [state, toast, t]);

  const names = new Intl.DisplayNames([useLocale()], { type: "currency" });
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="currency" className="sr-only">
          {t("settings.currency")}
        </label>
        <select
          id="currency"
          name="currency"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={`${inputClass} sm:flex-1`}
          aria-describedby="currency-hint"
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c} · {names.of(c)}
            </option>
          ))}
        </select>
        <SubmitButton pendingLabel={t("tx.saving")} variant={value === current ? "secondary" : "primary"}>
          {value === current ? <Check size={18} strokeWidth={1.75} aria-hidden /> : null}
          {t("settings.saveCurrency")}
        </SubmitButton>
      </div>
      <p id="currency-hint" className="text-detail text-ink-soft">
        {t("settings.currencyHint")}
      </p>
      {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
    </form>
  );
}
