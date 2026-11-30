create table public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  money_source_id uuid not null,
  label text not null check (length(trim(label)) between 1 and 60),
  amount numeric(14, 0) not null check (amount > 0),
  occurred_at timestamptz not null default now(),
  foreign key (user_id, money_source_id)
    references public.money_sources (user_id, id) on delete cascade
);

create index incomes_user_occurred_idx on public.incomes (user_id, occurred_at);
create index bill_occurrences_user_paid_idx on public.bill_occurrences (user_id, paid_at)
  where status = 'paid';

alter table public.incomes enable row level security;

create policy incomes_select_own on public.incomes
  for select to authenticated using ((select auth.uid()) = user_id);

create policy incomes_insert_own on public.incomes
  for insert to authenticated with check ((select auth.uid()) = user_id);

revoke all on public.incomes from anon, authenticated;
grant select, insert on public.incomes to authenticated;

create function public.load_dashboard_with_monthly_movements()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  dashboard jsonb := public.load_dashboard();
  current_user_id uuid := auth.uid();
  month_start date := date_trunc('month', (dashboard->>'today')::timestamp)::date;
  month_start_at timestamptz := month_start::timestamp at time zone 'America/Santiago';
  next_month_at timestamptz := (month_start + interval '1 month') at time zone 'America/Santiago';
  monthly_movements jsonb;
begin
  with movements as (
    select money_source_id, amount as income, 0 as paid_bill
    from public.incomes
    where user_id = current_user_id
      and occurred_at >= month_start_at and occurred_at < next_month_at
    union all
    select money_source_id, 0, amount
    from public.bill_occurrences
    where user_id = current_user_id and status = 'paid'
      and paid_at >= month_start_at and paid_at < next_month_at
  ),
  totals as (
    select money_source_id, sum(income) as income_total, sum(paid_bill) as paid_bill_total
    from movements
    group by money_source_id
  )
  select coalesce(jsonb_object_agg(money_source_id, jsonb_build_object(
    'incomeTotal', income_total, 'paidBillTotal', paid_bill_total
  )), '{}'::jsonb)
  into monthly_movements
  from totals;

  return dashboard || jsonb_build_object('monthlyMovements', monthly_movements);
end;
$function$;

revoke all on function public.load_dashboard_with_monthly_movements() from public, anon;
grant execute on function public.load_dashboard_with_monthly_movements() to authenticated;
