begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
set local timezone = 'Pacific/Kiritimati';
select plan(5);

create temporary table movement_fixture as
select gen_random_uuid() as owner_id, gen_random_uuid() as other_user_id,
  gen_random_uuid() as source_id, gen_random_uuid() as other_source_id,
  date_trunc('month', now() at time zone 'America/Santiago') as month_start;
grant select on movement_fixture to authenticated;

insert into auth.users (id)
select owner_id from movement_fixture
union all
select other_user_id from movement_fixture;

insert into public.money_sources (id, user_id, name, kind)
select source_id, owner_id, 'Cuenta principal', 'bank_account'::public.money_source_kind from movement_fixture
union all
select other_source_id, other_user_id, 'Otra cuenta', 'bank_account'::public.money_source_kind from movement_fixture;

set local role authenticated;
select set_config('request.jwt.claim.sub', owner_id::text, true) from movement_fixture;

insert into public.incomes (user_id, money_source_id, label, amount, occurred_at)
select owner_id, source_id, income.label, income.amount, income.occurred_at
from movement_fixture
cross join lateral (values
  ('Antes del mes', 800, (month_start at time zone 'America/Santiago') - interval '1 second'),
  ('Inicio del mes', 150, month_start at time zone 'America/Santiago'),
  ('Ingreso actual', 350, now()),
  ('Siguiente mes', 900, (month_start + interval '1 month') at time zone 'America/Santiago')
) as income(label, amount, occurred_at);

insert into public.bill_occurrences (user_id, money_source_id, name, amount, due_on, period_month, status, paid_at)
select owner_id, source_id, 'Pago adelantado', 750, (month_start + interval '3 months')::date,
  (month_start + interval '3 months')::date, 'paid', now()
from movement_fixture;

select is(
  public.load_dashboard_with_monthly_movements()->'monthlyMovements'->(select source_id::text from movement_fixture),
  '{"incomeTotal":500,"paidBillTotal":750}'::jsonb,
  'Suma solo ingresos del mes chileno y cuenta los pagos por su fecha de pago'
);

update public.bill_occurrences set status = 'pending', paid_at = null where name = 'Pago adelantado';
select is(
  public.load_dashboard_with_monthly_movements()->'monthlyMovements'->(select source_id::text from movement_fixture),
  '{"incomeTotal":500,"paidBillTotal":0}'::jsonb,
  'Quita del total los pagos deshechos'
);

select throws_ok(
  $$insert into public.incomes (user_id, money_source_id, label, amount)
    select owner_id, other_source_id, 'Ingreso en fuente ajena', 100 from movement_fixture$$,
  '23503', null, 'Rechaza un ingreso en una fuente de otro usuario'
);
select throws_ok(
  $$insert into public.incomes (user_id, money_source_id, label, amount)
    select other_user_id, other_source_id, 'Ingreso de otro usuario', 100 from movement_fixture$$,
  '42501', null, 'Rechaza un ingreso a nombre de otro usuario'
);

select set_config('request.jwt.claim.sub', other_user_id::text, true) from movement_fixture;
select is(public.load_dashboard_with_monthly_movements()->'monthlyMovements', '{}'::jsonb,
  'El resumen no muestra los ingresos de otra cuenta');

select * from finish();
rollback;
