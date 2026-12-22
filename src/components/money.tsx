import { formatMoney } from "@/lib/money";

type Props = {
  value: number;
  locale: string;
  currency: string;
  /** "signed": signo según sea positivo o negativo. "expense"/"income": fuerza el signo. Sólo lo que entra lleva color. */
  tone?: "plain" | "signed" | "expense" | "income";
  className?: string;
};

export function Money({ value, locale, currency, tone = "plain", className = "" }: Props) {
  let text: string;
  let color: string;
  if (tone === "signed") {
    text = formatMoney(value, locale, currency, true);
    color = value > 0 ? "text-income" : "";
  } else if (tone === "expense") {
    text = formatMoney(-Math.abs(value), locale, currency, true);
    color = "";
  } else if (tone === "income") {
    text = formatMoney(Math.abs(value), locale, currency, true);
    color = "text-income";
  } else {
    text = formatMoney(value, locale, currency);
    color = "";
  }
  return <span className={`num whitespace-nowrap ${color} ${className}`}>{text}</span>;
}
