"use client";

import { PiggyBank } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

/**
 * Billetes del resumen: muestran lo disponible y, con el botón, el total con bolsillos.
 * Cada billete trae las dos cifras; aquí sólo se elige cuál se ve.
 */
export function AccountsView({ hasPockets, children }: { hasPockets: boolean; children: ReactNode }) {
  const t = useTranslations("summary");
  const [withPockets, setWithPockets] = useState(false);
  return (
    <div className="group/accts" data-pockets={withPockets}>
      {hasPockets ? (
        <button
          type="button"
          aria-pressed={withPockets}
          onClick={() => setWithPockets((v) => !v)}
          className={`mb-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors duration-150 ${
            withPockets ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-ink hover:bg-surface-2"
          }`}
        >
          <PiggyBank size={18} strokeWidth={1.75} aria-hidden />
          {t("includePockets")}
        </button>
      ) : null}
      {children}
    </div>
  );
}
