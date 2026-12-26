"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import type { DebtDirection } from "@/lib/types";
import { DebtSheetButton } from "./debt-sheet";
import { LiveLink } from "./live-nav";
import { Figure, Page, PageTitle } from "./page";
import { Segments, segmentClass } from "./segmented";

/** Deudas: las dos listas llegan juntas y se cambia entre ellas al instante. */
export function DebtsView({ totals, lists, notice }: { totals: Record<DebtDirection, string>; lists: Record<DebtDirection, ReactNode>; notice: ReactNode }) {
  const t = useTranslations("debts");
  const direction: DebtDirection = useSearchParams().get("view") === "owed_to_me" ? "owed_to_me" : "i_owe";
  return (
    <Page
      head={
        <>
          <PageTitle title={t("title")}>
            <DebtSheetButton defaultDirection={direction} />
          </PageTitle>
          <nav aria-label={t("view")} className="mt-3 md:max-w-sm">
            <Segments columns={2} active={direction === "i_owe" ? 0 : 1}>
              {(["i_owe", "owed_to_me"] as const).map((key) => (
                <LiveLink
                  key={key}
                  local
                  prefetch={false}
                  href={{ pathname: "/debts", query: key === "i_owe" ? {} : { view: key } }}
                  aria-current={key === direction ? "page" : undefined}
                  className={segmentClass(key === direction)}
                >
                  {t(key === "i_owe" ? "iOwe" : "owedToMe")}
                </LiveLink>
              ))}
            </Segments>
          </nav>
          <div className="mt-4">
            <Figure label={t(direction === "i_owe" ? "totalIOwe" : "totalOwed")} value={totals[direction]} />
          </div>
        </>
      }
    >
      {notice}
      {lists[direction]}
    </Page>
  );
}
