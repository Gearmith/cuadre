-- Cuadre - tarjetas de credito con deuda en pesos y en dolares.
-- Ejecutar una vez en Supabase > SQL Editor (se puede repetir sin problema).
-- Solo agrega: lo que ya existe sigue en pesos.

-- Saldo inicial en dolares (negativo = deuda). null = la tarjeta no maneja dolares.
alter table public.accounts
  add column if not exists usd_initial_balance numeric(14, 2);
alter table public.accounts drop constraint if exists accounts_usd_only_credit;
alter table public.accounts
  add constraint accounts_usd_only_credit check (usd_initial_balance is null or kind = 'credit');

-- Compra en dolares: usd_amount es lo que se debe; amount, su valor en pesos con la tasa de ese dia.
alter table public.transactions
  add column if not exists usd_amount numeric(14, 2) check (usd_amount is null or usd_amount > 0);

-- Pago de la deuda en dolares: amount son los pesos que salieron; usd_amount, los dolares que cubrieron.
alter table public.transfers
  add column if not exists usd_amount numeric(14, 2) check (usd_amount is null or usd_amount > 0);

-- Saldo de cada cuenta: pesos y dolares por separado.
begin;
drop function if exists public.account_balances();
create function public.account_balances()
returns table (account_id uuid, balance numeric, usd_balance numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    a.id,
    a.initial_balance
      + coalesce((select sum(case when t.type = 'income' then t.amount else -t.amount end)
                  from public.transactions t where t.account_id = a.id and t.usd_amount is null), 0)
      + coalesce((select sum(x.amount) from public.transfers x where x.to_account_id = a.id and x.usd_amount is null), 0)
      - coalesce((select sum(x.amount) from public.transfers x where x.from_account_id = a.id), 0),
    a.usd_initial_balance
      + coalesce((select sum(case when t.type = 'income' then t.usd_amount else -t.usd_amount end)
                  from public.transactions t where t.account_id = a.id), 0)
      + coalesce((select sum(x.usd_amount) from public.transfers x where x.to_account_id = a.id), 0)
  from public.accounts a
  where a.user_id = (select auth.uid());
$$;
grant execute on function public.account_balances() to authenticated;

-- Total: initial + income - expense son los pesos; usd, los dolares.
-- Los pagos de deuda en dolares cuentan en expense: esos pesos salieron y no entraron a otra cuenta en pesos.
drop function if exists public.balance_totals();
create function public.balance_totals()
returns table (income numeric, expense numeric, initial numeric, usd numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce((select sum(amount) from public.transactions where type = 'income' and usd_amount is null and user_id = (select auth.uid())), 0),
    coalesce((select sum(amount) from public.transactions where type = 'expense' and usd_amount is null and user_id = (select auth.uid())), 0)
      + coalesce((select sum(amount) from public.transfers where usd_amount is not null and user_id = (select auth.uid())), 0),
    coalesce((select sum(initial_balance) from public.accounts where user_id = (select auth.uid())), 0),
    coalesce((select sum(usd_initial_balance) from public.accounts where user_id = (select auth.uid())), 0)
      + coalesce((select sum(case when type = 'income' then usd_amount else -usd_amount end) from public.transactions where user_id = (select auth.uid())), 0)
      + coalesce((select sum(usd_amount) from public.transfers where user_id = (select auth.uid())), 0);
$$;
grant execute on function public.balance_totals() to authenticated;
commit;
