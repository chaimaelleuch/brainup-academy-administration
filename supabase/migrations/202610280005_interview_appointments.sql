insert into public.system_settings (setting_key, setting_value)
values (
  'appointment_schedule',
  '{"weekdays":[1,2,3,4,5,6],"opensAt":"09:00","closesAt":"17:00","pauseStartsAt":"13:00","pauseEndsAt":"14:00","slotMinutes":30}'::jsonb
)
on conflict (setting_key) do nothing;

drop policy if exists appointment_schedule_read on public.system_settings;
create policy appointment_schedule_read on public.system_settings
for select to authenticated
using (
  setting_key = 'appointment_schedule'
  and (
    public.has_permission('calls', 'view') or public.has_permission('calls', 'create')
    or public.has_permission('calls', 'update') or public.has_permission('interviews', 'view')
    or public.has_permission('interviews', 'create') or public.has_permission('interviews', 'update')
    or public.has_permission('settings', 'view')
  )
);

do $$
begin
  if exists (
    select 1
    from public.interviews a
    join public.interviews b on a.id < b.id
      and a.status in ('Programmé', 'Réalisé', 'Absent')
      and b.status in ('Programmé', 'Réalisé', 'Absent')
      and a.appointment_at < b.appointment_at + interval '30 minutes'
      and a.appointment_at + interval '30 minutes' > b.appointment_at
  ) then
    raise exception 'Des entretiens actifs se chevauchent déjà. Résolvez les conflits avant cette migration.';
  end if;
end;
$$;

create unique index if not exists interviews_active_slot_unique_idx
  on public.interviews (appointment_at)
  where status in ('Programmé', 'Réalisé', 'Absent');

drop function if exists public.get_available_interview_slots(date, uuid, uuid);

create function public.get_available_interview_slots(
  p_month date,
  p_ignore_interview_id uuid default null,
  p_call_id uuid default null
)
returns table (appointment_date date, starts_at time, ends_at time, appointment_at timestamptz)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_schedule jsonb;
  v_opens_at time;
  v_closes_at time;
  v_pause_starts_at time;
  v_pause_ends_at time;
  v_slot_minutes integer;
  v_step_count integer;
begin
  if p_month is null then raise exception 'Le mois du calendrier est obligatoire.' using errcode = '22023'; end if;
  if p_call_id is not null then
    if not public.has_permission('calls', 'update') then raise exception 'Permission refusée pour planifier un appel.' using errcode = '42501'; end if;
  elsif p_ignore_interview_id is not null then
    if not public.has_permission('interviews', 'update') then raise exception 'Permission refusée pour modifier un entretien.' using errcode = '42501'; end if;
  elsif not public.has_permission('interviews', 'create') then
    raise exception 'Permission refusée pour créer un entretien.' using errcode = '42501';
  end if;

  select setting_value into v_schedule from public.system_settings where setting_key = 'appointment_schedule';
  if v_schedule is null then raise exception 'Les horaires de réception ne sont pas configurés dans Paramètres.' using errcode = '55000'; end if;
  v_opens_at := (v_schedule ->> 'opensAt')::time;
  v_closes_at := (v_schedule ->> 'closesAt')::time;
  v_pause_starts_at := (v_schedule ->> 'pauseStartsAt')::time;
  v_pause_ends_at := (v_schedule ->> 'pauseEndsAt')::time;
  v_slot_minutes := coalesce((v_schedule ->> 'slotMinutes')::integer, 30);
  if v_slot_minutes <> 30 or v_opens_at >= v_closes_at or v_pause_starts_at >= v_pause_ends_at then
    raise exception 'Les horaires de réception configurés sont invalides.' using errcode = '22023';
  end if;
  v_step_count := floor(extract(epoch from (v_closes_at - v_opens_at)) / 1800)::integer;

  return query
  with days as (
    select day_value::date as slot_date
    from generate_series(date_trunc('month', p_month)::date,
      (date_trunc('month', p_month) + interval '1 month - 1 day')::date, interval '1 day') as date_series(day_value)
  ), candidates as (
    select d.slot_date, d.slot_date + v_opens_at + ticks.tick * interval '30 minutes' as local_start
    from days d
    cross join lateral generate_series(0, v_step_count - 1) as ticks(tick)
    where extract(isodow from d.slot_date)::integer in (
      select jsonb_array_elements_text(v_schedule -> 'weekdays')::integer
    )
  )
  select c.slot_date, c.local_start::time, (c.local_start + interval '30 minutes')::time,
    c.local_start at time zone 'Africa/Tunis'
  from candidates c
  where c.local_start + interval '30 minutes' <= c.slot_date + v_closes_at
    and not (c.local_start < c.slot_date + v_pause_ends_at
      and c.local_start + interval '30 minutes' > c.slot_date + v_pause_starts_at)
    and (
      c.local_start > (now() at time zone 'Africa/Tunis')
      or exists (
        select 1 from public.interviews current_interview
        where current_interview.appointment_at = c.local_start at time zone 'Africa/Tunis'
          and (current_interview.id = p_ignore_interview_id or current_interview.call_id = p_call_id)
      )
    )
    and not exists (
      select 1 from public.interviews occupied
      where occupied.status in ('Programmé', 'Réalisé', 'Absent')
        and occupied.appointment_at < (c.local_start + interval '30 minutes') at time zone 'Africa/Tunis'
        and occupied.appointment_at + interval '30 minutes' > c.local_start at time zone 'Africa/Tunis'
        and occupied.id is distinct from p_ignore_interview_id
        and (p_call_id is null or occupied.call_id is distinct from p_call_id)
    )
  order by c.slot_date, c.local_start;
end;
$$;

create or replace function public.enforce_interview_slot()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_schedule jsonb;
  v_local_start timestamp;
  v_slot_time time;
  v_opens_at time;
  v_closes_at time;
  v_pause_starts_at time;
  v_pause_ends_at time;
begin
  if new.status not in ('Programmé', 'Réalisé', 'Absent') then return new; end if;
  select setting_value into v_schedule from public.system_settings where setting_key = 'appointment_schedule';
  if v_schedule is null then raise exception 'Les horaires de réception ne sont pas configurés dans Paramètres.' using errcode = '55000'; end if;
  v_opens_at := (v_schedule ->> 'opensAt')::time;
  v_closes_at := (v_schedule ->> 'closesAt')::time;
  v_pause_starts_at := (v_schedule ->> 'pauseStartsAt')::time;
  v_pause_ends_at := (v_schedule ->> 'pauseEndsAt')::time;
  v_local_start := new.appointment_at at time zone 'Africa/Tunis';
  v_slot_time := v_local_start::time;

  if extract(isodow from v_local_start)::integer not in (select jsonb_array_elements_text(v_schedule -> 'weekdays')::integer)
    or v_slot_time < v_opens_at
    or (v_slot_time + interval '30 minutes')::time > v_closes_at
    or extract(second from v_local_start) <> 0
    or mod(extract(epoch from (v_slot_time - v_opens_at))::integer, 1800) <> 0
    or (v_slot_time < v_pause_ends_at and (v_slot_time + interval '30 minutes')::time > v_pause_starts_at) then
    raise exception 'Ce créneau n’est pas dans les horaires de réception disponibles.' using errcode = '22023';
  end if;
  if new.appointment_at <= now() and not (tg_op = 'UPDATE' and new.appointment_at = old.appointment_at) then
    raise exception 'Un entretien ne peut pas être planifié dans le passé.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(((new.appointment_at at time zone 'Africa/Tunis')::date)::text, 0));
  if exists (
    select 1 from public.interviews occupied
    where occupied.status in ('Programmé', 'Réalisé', 'Absent')
      and occupied.id is distinct from new.id
      and occupied.appointment_at < new.appointment_at + interval '30 minutes'
      and occupied.appointment_at + interval '30 minutes' > new.appointment_at
  ) then
    raise exception 'Ce créneau vient d’être pris. Choisissez un autre horaire.' using errcode = '23505';
  end if;
  return new;
end;
$$;

drop trigger if exists interviews_enforce_slot on public.interviews;
create trigger interviews_enforce_slot before insert or update of appointment_at, status
on public.interviews for each row execute function public.enforce_interview_slot();

revoke all on function public.get_available_interview_slots(date, uuid, uuid) from public, anon, authenticated;
grant execute on function public.get_available_interview_slots(date, uuid, uuid) to authenticated;
revoke all on function public.enforce_interview_slot() from public, anon, authenticated;