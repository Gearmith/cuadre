-- Cuadre - presupuestos por categoria, metas de bolsillos y datos de tarjetas de credito.
-- Ejecutar una vez en Supabase > SQL Editor (se puede repetir sin problema).

-- Limite mensual por categoria de gasto. Uno por persona y categoria.
create table if not exists public.budgets (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category   text not null check (char_length(category) between 1 and 30),
  amount     numeric(14, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, category)
);

grant select, insert, update, delete on public.budgets to authenticated;

alter table public.budgets enable row level security;

drop policy if exists "own budgets" on public.budgets;
create policy "own budgets" on public.budgets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Bolsillos: cuanto se quiere juntar y para cuando.
-- Tarjetas: cupo, dia de corte y dia limite de pago (31 = ultimo dia del mes).
alter table public.accounts
  add column if not exists goal_amount numeric(14, 2) check (goal_amount is null or goal_amount > 0),
  add column if not exists goal_date date,
  add column if not exists credit_limit numeric(14, 2) check (credit_limit is null or credit_limit > 0),
  add column if not exists statement_day smallint check (statement_day is null or statement_day between 1 and 31),
  add column if not exists payment_day smallint check (payment_day is null or payment_day between 1 and 31);
