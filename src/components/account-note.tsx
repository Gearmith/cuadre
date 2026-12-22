import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { KIND_ICONS } from "@/lib/accounts";
import { formatMoney } from "@/lib/money";
import type { Account } from "@/lib/types";
import { Banknote, NoteLabel } from "./banknote";

/** Billete de una cuenta (con sus bolsillos sumados). Enlaza a su detalle. */
export async function AccountNote({
  account,
  total,
  available,
  pocketCount,
  locale,
  currency,
}: {
  account: Account;
  total: number;
  /** Saldo sin bolsillos. Si se da, el billete lo muestra hasta que se pida el total con bolsillos (ver AccountsView). */
  available?: number;
  pocketCount: number;
  locale: string;
  currency: string;
}) {
  const t = await getTranslations("accounts");
  const Icon = KIND_ICONS[account.kind];
  const hasPockets = account.kind !== "pocket" && pocketCount > 0;
  const shown = hasPockets ? available : undefined;
  const kindLabel = account.kind === "credit" && account.payment_day !== null ? t("payOn", { day: account.payment_day }) : t(`kinds.${account.kind}`);
  const withPockets = `${t(`kinds.${account.kind}`)} · ${t("pockets", { count: pocketCount })}`;
  const amountClass = (value: number) => `num text-[1.75rem] leading-none font-bold sm:text-[2rem] ${value < 0 ? "text-note-accent" : ""}`;
  return (
    <Link
      href={`/accounts/${account.id}`}
      className="group block rounded-note transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-offset-4"
    >
      <Banknote color={account.color} className="h-full">
        <div className="flex min-h-36 flex-col justify-between gap-4 p-4 sm:p-5">
          <div className="pr-10">
            <NoteLabel>{account.name}</NoteLabel>
          </div>
          <div>
            {shown !== undefined ? (
              <>
                <p className={`${amountClass(shown)} group-data-[pockets=true]/accts:hidden`}>{formatMoney(shown, locale, currency)}</p>
                <p className={`${amountClass(total)} hidden group-data-[pockets=true]/accts:block`}>{formatMoney(total, locale, currency)}</p>
              </>
            ) : (
              <p className={amountClass(total)}>{formatMoney(total, locale, currency)}</p>
            )}
            <p className="mt-1.5 flex items-center gap-1.5 text-sm opacity-85">
              <Icon size={15} strokeWidth={1.75} className="shrink-0 text-note-accent" aria-hidden />
              {shown !== undefined ? (
                <>
                  <span className="group-data-[pockets=true]/accts:hidden">{t("available")}</span>
                  <span className="hidden group-data-[pockets=true]/accts:inline">{withPockets}</span>
                </>
              ) : (
                <span>{hasPockets ? withPockets : kindLabel}</span>
              )}
            </p>
          </div>
        </div>
      </Banknote>
    </Link>
  );
}
