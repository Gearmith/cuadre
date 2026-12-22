import assert from "node:assert/strict";
import { test } from "node:test";
import { pressKey, typedAmount } from "@/lib/amount-input";
import { monthGrid } from "@/lib/calendar";
import { curvePath, dayBalances } from "@/lib/day-balance";
import { payoffBalances, payoffPlan } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

const tx = (occurred_on: string, type: "income" | "expense", amount: number) => ({ occurred_on, type, amount });

test("day balances walk back from today's total", () => {
  const txs = [tx("2026-12-01", "income", 1000), tx("2026-12-02", "expense", 300), tx("2026-12-04", "expense", 200)];
  assert.deepEqual(dayBalances(5000, txs, "2026-12", "2026-12-04"), [5500, 5200, 5200, 5000]);
});

test("a past month ends with the balance it really had", () => {
  const txs = [tx("2026-11-30", "income", 400), tx("2026-12-02", "expense", 100)];
  const days = dayBalances(1000, txs, "2026-11", "2026-12-04");
  assert.equal(days.length, 30);
  assert.equal(days[28], 700);
  assert.equal(days[29], 1100);
});

test("entries dated after today do not bend the curve", () => {
  assert.deepEqual(dayBalances(900, [tx("2026-12-20", "expense", 100)], "2026-12", "2026-12-02"), [900, 900]);
});

test("curve stays inside its box, also when nothing changes", () => {
  const flat = curvePath([500, 500], 31);
  assert.equal(flat.points[0].y, 50);
  const { points } = curvePath([0, 100, 50], 31);
  assert.ok(points.every((p) => p.y >= 0 && p.y <= 100 && p.x >= 0 && p.x <= 100));
  assert.ok(points[1].y < points[0].y);
});

test("typed amounts are grouped as the person writes", () => {
  assert.equal(typedAmount("38500", "es"), "38.500");
  assert.equal(typedAmount("$38.50", "es"), "3.850");
  assert.equal(typedAmount("1200,756", "es"), "1.200,75");
  assert.equal(typedAmount("1200.5", "en"), "1,200.5");
  assert.equal(typedAmount("000", "es"), "");
  assert.equal(typedAmount("$", "es"), "");
  assert.equal(typedAmount("0,5", "es"), "0,5");
});

test("keypad adds, triples zeros and deletes", () => {
  assert.equal(pressKey("38", "000", "es"), "38.000");
  assert.equal(pressKey("", "000", "es"), "");
  assert.equal(pressKey("38.000", "del", "es"), "3.800");
  assert.equal(pressKey("12", ",", "es"), "12,");
  assert.equal(pressKey("12,5", ",", "es"), "12,5");
});

test("month grid starts on Monday in Spanish and Sunday in English", () => {
  // 1 December 2026 is a Tuesday.
  assert.deepEqual(monthGrid("2026-12", "es").slice(0, 3), [null, "2026-12-01", "2026-12-02"]);
  assert.deepEqual(monthGrid("2026-12", "en").slice(0, 3), [null, null, "2026-12-01"]);
  assert.equal(monthGrid("2026-12", "es").at(-1), "2026-12-31");
});

test("money has no space after the symbol", () => {
  assert.equal(formatMoney(-38500, "es", "COP"), "−$38.500");
});

test("debt balances cover every remaining payment", () => {
  const balances = payoffBalances(1000, 0, "monthly", 400);
  assert.deepEqual(balances, [1000, 600, 200]);
  assert.equal(payoffBalances(6850000, 24.5, "annual", 480000).length, payoffPlan(6850000, 24.5, "annual", 480000).months);
  assert.deepEqual(payoffBalances(1000, 10, "monthly", 50), []);
});
