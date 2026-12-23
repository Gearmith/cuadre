"use client";

import { CircleAlert, Delete } from "lucide-react";
import { useTranslations } from "next-intl";
import { pressKey, typedAmount } from "@/lib/amount-input";
import { currencySymbol, decimalSeparator, usesCents } from "@/lib/money";
import { usePrefs } from "./prefs";

type AmountProps = { value: string; onChange: (value: string) => void };

/** Teclado propio: evita abrir el del celular y deja todo a la vista. */
export function Keypad({ value, onChange, usd = false }: AmountProps & { usd?: boolean }) {
  const t = useTranslations("tx");
  const { locale, currency } = usePrefs();
  const dec = decimalSeparator(locale);
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", usd || usesCents(currency) ? dec : "000", "0", "del"];
  return (
    <div role="group" aria-label={t("keypad")} className="num grid shrink-0 grid-cols-3">
      {keys.map((key) => (
        <button
          key={key}
          type="button"
          aria-label={key === "del" ? t("backspace") : key === dec ? t("decimal") : undefined}
          onClick={() => onChange(pressKey(value, key, locale))}
          className={`flex h-[50px] cursor-pointer items-center justify-center rounded-[26px] text-[1.625rem] hover:bg-cell active:bg-cell-hover ${usd ? "[@media(max-height:700px)]:h-10" : "[@media(max-height:700px)]:h-11"}`}
        >
          {key === "del" ? <Delete size={26} strokeWidth={1.75} aria-hidden /> : key}
        </button>
      ))}
    </div>
  );
}

/** Monto grande. Con teclado físico es un campo real (se puede escribir y pegar). En el celular sólo muestra lo que marca `Keypad`: no recibe toques. */
export function BigAmount({ value, onChange, error, label, usd = false }: AmountProps & { error?: string; label: string; usd?: boolean }) {
  const { locale, currency } = usePrefs();
  const symbol = usd ? "US$" : currencySymbol(locale, currency);
  const length = value.length + (usd ? 2 : 0);
  const size = length > 11 ? "text-title" : length > 8 ? "text-display" : "text-amount";
  return (
    <div className="text-center">
      <input
        name="amount"
        inputMode="none"
        autoComplete="off"
        data-autofocus
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "amount-err" : undefined}
        value={value ? symbol + value : ""}
        placeholder={`${symbol}0`}
        onChange={(e) => onChange(typedAmount(e.target.value, locale))}
        className={`figure w-full rounded-field bg-transparent text-center font-semibold! caret-primary pointer-coarse:pointer-events-none outline-none! placeholder:text-ink-soft ${size} ${usd ? "[@media(max-height:700px)]:text-title" : ""} ${
          error ? "text-danger placeholder:text-danger" : ""
        }`}
      />
      {error ? (
        <p id="amount-err" role="alert" className="mt-1.5 flex items-center justify-center gap-1.5 text-support font-semibold text-danger">
          <CircleAlert size={18} className="shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
    </div>
  );
}
