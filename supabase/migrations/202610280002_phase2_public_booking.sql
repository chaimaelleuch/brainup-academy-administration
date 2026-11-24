update public.schedule_slots set capacity_scope = 'per_module' where capacity_scope is distinct from 'per_module';
alter table public.schedule_slots alter column capacity_scope set default 'per_module';
alter table public.schedule_slots alter column capacity_scope set not null;

update public.plan_templates set price = 0 where price is null;
alter table public.plan_templates alter column price set default 0;
alter table public.plan_templates alter column price set not null;

alter table public.enrollments
  add column renewed_from_id uuid references public.enrollments(id) on delete restrict;

update public.enrollments set next_due_date = start_date where next_due_date is null;
alter table public.enrollments alter column next_due_date set not null;

create or replace function public.initialize_enrollment_due_date()
returns trigger
language plpgsql
    set search_path = pg_catalog, public, pg_temp
as $$
begin
  if tg_op = 'INSERT' and new.next_due_date is null then
    new.next_due_date := new.start_date;
  elsif tg_op = 'UPDATE' and new.start_date is distinct from old.start_date
    and old.next_due_date is not distinct from old.start_date then
    new.next_due_date := new.start_date;
  end if;
  return new;
end;
$$;

drop trigger if exists enrollments_initialize_due_date on public.enrollments;
create trigger enrollments_initialize_due_date
before insert or update of start_date, next_due_date on public.enrollments
for each row execute function public.initialize_enrollment_due_date();

create or replace function public.get_booking_availability(
  p_month date,
  p_age_group text,
  p_module_id uuid
)
returns table (
  session_date date,
  slot_id uuid,
  starts_at time,
  ends_at time,
  capacity integer,
  booked_count integer,
  remaining_places integer
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if p_age_group not in ('Enfant', 'Adolescent') then
    raise exception 'Tranche d’âge invalide.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.modules where id = p_module_id and is_active) then
    raise exception 'Module indisponible.' using errcode = '22023';
  end if;

  return query
  with days as (
    select day_value::date as lesson_date
    from generate_series(
      date_trunc('month', p_month)::date,
      (date_trunc('month', p_month) + interval '1 month - 1 day')::date,
      interval '1 day'
    ) as days_series(day_value)
  )
  select d.lesson_date, s.id, s.starts_at, s.ends_at, s.capacity,
    count(b.id)::integer as booked_count,
    greatest(s.capacity - count(b.id)::integer, 0) as remaining_places
  from days d
  join public.modules m on m.id = p_module_id and m.is_active
    and extract(dow from d.lesson_date)::integer = m.weekday
  join public.schedule_slots s on s.weekday = m.weekday
    and s.age_group = p_age_group and s.is_active
  join public.slot_modules sm on sm.slot_id = s.id and sm.module_id = m.id
  left join public.bookings b on b.slot_id = s.id and b.module_id = m.id and b.session_date = d.lesson_date
  where d.lesson_date >= (now() at time zone 'Africa/Tunis')::date
    and not exists (select 1 from public.blocked_dates bd where bd.blocked_date = d.lesson_date)
  group by d.lesson_date, s.id, s.starts_at, s.ends_at, s.capacity
  order by d.lesson_date, s.starts_at;
end;
$$;

revoke all on function public.get_booking_availability(date, text, uuid) from public, anon, authenticated;
grant execute on function public.get_booking_availability(date, text, uuid) to anon, authenticated;