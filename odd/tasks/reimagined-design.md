# Reimagined design

Objective: replace the "Billete" interface with "Cuadre reimaginado" for every user. Branch: `feat/reimagined-design` (from `main`). Delivery: `ask-on-risk`.
Tests: `npm test`, `npx tsc --noEmit`, `npx eslint .`, `npm run build`, local browser run against a throwaway database.

## Specs

- S1. "cambiemos la intefaz para todos": one design, no selector.
- S2. Source: "El diseno esta en una carpeta dentro de descargas que se llama cuadre reimaginado. Ahi estan los html y los zips con los png". Tokens, sizes and states come from `Componentes`; screens from `Diseño base corregido`, `Presupuesto`, `Tarjeta de crédito`, `Agregar y editar` and `320 px y en inglés`.
- S3. Existing features, data and server actions keep working. No database change.
- S4. Assumption: screens the design does not include (debt forms, account forms, settings, sign-in, search) use its component sheet.
- S5. Assumption: sliders follow the written rule (app green, visible rail, exact-value field), not the blue dot in the PNG export, which is a capture defect.

## Tasks

- [x] T1 (S1, S2) Tokens, Inter, base components, navigation. Route: inline.
- [x] T2 (S2, S3) Summary with day-by-day balance curve. Route: inline.
- [x] T3 (S2, S3) Add and edit sheet with keypad, account, date and note steps. Route: inline.
- [x] T4 (S2, S3) Transactions, accounts, credit card. Route: inline.
- [x] T5 (S2, S3) Budget, debts, projection. Route: inline.
- [x] T6 (S4) Settings, sign-in, setup, general states, app icon colors, DESIGN.md. Route: inline.
- [x] T7 (S1-S5) Browser run in light, dark, 320 px, 390 px and desktop, Spanish and English. Route: inline.

## Log

- L1 (2026-12-22, user): "Sabes que, no, cambiemos la intefaz para todos. Es la que me gusta a mi y la app la estoy haciendo yo. El diseno esta en una carpeta dentro de descargas que se llama cuadre reimaginado. Ahi estan los html y los zips con los png"
- Risk: none on data (no migration, same server actions). Engram mirror pending: the automatic check could not review the save call.
- 2026-12-22: T1-T7 done. Token names changed, so screens could not compile separately: libraries go in one commit and the whole interface in another, above the 400-line heuristic.
- Dropped with the old design: "Incluir bolsillos" toggle and daily bars (replaced by the balance curve). Future dates can no longer be picked. The budget side panel of the desktop design became the page `/budgets/[category]`.
- Evidence: 22 unit tests, tsc, eslint and build pass. Browser run against a throwaway database: 42 flow checks pass; 26 pages without sideways overflow at 320, 390, 768 and 1280 px. Not tested: real Supabase project, Safari on iPhone.
- Fixed on the way: the "deleted" notice was lost when the deleted row disappeared first.
- L2 (2026-12-22, user): "Necesito el boton de incluir bolsillos, no quiero ver el saldo completo siempre. Ademas revisa como se hizo en komorebi la parte de las horas y la bateria en iphone, ademas de la parte del logo inicial cuando carga la app."
- 2026-12-22: the "Incluir bolsillos" toggle is back on Summary and Accounts, off by default. Ported from komorebi (`e5060c9`): `ClockStrip` with the `default` status bar, iOS launch images and the in-app splash. Browser checks pass, including the splash matching the iOS image in light and dark. Pending: real iPhone check.
- L3 (2026-12-22, user): "hay botones que les doy click y como que esperan respuesta del BE para poder hacer la transicion, digamos en la vista de resumen cuando le doy a ver todos en los gastos [...] Cuando hago cambio de mes en movimientos igual, cuando quiero cambiar entre todo, gastos, ingresos y entre cuentas igual. Y asi hay varios sitios del sistema, esta es una cuestion que hay que arreglar."
- 2026-12-22: with 300 ms added to every backend call, the first visible change went from 620-940 ms to under 20 ms on 15 taps. Branch `feat/instant-navigation`, from `main` after PR #2. Pending: check on the real iPhone against the real Supabase.
