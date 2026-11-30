create function public.load_dashboard()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  current_user_id uuid := auth.uid();
  budget_today date := (now() at time zone 'America/Santiago')::date;
  month_start date := date_trunc('month', budget_today::timestamp)::date;
  next_month date := (month_start + interval '1 month')::date;
  month_start_at timestamptz := month_start::timestamp at time zone 'America/Santiago';
  next_month_at timestamptz := next_month::timestamp at time zone 'America/Santiago';
  last_due_date date := greatest(next_month - 1, budget_today + 29);
  dashboard jsonb;
begin
  if current_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;

  -- Fill missed months and upcoming occurrences without replacing paid or skipped rows.
  insert into public.bill_occurrences (
    user_id, money_source_id, rule_id, name, amount, due_on, period_month
  )
  select rule.user_id, rule.money_source_id, rule.id, rule.name,
    rule.estimated_amount, due.day, month.start::date
  from public.bill_rules as rule
  cross join lateral generate_series(
    date_trunc('month', rule.starts_on::timestamp),
    date_trunc('month', least(last_due_date, rule.ends_on)::timestamp),
    interval '1 month'
  ) as month(start)
  cross join lateral (
    select month.start::date + least(
      rule.day_of_month::integer,
      extract(day from (month.start + interval '1 month - 1 day'))::integer
    ) - 1 as day
  ) as due
  where rule.user_id = current_user_id
    and rule.is_active
    and isfinite(rule.starts_on)
    and due.day between rule.starts_on and least(last_due_date, rule.ends_on)
    and not exists (
      select 1 from public.bill_occurrences as occurrence
      where occurrence.rule_id = rule.id and occurrence.period_month = month.start::date
    )
  on conflict (rule_id, period_month) where rule_id is not null do nothing;

  -- Aggregate one response so the API row limit does not truncate any collection.
  with month_expenses as (
    select id, label, amount, category_id, money_source_id, occurred_at
    from public.expenses
    where user_id = current_user_id
      and occurred_at >= month_start_at and occurred_at < next_month_at
  )
  select jsonb_build_object(
    'today', budget_today,
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', source.id, 'name', source.name,
        'kind', case when source.kind = 'benefit' then 'benefit' else 'bank' end,
        'balance', coalesce(snapshot.amount, 0),
        'canPayBills', source.can_pay_bills
      ) || case when source.restriction_note is null then '{}'::jsonb
        else jsonb_build_object('restriction', source.restriction_note) end
        order by source.created_at, source.id)
      from public.money_sources as source
      left join lateral (
        select amount
        from public.balance_snapshots as balance
        where balance.user_id = source.user_id and balance.money_source_id = source.id
        order by balance.captured_at desc, balance.created_at desc, balance.id desc
        limit 1
      ) as snapshot on true
      where source.user_id = current_user_id and source.is_active
    ), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', category.id, 'name', category.name, 'sortOrder', category.sort_order
      ) order by category.sort_order, category.id)
      from public.expense_categories as category
      where category.user_id = current_user_id
        and (category.is_active or exists (
          select 1 from month_expenses as expense where expense.category_id = category.id
        ))
    ), '[]'::jsonb),
    'presets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', preset.id, 'label', preset.label, 'categoryId', preset.category_id,
        'categoryName', coalesce(category.name, 'Otros')
      ) order by preset.sort_order, preset.id)
      from public.quick_presets as preset
      left join public.expense_categories as category
        on category.user_id = preset.user_id and category.id = preset.category_id
      where preset.user_id = current_user_id and preset.is_active
    ), '[]'::jsonb),
    'bills', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', bill.id, 'name', bill.name, 'amount', bill.amount, 'dueDate', bill.due_on,
        'paid', bill.status = 'paid', 'sourceId', bill.money_source_id,
        'frequency', case when bill.rule_id is null then 'once' else 'monthly' end
      ) order by bill.due_on, bill.id)
      from public.bill_occurrences as bill
      where bill.user_id = current_user_id and bill.due_on <= last_due_date
        and bill.status <> 'skipped'
        and (bill.status = 'pending' or bill.due_on >= month_start or bill.paid_at >= month_start_at)
    ), '[]'::jsonb),
    'expenses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', expense.id, 'label', expense.label, 'amount', expense.amount,
        'categoryId', expense.category_id, 'sourceId', coalesce(expense.money_source_id::text, ''),
        'occurredAt', expense.occurred_at
      ) order by expense.occurred_at desc, expense.id)
      from month_expenses as expense
    ), '[]'::jsonb)
  ) into dashboard;

  return dashboard;
end;
$function$;

revoke all on function public.load_dashboard() from public, anon;
grant execute on function public.load_dashboard() to authenticated;
