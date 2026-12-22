import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetOverview } from "@/lib/budgets";
import { cardCycle, cardStatement } from "@/lib/cards";
import { goalPlan } from "@/lib/goals";

test("budget: spent, left and over per category, limits first by usage", () => {
  const o = budgetOverview(
    [
      { type: "expense", category: "food", amount: 240 },
      { type: "expense", category: "home", amount: 500 },
      { type: "expense", category: "car", amount: 30 },
      { type: "income", category: "salary", amount: 9000 },
    ],
    [
      { category: "food", amount: 200 },
      { category: "home", amount: 1000 },
      { category: "fun", amount: 100 },
    ],
  );
  assert.deepEqual(o.rows.map((r) => [r.category, r.spent, r.limit, r.left]), [
    ["food", 240, 200, -40],
    ["home", 500, 1000, 500],
    ["fun", 0, 100, 100],
    ["car", 30, null, null],
  ]);
  assert.equal(o.spent, 770);
  assert.equal(o.limit, 1300);
  assert.equal(o.spentInLimits, 740);
});

test("goal: monthly saving needed until the date", () => {
  assert.deepEqual(goalPlan(400, 1000, "2027-06-15", "2026-12-22"), { status: "saving", missing: 600, percent: 40, months: 6, perMonth: 100 });
});

test("goal: no date, reached, past date and nearly complete", () => {
  assert.deepEqual(goalPlan(250, 1000, null, "2026-12-22"), { status: "saving", missing: 750, percent: 25, months: null, perMonth: null });
  assert.equal(goalPlan(1000, 1000, "2026-01-01", "2026-12-22").status, "reached");
  assert.equal(goalPlan(10, 1000, "2026-12-01", "2026-12-22").status, "late");
  assert.equal(goalPlan(999, 1000, null, "2026-12-22").percent, 99);
  assert.equal(goalPlan(-50, 1000, null, "2026-12-22").percent, 0);
  // Less than a month left: everything is needed now.
  assert.equal(goalPlan(0, 1000, "2027-01-05", "2026-12-22").perMonth, 1000);
});

test("card: cycle crosses month and year", () => {
  assert.deepEqual(cardCycle("2026-12-22", 15, 5), { lastCut: "2026-12-15", nextCut: "2027-01-15", due: "2027-01-05" });
  assert.deepEqual(cardCycle("2026-12-10", 15, 5), { lastCut: "2026-11-15", nextCut: "2026-12-15", due: "2026-12-05" });
  assert.deepEqual(cardCycle("2026-12-15", 15, 30), { lastCut: "2026-12-15", nextCut: "2027-01-15", due: "2026-12-30" });
});

test("card: day 31 falls on the last day of short months", () => {
  assert.deepEqual(cardCycle("2027-03-01", 31, 15), { lastCut: "2027-02-28", nextCut: "2027-03-31", due: "2027-03-15" });
});

test("card: statement separates what was owed at the cut from new purchases", () => {
  // Owes 900 today: 1000 at the cut, paid 400, bought 300 after it.
  assert.deepEqual(cardStatement(-900, [{ delta: 400 }, { delta: -300 }]), { atCut: 1000, toPay: 600, newCharges: 300 });
  assert.deepEqual(cardStatement(-100, [{ delta: 500 }, { delta: -100 }]), { atCut: 500, toPay: 0, newCharges: 100 });
  assert.deepEqual(cardStatement(50, []), { atCut: 0, toPay: 0, newCharges: 0 });
});
