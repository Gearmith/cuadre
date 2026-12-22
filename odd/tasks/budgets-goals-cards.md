# Budgets, quick entry, search, goals, credit cards

Branch: `feat/budgets-goals-cards`. Delivery: `ask-on-risk` (only when publishing). Tests: `npm test` (node:test).
Checks: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Specs

- **S1** "Presupuesto por categoría y desglose del mes": "¿En qué se me va?" y "¿cuánto me queda?" Monthly limit per expense category.
- **S2** "Registro rápido: repetir movimiento, sugerir categoría según nota, frecuentes primero". Fewer taps per expense.
- **S3** "Búsqueda, filtros y exportar CSV". Today only month and type can be filtered.
- **S4** "Metas en cajitas: monto y fecha", using the existing pockets.
- **S5** "Tarjeta de crédito: cupo, corte y fecha de pago". Today it is only a negative balance.
- **S6** Tone when over budget or behind on a goal: "Cercana y directa", for example "Te pasaste $40.000 en Comida".

Assumptions: budgets are one recurring monthly limit per category, applied to past months too. The card estimate does not model installments.
Out of scope: recurring transactions, linking debt payments to accounts, future-month navigation.

## Tasks

- [x] T1 (S1, S4, S5) Migration 004 and data layer. Inline.
- [x] T2 (S1, S6) Budget page and summary section. Inline.
- [x] T3 (S2) Quick entry. Inline.
- [x] T4 (S3) Search, filters, CSV. Inline.
- [x] T5 (S4, S6) Pocket goals. Inline.
- [x] T6 (S5) Credit card cycle. Inline.
- [x] T7 End-to-end check, visual review, docs. Inline.

## Log

- **L1** (2026-12-22) "Me gustaria mucho implementar 2, 3, 4, 5 y 6". Numbers refer to the improvement table: budgets, quick entry, search/CSV, pocket goals, credit card.
- (2026-12-22) Product answers: used by "Yo y mi familia o pareja"; "Al momento de pagar, Revisión semanal o mensual"; tone "Cercana y directa".
- (2026-12-22) Engram mirror pending: the memory call could not be reviewed in auto mode.
- (2026-12-22) Evidence: `npm test` 13 pass; `tsc`, `eslint` and `next build` clean. Tests were written before the code but RED was not run.
- (2026-12-22) End-to-end in Chrome against Postgres 17 + PostgREST with a stubbed auth server: 29 checks pass (mobile, 320px overflow, es/en, CSV over 1000 rows). Migration 004 runs twice without errors. RLS: another user cannot read, change, insert or reassign budgets; anon is denied.
- (2026-12-22) Not checked: the user's real Supabase project, Safari/iPhone, the installed-app shortcut.
