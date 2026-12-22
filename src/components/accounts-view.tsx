"use client";

import { PiggyBank } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { fullBalance } from "@/lib/usd";
import { MiniCard } from "./account-card";
import { AccountStack, type Group } from "./account-stack";
import { useMoney } from "./prefs";

/**
 * Tarjetas de cuentas. Muestran lo disponible y, con el botón, el total con bolsillos.
 * `carousel`: en celular van en fila en vez de apiladas.
 */
export function AccountsView({ groups, carousel = false }: { groups: Group[]; carousel?: boolean }) {
  const t = useTranslations();
  const money = useMoney();
  const [withPockets, setWithPockets] = useState(false);
  return (
    <>
      {groups.some((g) => g.pockets.length) ? (
        <button
          type="button"
          aria-pressed={withPockets}
          onClick={() => setWithPockets((v) => !v)}
          className={`mb-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-support font-semibold transition-colors duration-150 ${
            withPockets ? "bg-primary text-on-primary" : "bg-cell hover:bg-cell-hover"
          }`}
        >
          <PiggyBank size={19} strokeWidth={1.75} aria-hidden />
          {t("summary.includePockets")}
        </button>
      ) : null}
      {carousel ? (
        <ul className="scroll-x -mx-5 flex gap-2.5 px-5 pt-1 pb-3 md:hidden">
          {groups.map(({ account, pockets, total }) => (
            <li key={account.id} className="shrink-0">
              <Link href={`/accounts/${account.id}`} className="block rounded-2xl active:brightness-90">
                <MiniCard
                  account={account}
                  amount={money(withPockets ? total : fullBalance(account))}
                  caption={pockets.length ? t(withPockets ? "accounts.withPockets" : "accounts.available") : undefined}
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div className={carousel ? "hidden md:block" : ""}>
        <AccountStack groups={groups} withPockets={withPockets} />
      </div>
    </>
  );
}
