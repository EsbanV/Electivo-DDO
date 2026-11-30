begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
set local timezone = 'Pacific/Kiritimati';
select plan(12);

create temporary table dashboard_fixture as
select gen_random_uuid() as owner_id, gen_random_uuid() as other_user,
  gen_random_uuid() as quiet_source, gen_random_uuid() as busy_source,
  gen_random_uuid() as rule_id,
  (now() at time zone 'America/Santiago')::date as today,
  date_trunc('month', now() at time zone 'America/Santiago')::date as month_start;
grant select on dashboard_fixture to authenticated;

insert into auth.users (id)
select owner_id from dashboard_fixture
union all
select other_user from dashboard_fixture;

insert into public.money_sources (id, user_id, name, kind)
select quiet_source, owner_id, 'Fuente con menos movimientos', 'bank_account'::public.money_source_kind
from dashboard_fixture
union all
select busy_source, owner_id, 'Fuente con más movimientos', 'bank_account'::public.money_source_kind
from dashboard_fixture;

insert into public.balance_snapshots (user_id, money_source_id, amount, captured_at)
select owner_id, quiet_source, 4500, now() - interval '31 days' from dashboard_fixture
union all
select owner_id, busy_source, amount, now() - amount * interval '1 second'
from dashboard_fixture cross join generate_series(1, 1001) as amount;

insert into public.expenses (user_id, money_source_id, category_id, label, amount, occurred_at)
select fixture.owner_id, fixture.quiet_source, category.id, expense.label, 25, expense.occurred_at
from dashboard_fixture as fixture
join public.expense_categories as category on category.user_id = fixture.owner_id and category.sort_order = 0
cross join lateral (
  select 'Gasto del mes' as label,
    fixture.month_start::timestamp at time zone 'America/Santiago' as occurred_at
  from generate_series(1, 1001)
  union all
  select 'Antes del mes',
    (fixture.month_start::timestamp at time zone 'America/Santiago') - interval '1 second'
  union all
  select 'Siguiente mes',
    (fixture.month_start + interval '1 month') at time zone 'America/Santiago'
) as expense;

insert into public.bill_rules (id, user_id, money_source_id, name, estimated_amount, day_of_month, starts_on)
select rule_id, owner_id, busy_source, 'Cuenta recurrente', 900, 31,
  make_date(extract(year from today)::integer - 1, 1, 31)
from dashboard_fixture;

insert into public.bill_occurrences (user_id, money_source_id, name, amount, due_on, period_month)
select fixture.owner_id, fixture.quiet_source, bill.name, 300, bill.due_on,
  date_trunc('month', bill.due_on::timestamp)::date
from dashboard_fixture as fixture
cross join lateral (values
  ('Cuenta vencida', fixture.month_start - 1),
  ('Último día de la regla', fixture.today + 29),
  ('Fuera de la ventana', fixture.today + 31)
) as bill(name, due_on);

update public.expense_categories
set is_active = false
where user_id = (select owner_id from dashboard_fixture) and sort_order = 0;

set local role authenticated;
select set_config('request.jwt.claim.sub', owner_id::text, true) from dashboard_fixture;
create temporary table dashboard_result as select public.load_dashboard() as body;

select is((select body->>'today' from dashboard_result),
  (select today::text from dashboard_fixture), 'El calendario usa la fecha de Chile');
select is((select (source->>'balance')::integer
  from dashboard_result cross join lateral jsonb_array_elements(body->'sources') as source
  where source->>'id' = (select quiet_source::text from dashboard_fixture)),
  4500, 'Conserva el último saldo de la fuente aunque otra tenga más de 1000 registros');
select is((select (source->>'balance')::integer
  from dashboard_result cross join lateral jsonb_array_elements(body->'sources') as source
  where source->>'id' = (select busy_source::text from dashboard_fixture)),
  1, 'Elige el saldo más reciente de la fuente con más movimientos');
select is((select jsonb_array_length(body->'expenses') from dashboard_result),
  1001, 'Devuelve todos los gastos del mes y aplica ambos límites del mes de Chile');
select ok((select body->'categories' @> '[{"name":"Compras pequeñas"}]' from dashboard_result),
  'Conserva la categoría desactivada con gastos del mes');
select ok((select body->'bills' @> '[{"name":"Cuenta vencida","paid":false}]' from dashboard_result),
  'Incluye cuentas vencidas de meses anteriores');
select ok((select body->'bills' @> '[{"name":"Último día de la regla","paid":false}]' from dashboard_result),
  'Incluye el día 30 de la vista contando hoy');
select ok((select not (body->'bills' @> '[{"name":"Fuera de la ventana"}]') from dashboard_result),
  'Excluye vencimientos posteriores al mes actual y a la ventana');
select ok(exists (
  select 1 from public.bill_occurrences as bill cross join dashboard_fixture as fixture
  where bill.rule_id = fixture.rule_id
    and bill.due_on = (make_date(extract(year from fixture.today)::integer - 1, 3, 1) - 1)
), 'Recupera meses pendientes y ajusta el día 31 al final de febrero');

update public.bill_occurrences set status = 'paid', paid_at = now() where name = 'Cuenta vencida';
update dashboard_result set body = public.load_dashboard();
select ok((select body->'bills' @> '[{"name":"Cuenta vencida","paid":true}]' from dashboard_result),
  'Mantiene el pago de una cuenta vencida visible para poder deshacerlo');
select is((select count(*) from public.bill_occurrences where rule_id is not null),
  (select count(distinct period_month) from public.bill_occurrences where rule_id is not null),
  'Recargar no duplica ocurrencias mensuales');
select set_config('request.jwt.claim.sub', other_user::text, true) from dashboard_fixture;
select ok(public.load_dashboard() @> '{"sources":[],"bills":[],"expenses":[]}',
  'El resumen de otra cuenta no devuelve las filas de prueba');

select * from finish();
rollback;
