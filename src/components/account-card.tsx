import type { ReactNode } from "react";
import type { Account } from "@/lib/types";
import { Rose } from "./guilloche";

/** Tarjeta pequeña del Resumen. */
export function MiniCard({ account, amount, caption }: { account: Pick<Account, "name" | "color">; amount: string; caption?: string }) {
  return (
    <span className={`card-${account.color} surface-card relative flex h-[104px] w-[164px] flex-col justify-between overflow-hidden rounded-2xl px-3.5 py-3 shadow-card`}>
      <Rose className="absolute top-2.5 right-2.5 size-10" />
      <span className="max-w-[98px] truncate text-support font-medium">{account.name}</span>
      <span>
        {caption ? <span className="block text-detail">{caption}</span> : null}
        <span className={`num block font-semibold tracking-[-0.03em] ${amount.length > 12 ? "text-body" : "text-[1.25rem]"}`}>{amount}</span>
      </span>
    </span>
  );
}

/** Tarjeta de cabecera de una cuenta: rótulo y saldo, con la roseta a la derecha y sin tocar el texto. */
export function AccountHero({ account, label, amount, children }: { account: Pick<Account, "color">; label: string; amount: string; children?: ReactNode }) {
  return (
    <div className={`card-${account.color} surface-card on-green relative overflow-hidden rounded-card px-[18px] py-4 shadow-card`}>
      <Rose className="absolute top-[17px] right-3.5 size-[90px]" />
      <div className="flex min-h-[92px] flex-col justify-between gap-3 pr-[100px]">
        <p>{label}</p>
        <p className={`figure leading-[1.1] ${amount.length > 12 ? "text-[1.5rem]" : "text-[2.125rem]"}`}>{amount}</p>
      </div>
      {children}
    </div>
  );
}
