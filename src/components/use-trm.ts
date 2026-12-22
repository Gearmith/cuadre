"use client";

import { useEffect, useState } from "react";

/** TRM de una fecha, mientras se registra una compra en dólares. */
export function useTrm(date: string, enabled: boolean): { rate: number | null; failed: boolean } {
  const [result, setResult] = useState<{ date: string; rate: number | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const leaving = new AbortController();
    fetch(`/api/trm?date=${date}`, { signal: leaving.signal })
      .then(async (res) => (res.ok ? ((await res.json()) as { rate: number | null }).rate : null))
      .catch(() => null)
      .then((rate) => {
        if (!leaving.signal.aborted) setResult({ date, rate });
      });
    return () => leaving.abort();
  }, [date, enabled]);
  const current = result?.date === date ? result : null;
  return { rate: current?.rate ?? null, failed: current !== null && current.rate === null };
}
