import assert from "node:assert/strict";
import { test } from "node:test";
import { cardDeltas, cardStatement } from "@/lib/cards";
import type { Entry } from "@/lib/types";
import { formatUsd, fullBalance, missingRate, trmFor, trmFromXml, usdToCop } from "@/lib/usd";

test("dollars are never shown with the peso symbol", () => {
  assert.equal(formatUsd(-1234.5, "es"), "−US$1.234,50");
  assert.equal(formatUsd(20, "en", true), "+US$20");
});

test("rate of a date: that day, or the last one published before it", () => {
  const rows = [
    { valor: "3472.7", vigenciadesde: "2026-12-23T00:00:00.000" },
    { valor: "3405.82", vigenciadesde: "2026-12-22T00:00:00.000" },
    { valor: "3445.69", vigenciadesde: "2026-12-19T00:00:00.000" },
  ];
  assert.equal(trmFor(rows, "2026-12-22"), 3405.82);
  assert.equal(trmFor(rows, "2026-12-21"), 3445.69);
  assert.equal(trmFor(rows, "2026-12-01"), null);
  assert.equal(trmFor([], "2026-12-22"), null);
});

test("full balance adds dollars with today's rate, and says when it cannot", () => {
  const card = { balance: -500_000, usd_balance: -100.5, usd_rate: 4000 };
  assert.equal(fullBalance(card), -902_000);
  assert.equal(missingRate(card), false);
  assert.equal(fullBalance({ ...card, usd_rate: null }), -500_000);
  assert.equal(missingRate({ ...card, usd_rate: null }), true);
  assert.equal(missingRate({ balance: 5, usd_balance: null, usd_rate: null }), false);
  assert.equal(usdToCop(0.0001, 4000), 1);
});

test("each movement counts in one currency only", () => {
  const base = { id: "x", note: null, occurred_on: "2026-12-20", created_at: "" };
  const tx = (amount: number, usd_amount: number | null, type: "expense" | "income" = "expense"): Entry => ({ kind: "tx", ...base, type, account_id: "card", category: "other", amount, usd_amount });
  const move = (from: string, to: string, amount: number, usd_amount: number | null): Entry => ({ kind: "transfer", ...base, from_account_id: from, to_account_id: to, amount, usd_amount });
  const entries = [tx(80_000, null), tx(40_000, 10), tx(8000, 2, "income"), move("bank", "card", 50_000, null), move("bank", "card", 210_000, 50), move("card", "bank", 30_000, null)];
  assert.deepEqual(cardDeltas(entries, "card", "cop").map((d) => d.delta), [-80_000, 50_000, -30_000]);
  const usd = cardDeltas(entries, "card", "usd");
  assert.deepEqual(usd.map((d) => d.delta), [-10, 2, 50]);
  // Owes US$58 today; US$100 were on the statement and US$52 are already paid.
  assert.deepEqual(cardStatement(-58, usd), { atCut: 100, toPay: 48, newCharges: 10 });
});

test("official service: reads the rate, and nothing from a failed answer", () => {
  assert.equal(trmFromXml("<return><unit>COP</unit><value>3405.82</value><success>true</success></return>"), 3405.82);
  assert.equal(trmFromXml("<return><value>0</value><success>false</success></return>"), null);
  assert.equal(trmFromXml("<return><success>true</success></return>"), null);
  assert.equal(trmFromXml("<html>Service unavailable</html>"), null);
});
