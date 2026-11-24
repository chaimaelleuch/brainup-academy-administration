create or replace function public.get_dashboard_data(p_months integer default 12)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
with params as (
  select
    greatest(1, least(coalesce(p_months, 12), 36)) as months,
    (now() at time zone 'Africa/Tunis')::date as today
),
month_keys as (
  select
    date_trunc(
      'month',
      p.today::timestamp - make_interval(months => g.i)
    )::date as month
  from params p
  cross join lateral generate_series(0, p.months - 1) as g(i)
),
period_bounds as (
  select
    min(month) as first_month,
    (
      date_trunc('month', p.today::timestamp) + interval '1 month'
    )::date as after_last_month,
    p.today
  from month_keys
  cross join params p
  group by p.today
),
finance_by_month as (
  select
    date_trunc('month', m.movement_date)::date as month,
    coalesce(
      sum(m.amount) filter (
        where m.direction = 'in'
          and m.movement_kind = 'revenue'
      ),
      0
    )::numeric(12,3) as revenue,
    coalesce(
      sum(m.amount) filter (
        where m.direction = 'out'
          and m.movement_kind = 'expense'
      ),
      0
    )::numeric(12,3) as expenses
  from public.cash_movements m
  cross join period_bounds b
  where m.movement_date >= b.first_month
    and m.movement_date < b.after_last_month
  group by 1
),
enrollments_by_month as (
  select
    date_trunc('month', e.enrollment_date)::date as month,
    count(*)::integer as total
  from public.enrollments e
  cross join period_bounds b
  where e.enrollment_date >= b.first_month
    and e.enrollment_date < b.after_last_month
  group by 1
),
bookings_by_module as (
  select
    coalesce(m.name, 'Module supprimé') as label,
    count(*)::integer as total
  from public.bookings b
  join public.modules m on m.id = b.module_id
  cross join period_bounds p
  where b.session_date >= p.first_month
    and b.session_date < p.after_last_month
  group by m.name
),
bookings_by_age as (
  select
    s.age_group as label,
    count(*)::integer as total
  from public.bookings b
  join public.schedule_slots s on s.id = b.slot_id
  cross join period_bounds p
  where b.session_date >= p.first_month
    and b.session_date < p.after_last_month
  group by s.age_group
),
full_session_counts as (
  select
    b.session_date,
    m.name as module,
    s.starts_at,
    s.age_group,
    s.capacity,
    count(*)::integer as reserved
  from public.bookings b
  join public.schedule_slots s on s.id = b.slot_id
  join public.modules m on m.id = b.module_id
  cross join params p
  where b.session_date >= p.today
    and b.session_date <= p.today + 30
  group by
    b.session_date,
    b.slot_id,
    b.module_id,
    s.starts_at,
    s.age_group,
    s.capacity,
    m.name
),
full_sessions as (
  select
    jsonb_agg(
      jsonb_build_object(
        'date', session_date,
        'module', module,
        'startsAt', starts_at,
        'ageGroup', age_group,
        'reserved', reserved,
        'capacity', capacity
      )
      order by session_date, starts_at, module
    ) as rows
  from full_session_counts
  where reserved >= capacity
),
metrics as (
  select
    (
      select count(distinct (e.phone, e.child_name))
      from public.enrollments e
    ) as enrolled_students,

    (
      select count(*)
      from public.enrollments e
      cross join params p
      where e.start_date <= p.today
        and e.end_date >= p.today
    ) as active_trainings,

    (
      select count(*)
      from public.bookings b
      cross join params p
      where b.session_date = p.today
    ) as bookings_today,

    (
      select count(*)
      from public.interviews i
      where i.appointment_at >= now()
        and i.status not in ('Réalisé', 'Annulé', 'Absent')
    ) as interviews_upcoming,

    (
      select coalesce(sum(m.amount), 0)
      from public.cash_movements m
      cross join period_bounds p
      where m.direction = 'in'
        and m.movement_kind = 'revenue'
        and m.movement_date >= p.first_month
        and m.movement_date < p.after_last_month
    ) as revenue_period,

    (
      select coalesce(sum(m.amount), 0)
      from public.cash_movements m
      cross join period_bounds p
      where m.direction = 'out'
        and m.movement_kind = 'expense'
        and m.movement_date >= p.first_month
        and m.movement_date < p.after_last_month
    ) as expenses_period,

    (
      select coalesce(sum(b.current_balance), 0)
      from public.cash_account_balances b
    ) as treasury_balance,

    (
      select coalesce(sum(b.remaining_amount), 0)
      from public.enrollment_balances b
    ) as remaining_total,

    (
      select count(distinct b.phone)
      from public.enrollment_balances b
      where b.remaining_amount > 0
    ) as parents_waiting
)
select jsonb_build_object(
  'periodMonths',
  (select months from params),

  'cards',
  (select to_jsonb(metrics) from metrics),

  'financeByMonth',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'month', to_char(k.month, 'YYYY-MM'),
        'revenue', coalesce(f.revenue, 0),
        'expenses', coalesce(f.expenses, 0)
      )
      order by k.month
    )
    from month_keys k
    left join finance_by_month f using (month)
  ), '[]'::jsonb),

  'enrollmentsByMonth',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'month', to_char(k.month, 'YYYY-MM'),
        'total', coalesce(e.total, 0)
      )
      order by k.month
    )
    from month_keys k
    left join enrollments_by_month e using (month)
  ), '[]'::jsonb),

  'bookingsByModule',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'label', label,
        'total', total
      )
      order by total desc, label
    )
    from bookings_by_module
  ), '[]'::jsonb),

  'bookingsByAge',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'label', label,
        'total', total
      )
      order by label
    )
    from bookings_by_age
  ), '[]'::jsonb),

  'expensesByCategory',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'label', x.name,
        'total', x.total
      )
      order by x.total desc, x.name
    )
    from (
      select
        c.name,
        sum(e.amount)::numeric(12,3) as total
      from public.expense_categories c
      join public.expenses e
        on e.category_id = c.id
        and e.is_paid
      cross join period_bounds p
      where e.expense_date >= p.first_month
        and e.expense_date < p.after_last_month
      group by c.id, c.name
    ) x
  ), '[]'::jsonb),

  'overduePayments',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'enrollmentNumber', b.enrollment_number,
        'parent', b.parent_name,
        'child', b.child_name,
        'phone', b.phone,
        'remaining', b.remaining_amount,
        'dueDate', b.next_due_date
      )
      order by b.next_due_date
    )
    from public.enrollment_balances b
    cross join params p
    where b.remaining_amount > 0
      and b.next_due_date < p.today
  ), '[]'::jsonb),

  'endingSoon',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'enrollmentNumber', e.enrollment_number,
        'parent', e.parent_name,
        'child', e.child_name,
        'endDate', e.end_date
      )
      order by e.end_date
    )
    from public.enrollments e
    cross join params p
    where e.end_date between p.today and p.today + 30
  ), '[]'::jsonb),

  'interviewsToday',
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'parent', i.parent_name,
        'child', i.child_name,
        'phone', i.phone,
        'appointmentAt', i.appointment_at
      )
      order by i.appointment_at
    )
    from public.interviews i
    where i.status not in ('Réalisé', 'Annulé', 'Absent')
      and (i.appointment_at at time zone 'Africa/Tunis')::date =
          (now() at time zone 'Africa/Tunis')::date
  ), '[]'::jsonb),

  'fullSessions',
  coalesce((
    select jsonb_agg(session.value)
    from full_sessions f
    cross join lateral jsonb_array_elements(f.rows) as session(value)
  ), '[]'::jsonb)
);
$$;

revoke all on function public.get_dashboard_data(integer)
from public, anon;

grant execute on function public.get_dashboard_data(integer)
to authenticated;