-- Cuadre - intereses de deudas y rendimientos de cuentas.
-- Ejecutar una vez en Supabase > SQL Editor (se puede repetir sin problema).

-- Deudas: tasa (en porcentaje), si es anual efectiva o mensual, y la cuota que se paga.
alter table public.debts
  add column if not exists interest_rate numeric(7, 4) check (interest_rate is null or (interest_rate >= 0 and interest_rate <= 1000)),
  add column if not exists rate_period text not null default 'annual' check (rate_period in ('annual', 'monthly')),
  add column if not exists payment_amount numeric(14, 2) check (payment_amount is null or payment_amount > 0);

-- Abonos: que parte del abono fue a intereses (el resto baja el capital).
alter table public.debt_payments
  add column if not exists interest numeric(14, 2) not null default 0;

alter table public.debt_payments drop constraint if exists debt_payments_interest_check;
alter table public.debt_payments
  add constraint debt_payments_interest_check check (interest >= 0 and interest <= amount);

-- Cuentas, bolsillos y cajitas: tasa efectiva anual (en porcentaje) que pagan.
alter table public.accounts
  add column if not exists interest_rate numeric(7, 4) check (interest_rate is null or (interest_rate >= 0 and interest_rate <= 100));
