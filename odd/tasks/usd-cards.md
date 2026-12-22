# Credit cards with debt in COP and USD

Branch `feat/usd-cards`, from `feat/instant-navigation`. Tests: `npm test`, plus browser checks.

## Specs

- S1. A credit card can also hold debt in dollars ("una de las tarjetas acumula deuda en USD y COP"), kept as its own exact balance.
- S2. The full debt of the card is visible in pesos, marked as approximate ("no me queda la deuda de la tarjeta completa").
- S3. TRM is looked up per day: each purchase uses the rate of its own date, pending debt uses today's ("TRM consultemoslo por dia mejor").
- S4. The rate of a purchase can be corrected by hand.
- S5. A dollar payment records the dollars covered and the pesos that left the account. The debt goes down exactly.
- S6. Statement and payment are separate per currency. The limit uses the total.
- S7. New migration that only adds. Current entries stay in COP. The user runs it.

## Tasks

- [x] T1 (S1, S3, S7, inline): migration 005, rate lookup, calculations and unit tests.
- [x] T2 (S1-S6, inline): card form, entry sheet, card panel, payment, lists, CSV and docs.

## Log

- L1 (2026-12-22, user): "Despues, hay que hacer un ajuste con las tarjetas de credito, en mi caso especifico, una de las tarjetas acumula deuda en USD y COP y solo tengo la opcion para COP, entonces no me queda la deuda de la tarjeta completa."
- L2 (2026-12-22, user, on the proposal): "Si implementa la tarjeta con dos saldos pero TRM consultemoslo por dia mejor, no?"
- Risk: item 1 (persisted data: balance functions are replaced).
- 2026-12-22: migration 005 applied twice over seeded data; peso balances and totals identical before and after. Browser checks pass: purchase, rate per date, rate by hand, payment, limits, CSV, source down. The source sometimes answers with an empty list, so only valid rates are cached.
- Found, not fixed (older than this work): after a validation error, the account form goes back to its saved text values.
- Pending: the user runs migration 005 in Supabase before deploying.
- L3 (2026-12-22, user): "No esta sumando la deuda en dolares a la tarjeta, ya me dejo agregarla y bien, pero no la sumo, entonces dice que debo menos de lo que realmente debo"
- 2026-12-22: likely cause: datos.gov.co took 1 to 9 s in 12 requests, with two 503, and the app waited 2.5 s. Without a rate, dollars were left out. Now the Superfinanciera service (about 0.3 s) runs alongside it, with a market rate as backup. Branch `fix/usd-card-total`.
