"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { AccountLite } from "./prefs";
import { fullBalance } from "@/lib/usd";
import { useMoney } from "./prefs";

/** Lista ordenada: cada cuenta seguida de sus bolsillos. Oculta las archivadas salvo `keepId`. */
export function orderedAccounts(all: AccountLite[], keepId?: string | null) {
  const visible = all.filter((a) => !a.archived || a.id === keepId);
  const roots = visible.filter((a) => !a.parent_id || !visible.some((p) => p.id === a.parent_id));
  return roots.flatMap((r) => [r, ...visible.filter((a) => a.parent_id === r.id)]);
}

/** Muestra del color de la cuenta. Los bolsillos son redondeados. */
export function AccountSwatch({ account }: { account: Pick<AccountLite, "color" | "kind"> }) {
  return (
    <span
      className={`card-${account.color} surface-card h-6 w-[34px] shrink-0 shadow-[inset_0_0_0_.5px_rgb(255_255_255/.4)] ${account.kind === "pocket" ? "rounded-xl" : "rounded-md"}`}
      aria-hidden
    />
  );
}

/** Lista para elegir cuenta o bolsillo, con su saldo. */
export function AccountList({ accounts, value, disabledId, onPick }: { accounts: AccountLite[]; value: string; disabledId?: string; onPick: (id: string) => void }) {
  const t = useTranslations();
  const money = useMoney();
  return (
    <ul>
      {orderedAccounts(accounts, value).map((a) => {
        const selected = a.id === value;
        const disabled = a.id === disabledId;
        const parent = a.parent_id ? accounts.find((p) => p.id === a.parent_id) : undefined;
        return (
          <li key={a.id} className="border-t border-line">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onPick(a.id)}
              className={`flex min-h-[58px] w-full cursor-pointer items-center gap-3 rounded-lg py-2 text-left hover:bg-cell disabled:cursor-default disabled:hover:bg-transparent ${parent ? "pl-6" : ""}`}
            >
              <AccountSwatch account={a} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words">{a.name}</span>
                <span className="block text-detail text-ink-soft">
                  {disabled ? t("tx.pickedOther") : parent ? t("accounts.pocketIn", { account: parent.name }) : t(`accounts.kinds.${a.kind}`)}
                </span>
              </span>
              <span className="num text-support">{money(fullBalance(a))}</span>
              <span className="w-5 shrink-0 text-primary">{selected ? <Check size={20} strokeWidth={2.4} aria-hidden /> : null}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
