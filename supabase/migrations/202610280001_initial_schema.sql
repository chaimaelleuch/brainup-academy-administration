create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role_name text not null default 'Assistant',
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_permissions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  module_key text not null,
  can_view boolean not null default false,
  can_create boolean not null default false,
  can_update boolean not null default false,
  can_delete boolean not null default false,
  can_export boolean not null default false,
  primary key(user_id, module_key)
);

create or replace function public.has_permission(p_module text, p_action text)
returns boolean language sql stable security definer set search_path = pg_catalog, public, pg_temp as $$
  select exists (
    select 1 from public.profiles p
    left join public.user_permissions up on up.user_id = p.id and up.module_key = p_module
    where p.id = auth.uid() and p.is_active and (
      p.role_name = 'Administrateur principal' or case p_action
        when 'view' then coalesce(up.can_view, false)
        when 'create' then coalesce(up.can_create, false)
        when 'update' then coalesce(up.can_update, false)
        when 'delete' then coalesce(up.can_delete, false)
        when 'export' then coalesce(up.can_export, false)
        else false end
    )
  );
$$;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
begin
  insert into public.profiles(id, full_name, role_name, is_active)
  values(new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'Assistant', false)
  on conflict(id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.protect_profile_privileges()
returns trigger language plpgsql set search_path=pg_catalog,public,pg_temp as $$
begin
  if new.id is distinct from old.id then
    raise exception 'L’identifiant utilisateur ne peut pas être modifié.' using errcode='42501';
  end if;
  if (new.role_name is distinct from old.role_name or new.is_active is distinct from old.is_active)
    and auth.uid() is not null
    and not exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active and p.role_name='Administrateur principal') then
    raise exception 'Seul l’administrateur principal peut modifier les rôles ou activer un compte.' using errcode='42501';
  end if;
  return new;
end;
$$;
create trigger profiles_protect_privileges before update on public.profiles
for each row execute function public.protect_profile_privileges();

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  weekday smallint not null check(weekday between 0 and 6),
  is_active boolean not null default true,
  sort_order smallint not null default 0
);
insert into public.modules(name, weekday, sort_order) values
  ('Intelligence artificielle',3,1),('Création film cartoon',3,2),
  ('Développement web et mobile',4,3),('Réalité virtuelle',4,4),
  ('Anglais',5,5),('Développement personnel',5,6),
  ('Design & création audiovisuelle',6,7),('Python',6,8),
  ('Robotique',0,9),('Création de jeux vidéo',0,10)
on conflict(name) do nothing;

create table public.schedule_slots (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check(weekday between 0 and 6),
  age_group text not null check(age_group in ('Enfant','Adolescent')),
  starts_at time not null,
  ends_at time not null check(ends_at > starts_at),
  capacity integer not null default 20 check(capacity > 0),
  capacity_scope text not null default 'per_module' check(capacity_scope='per_module'),
  is_active boolean not null default true,
  unique(weekday, age_group, starts_at, ends_at)
);
comment on column public.schedule_slots.capacity_scope is
  'Périmètre de la capacité; BrainUp utilise 20 places par module, date et créneau.';
insert into public.schedule_slots(weekday,age_group,starts_at,ends_at) values
  (3,'Enfant','17:00','18:30'),(3,'Adolescent','18:30','20:00'),
  (4,'Enfant','17:00','18:30'),(4,'Adolescent','18:30','20:00'),
  (5,'Enfant','17:00','18:30'),(5,'Adolescent','18:30','20:00'),
  (6,'Enfant','10:00','11:30'),(6,'Enfant','14:00','15:30'),
  (6,'Adolescent','11:30','13:00'),(6,'Adolescent','15:30','17:00'),
  (0,'Enfant','10:00','11:30'),(0,'Enfant','14:00','15:30'),
  (0,'Adolescent','11:30','13:00'),(0,'Adolescent','15:30','17:00')
on conflict(weekday,age_group,starts_at,ends_at) do nothing;

create table public.slot_modules (
  slot_id uuid not null references public.schedule_slots(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  primary key(slot_id,module_id)
);
insert into public.slot_modules(slot_id,module_id)
select s.id,m.id from public.schedule_slots s join public.modules m on m.weekday=s.weekday
on conflict do nothing;

create table public.blocked_dates (
  blocked_date date primary key,
  reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reservation_number text not null unique,
  slot_id uuid not null references public.schedule_slots(id) on delete restrict,
  module_id uuid not null references public.modules(id) on delete restrict,
  session_date date not null,
  child_name text not null,
  parent_name text not null,
  parent_phone text not null,
  remarks text,
  created_at timestamptz not null default now(),
  foreign key(slot_id,module_id) references public.slot_modules(slot_id,module_id) on delete restrict
);
create unique index bookings_prevent_duplicate_idx on public.bookings(
  slot_id,module_id,session_date,(lower(trim(child_name))),(regexp_replace(parent_phone,'\s+','','g'))
);
create index bookings_date_slot_idx on public.bookings(session_date,slot_id);

create or replace function public.enforce_booking_capacity()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare v_slot public.schedule_slots%rowtype;v_count integer;v_lock_key text;
begin
  select * into v_slot from public.schedule_slots where id=new.slot_id and is_active for share;
  if not found or not exists(
    select 1 from public.slot_modules sm join public.modules m on m.id=sm.module_id and m.is_active
    where sm.slot_id=new.slot_id and sm.module_id=new.module_id
  ) then raise exception 'Ce créneau ou ce module n’est pas disponible.' using errcode='22023'; end if;
  if extract(dow from new.session_date)::integer<>v_slot.weekday
    or new.session_date<(now() at time zone 'Africa/Tunis')::date
    or exists(select 1 from public.blocked_dates where blocked_date=new.session_date) then
    raise exception 'Cette date n’est pas disponible.' using errcode='22023';
  end if;
  v_lock_key:=new.slot_id::text||':'||new.module_id::text||':'||new.session_date::text;
  perform pg_advisory_xact_lock(hashtextextended(v_lock_key,0));
  select count(*) into v_count from public.bookings b
    where b.slot_id=new.slot_id and b.module_id=new.module_id and b.session_date=new.session_date
      and b.id is distinct from new.id;
  if v_count>=v_slot.capacity then
    raise exception 'Complet — aucune place disponible pour ce créneau.' using errcode='P0001';
  end if;
  return new;
end;
$$;
create trigger bookings_capacity_guard before insert or update of slot_id,module_id,session_date
on public.bookings for each row execute function public.enforce_booking_capacity();

create or replace function public.prevent_capacity_below_occupancy()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if new.capacity<old.capacity and exists(
    select 1 from public.bookings b where b.slot_id=old.id
      group by b.module_id,b.session_date having count(*)>new.capacity
  ) then
    raise exception 'La capacité ne peut pas être inférieure à l’occupation déjà réservée.' using errcode='23514';
  end if;
  return new;
end;
$$;
create trigger schedule_capacity_guard before update of capacity on public.schedule_slots
for each row execute function public.prevent_capacity_below_occupancy();

create or replace function public.reserve_session(
  p_slot_id uuid,p_module_id uuid,p_session_date date,p_child_name text,
  p_parent_name text,p_parent_phone text,p_remarks text default null
)
returns table(booking_id uuid,reservation_number text)
language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  v_slot public.schedule_slots%rowtype;
  v_count integer;
  v_number text;
  v_lock_key text;
begin
  if nullif(trim(p_child_name),'') is null or nullif(trim(p_parent_name),'') is null
     or nullif(trim(p_parent_phone),'') is null then
    raise exception 'Les informations obligatoires sont manquantes.' using errcode='22023';
  end if;
  select * into v_slot from public.schedule_slots where id=p_slot_id and is_active for share;
  if not found or not exists(
    select 1 from public.slot_modules sm join public.modules m on m.id=sm.module_id and m.is_active
    where sm.slot_id=p_slot_id and sm.module_id=p_module_id
  ) then raise exception 'Ce créneau ou ce module n’est pas disponible.' using errcode='22023'; end if;
  if v_slot.capacity_scope<>'per_module' then
    raise exception 'Ce créneau doit compter les places par module.' using errcode='55000';
  end if;
  if extract(dow from p_session_date)::integer<>v_slot.weekday
     or p_session_date<(now() at time zone 'Africa/Tunis')::date
     or exists(select 1 from public.blocked_dates where blocked_date=p_session_date) then
    raise exception 'Cette date n’est pas disponible.' using errcode='22023';
  end if;
  v_lock_key:=p_slot_id::text||':'||p_module_id::text||':'||p_session_date::text;
  perform pg_advisory_xact_lock(hashtextextended(v_lock_key,0));
  select count(*) into v_count from public.bookings b
    where b.slot_id=p_slot_id and b.module_id=p_module_id and b.session_date=p_session_date;
  if v_count>=v_slot.capacity then
    raise exception 'Complet — aucune place disponible pour ce créneau.' using errcode='P0001';
  end if;
  v_number:='BU-'||to_char(p_session_date,'YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  insert into public.bookings(reservation_number,slot_id,module_id,session_date,child_name,parent_name,parent_phone,remarks)
    values(v_number,p_slot_id,p_module_id,p_session_date,trim(p_child_name),trim(p_parent_name),trim(p_parent_phone),nullif(trim(p_remarks),''))
    returning id into booking_id;
  reservation_number:=v_number;
  return next;
end;
$$;

create table public.call_statuses (
  key text primary key,label text not null unique,sort_order smallint not null default 0,is_active boolean not null default true
);
insert into public.call_statuses(key,label,sort_order) values
  ('not_called','Pas encore appelé',1),('no_answer','Ne répond pas',2),('to_call_back','À rappeler',3),
  ('interested','Intéressé',4),('not_interested','Non intéressé',5),('appointment_set','Rendez-vous fixé',6)
on conflict(key) do nothing;

create table public.crm_calls (
  id uuid primary key default gen_random_uuid(),parent_name text not null,phone text not null,
  child_name text not null,child_age smallint check(child_age between 0 and 25),interest text,
  source text not null check(source in ('Facebook','Instagram','Téléphone','Recommandation','Autre')),
  status_key text not null default 'not_called' references public.call_statuses(key),
  remarks text,appointment_at timestamptz,created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
  check(status_key<>'appointment_set' or appointment_at is not null)
);
create table public.interviews (
  id uuid primary key default gen_random_uuid(),call_id uuid unique references public.crm_calls(id) on delete set null,
  parent_name text not null,phone text not null,child_name text not null,child_age smallint check(child_age between 0 and 25),
  interest text,appointment_at timestamptz not null,
  status text not null default 'Programmé' check(status in ('Programmé','Réalisé','Reporté','Annulé','Absent')),
  remarks text,created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create or replace function public.sync_call_interview()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if new.status_key='appointment_set' and new.appointment_at is not null then
    insert into public.interviews(call_id,parent_name,phone,child_name,child_age,interest,appointment_at,remarks,created_by)
    values(new.id,new.parent_name,new.phone,new.child_name,new.child_age,new.interest,new.appointment_at,new.remarks,new.created_by)
    on conflict(call_id) do update set parent_name=excluded.parent_name,phone=excluded.phone,
      child_name=excluded.child_name,child_age=excluded.child_age,interest=excluded.interest,
      appointment_at=excluded.appointment_at,remarks=excluded.remarks,updated_at=now();
  end if;
  return new;
end;
$$;
create trigger crm_calls_sync_interview after insert or update of status_key,appointment_at,parent_name,phone,child_name,child_age,interest,remarks
on public.crm_calls for each row execute function public.sync_call_interview();

create table public.plan_templates (
  id uuid primary key default gen_random_uuid(),name text not null unique,
  duration_months smallint not null check(duration_months>0),price numeric(12,3) not null default 0 check(price>=0),
  is_active boolean not null default true
);
insert into public.plan_templates(name,duration_months,price) values('3 mois',3,0),('6 mois',6,0),('12 mois',12,0)
on conflict(name) do nothing;
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  enrollment_number text not null unique default('INS-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  parent_name text not null,child_name text not null,phone text not null,address text,
  child_age smallint check(child_age between 0 and 25),plan_id uuid not null references public.plan_templates(id) on delete restrict,
  enrollment_date date not null default(now() at time zone 'Africa/Tunis')::date,
  start_date date not null,end_date date not null,total_amount numeric(12,3) not null check(total_amount>=0),
  payment_method text,next_due_date date not null,last_contact_date date,next_promise_date date,internal_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(end_date>=start_date)
);
create or replace function public.initialize_enrollment_due_date()
returns trigger language plpgsql set search_path=pg_catalog,public,pg_temp as $$
begin
  if new.next_due_date is null then
    new.next_due_date:=new.start_date;
  elsif tg_op='UPDATE' and new.start_date is distinct from old.start_date
    and old.next_due_date is not distinct from old.start_date then
    new.next_due_date:=new.start_date;
  end if;
  return new;
end;
$$;
create trigger enrollments_initialize_due_date before insert or update of start_date,next_due_date
on public.enrollments for each row execute function public.initialize_enrollment_due_date();

create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),name text not null unique,
  account_type text not null check(account_type in ('Espèces','Banque','TPE')),
  opening_balance numeric(12,3) not null default 0,is_active boolean not null default true
);
insert into public.financial_accounts(name,account_type) values('Caisse espèces','Espèces'),('Compte bancaire','Banque')
on conflict(name) do nothing;
create table public.cash_movements (
  id uuid primary key default gen_random_uuid(),account_id uuid not null references public.financial_accounts(id) on delete restrict,
  direction text not null check(direction in ('in','out')),
  movement_kind text not null check(movement_kind in ('revenue','expense','contribution','loan','transfer','reversal','adjustment')),
  amount numeric(12,3) not null check(amount>0),movement_date date not null default(now() at time zone 'Africa/Tunis')::date,
  description text not null,reference text,source_type text,source_id uuid,
  recorded_by uuid references public.profiles(id) on delete set null,created_at timestamptz not null default now(),
  unique(source_type,source_id,movement_kind)
);
create index cash_movements_date_idx on public.cash_movements(movement_date);
create table public.payments (
  id uuid primary key default gen_random_uuid(),payment_number text not null unique default('PAY-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  request_id uuid not null unique default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete restrict,amount numeric(12,3) not null check(amount>0),
  payment_method text not null,account_id uuid not null references public.financial_accounts(id) on delete restrict,
  paid_at timestamptz not null default now(),entry_kind text not null default 'payment' check(entry_kind in ('payment','reversal')),
  reversed_payment_id uuid unique references public.payments(id) on delete restrict,notes text,
  recorded_by uuid references public.profiles(id) on delete set null,created_at timestamptz not null default now(),
  check((entry_kind='payment' and reversed_payment_id is null) or (entry_kind='reversal' and reversed_payment_id is not null))
);
create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique default('REC-'||to_char(now() at time zone 'Africa/Tunis','YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  enrollment_id uuid not null references public.enrollments(id) on delete restrict,payment_id uuid not null unique references public.payments(id) on delete restrict,
  issued_at timestamptz not null default now(),parent_name text not null,child_name text not null,plan_name text not null,
  enrollment_date date not null,start_date date not null,end_date date not null,payment_amount numeric(12,3) not null check(payment_amount>0),
  cumulative_paid numeric(12,3) not null check(cumulative_paid>0),remaining_balance numeric(12,3) not null check(remaining_balance>=0),
  payment_method text not null,description text not null default 'Programme éducatif BrainUp',
  issued_by uuid references public.profiles(id) on delete set null,correction_of uuid references public.receipts(id) on delete restrict
);
create or replace view public.enrollment_balances with(security_invoker=true) as
select e.id,e.enrollment_number,e.parent_name,e.child_name,e.phone,e.enrollment_date,e.next_due_date,e.total_amount,
  coalesce(sum(case when p.entry_kind='payment' then p.amount else -p.amount end),0)::numeric(12,3) as total_paid,
  greatest(e.total_amount-coalesce(sum(case when p.entry_kind='payment' then p.amount else -p.amount end),0),0)::numeric(12,3) as remaining_amount,
  max(p.paid_at) filter(where p.entry_kind='payment') as last_payment_at,
  case when e.total_amount-coalesce(sum(case when p.entry_kind='payment' then p.amount else -p.amount end),0)<=0 then 'Soldé'
    when e.next_due_date is not null and e.next_due_date<(now() at time zone 'Africa/Tunis')::date then 'En retard'
    when coalesce(sum(case when p.entry_kind='payment' then p.amount else -p.amount end),0)>0 then 'Partiellement payé' else 'À venir' end as financial_status
from public.enrollments e left join public.payments p on p.enrollment_id=e.id group by e.id;

create or replace function public.record_enrollment_payment(p_enrollment_id uuid,p_amount numeric,p_payment_method text,p_account_id uuid,p_request_id uuid)
returns table(payment_id uuid,receipt_id uuid,receipt_number text,remaining_balance numeric)
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  v_enrollment public.enrollments%rowtype;v_plan_name text;v_paid numeric(12,3);v_balance numeric(12,3);
  v_payment_id uuid;v_receipt_id uuid;v_existing public.payments%rowtype;
begin
  if not public.has_permission('payments','create') or not public.has_permission('enrollments','view') then
    raise exception 'Permission refusée.' using errcode='42501';
  end if;
  if p_request_id is null then raise exception 'La clé de requête est obligatoire.' using errcode='22023'; end if;
  if p_amount<=0 then raise exception 'Le montant doit être positif.' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select * into v_enrollment from public.enrollments where id=p_enrollment_id for update;
  if not found then raise exception 'Inscription introuvable.' using errcode='P0002'; end if;
  select * into v_existing from public.payments where request_id=p_request_id;
  if found then
    if v_existing.enrollment_id<>p_enrollment_id or v_existing.amount<>p_amount
      or v_existing.payment_method<>p_payment_method or v_existing.account_id<>p_account_id
      or v_existing.entry_kind<>'payment' then
      raise exception 'Cette clé de requête a déjà été utilisée pour une autre opération.' using errcode='22023';
    end if;
    select r.id,r.receipt_number into v_receipt_id,receipt_number
      from public.receipts r where r.payment_id=v_existing.id;
    select coalesce(sum(case when p.entry_kind='payment' then p.amount else -p.amount end),0)
      into v_paid from public.payments p where p.enrollment_id=p_enrollment_id;
    payment_id:=v_existing.id;receipt_id:=v_receipt_id;
    remaining_balance:=greatest(v_enrollment.total_amount-v_paid,0);
    return next;
    return;
  end if;
  select name into v_plan_name from public.plan_templates where id=v_enrollment.plan_id;
  select coalesce(sum(case when entry_kind='payment' then amount else -amount end),0) into v_paid from public.payments where enrollment_id=p_enrollment_id;
  v_balance:=v_enrollment.total_amount-v_paid;
  if p_amount>v_balance then raise exception 'Le versement dépasse le montant restant.' using errcode='22023'; end if;
  if not exists(select 1 from public.financial_accounts where id=p_account_id and is_active) then raise exception 'Compte financier invalide.' using errcode='22023'; end if;
  insert into public.payments(request_id,enrollment_id,amount,payment_method,account_id,recorded_by)
    values(p_request_id,p_enrollment_id,p_amount,p_payment_method,p_account_id,auth.uid()) returning id into v_payment_id;
  v_balance:=v_balance-p_amount;
  insert into public.receipts as created_receipt(enrollment_id,payment_id,parent_name,child_name,plan_name,enrollment_date,start_date,end_date,
    payment_amount,cumulative_paid,remaining_balance,payment_method,issued_by)
  values(v_enrollment.id,v_payment_id,v_enrollment.parent_name,v_enrollment.child_name,v_plan_name,
    v_enrollment.enrollment_date,v_enrollment.start_date,v_enrollment.end_date,p_amount,v_paid+p_amount,
    greatest(v_balance,0),p_payment_method,auth.uid()) returning created_receipt.id,created_receipt.receipt_number into v_receipt_id,receipt_number;
  insert into public.cash_movements(account_id,direction,movement_kind,amount,description,reference,source_type,source_id,recorded_by)
  values(p_account_id,'in','revenue',p_amount,'Versement '||v_enrollment.enrollment_number,receipt_number,'payment',v_payment_id,auth.uid());
  payment_id:=v_payment_id;receipt_id:=v_receipt_id;remaining_balance:=greatest(v_balance,0);return next;
end;
$$;
create or replace function public.reverse_enrollment_payment(p_payment_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare v_payment public.payments%rowtype;v_reversal_id uuid;
begin
  if not public.has_permission('payments','delete') then raise exception 'Permission refusée.' using errcode='42501'; end if;
  select * into v_payment from public.payments where id=p_payment_id and entry_kind='payment' for update;
  if not found then raise exception 'Versement introuvable.' using errcode='P0002'; end if;
  select id into v_reversal_id from public.payments where reversed_payment_id=p_payment_id;
  if found then return v_reversal_id; end if;
  insert into public.payments(enrollment_id,amount,payment_method,account_id,entry_kind,reversed_payment_id,notes,recorded_by)
  values(v_payment.enrollment_id,v_payment.amount,v_payment.payment_method,v_payment.account_id,'reversal',p_payment_id,p_reason,auth.uid()) returning id into v_reversal_id;
  insert into public.cash_movements(account_id,direction,movement_kind,amount,description,reference,source_type,source_id,recorded_by)
  values(v_payment.account_id,'out','reversal',v_payment.amount,'Correction du versement '||v_payment.payment_number,p_reason,'payment_reversal',v_reversal_id,auth.uid());
  return v_reversal_id;
end;
$$;

create table public.expense_categories(id uuid primary key default gen_random_uuid(),name text not null unique,is_active boolean not null default true);
insert into public.expense_categories(name) values('Loyer'),('Internet'),('Électricité'),('Eau'),('Salaires'),('Freelances'),('Matériel informatique'),('Robotique et équipements'),('Marketing et publicité'),('Logiciels'),('Maintenance'),('Administration'),('Autres') on conflict(name) do nothing;
create table public.expenses (
  id uuid primary key default gen_random_uuid(),expense_date date not null default(now() at time zone 'Africa/Tunis')::date,
  category_id uuid not null references public.expense_categories(id) on delete restrict,description text not null,
  amount numeric(12,3) not null check(amount>0),payment_method text not null,supplier text,attachment_path text,
  account_id uuid not null references public.financial_accounts(id) on delete restrict,is_paid boolean not null default true,
  cash_movement_id uuid unique references public.cash_movements(id) on delete restrict,
  created_by uuid references public.profiles(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create or replace function public.post_paid_expense()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if tg_op='INSERT' then
    new.created_by:=auth.uid();
    new.cash_movement_id:=null;
  else
    new.created_by:=old.created_by;
    new.cash_movement_id:=old.cash_movement_id;
  end if;
  if tg_op='UPDATE' and old.is_paid and (
    not new.is_paid or new.amount is distinct from old.amount
    or new.account_id is distinct from old.account_id
    or new.expense_date is distinct from old.expense_date
    or new.description is distinct from old.description
    or new.payment_method is distinct from old.payment_method
  ) then
    insert into public.cash_movements(account_id,direction,movement_kind,amount,movement_date,description,reference,source_type,source_id,recorded_by)
    values(old.account_id,'in','reversal',old.amount,(now() at time zone 'Africa/Tunis')::date,
      'Annulation dépense '||old.id,'Dépense '||old.id,'expense_reversal',old.cash_movement_id,auth.uid());
    new.cash_movement_id:=null;
  end if;
  if new.is_paid and new.cash_movement_id is null then
    insert into public.cash_movements(account_id,direction,movement_kind,amount,movement_date,description,reference,source_type,source_id,recorded_by)
    values(new.account_id,'out','expense',new.amount,new.expense_date,new.description,'Dépense '||new.id,'expense',gen_random_uuid(),new.created_by)
    returning id into new.cash_movement_id;
  end if;
  return new;
end;
$$;
create trigger expenses_post_paid before insert or update of is_paid,amount,account_id,expense_date,description,payment_method
  ,cash_movement_id,created_by
on public.expenses for each row execute function public.post_paid_expense();

create table public.custom_fields (
  id uuid primary key default gen_random_uuid(),module_key text not null,field_key text not null,label text not null,
  field_type text not null check(field_type in ('text','number','date','boolean','select')),
  options jsonb not null default '[]'::jsonb,is_required boolean not null default false,sort_order smallint not null default 0,
  is_active boolean not null default true,unique(module_key,field_key)
);
create table public.system_settings(setting_key text primary key,setting_value jsonb not null,updated_by uuid references public.profiles(id) on delete set null,updated_at timestamptz not null default now());
insert into public.system_settings(setting_key,setting_value) values
  ('academy','{"name":"BrainUp Innovation Academy","currency":"TND","timezone":"Africa/Tunis","dateFormat":"DD/MM/YYYY","address":"Nasria, avenue de Carthage — Iheb Center, 4e étage, Sfax","phones":["22 648 855","22 627 555"]}'::jsonb),
  ('booking_capacity_confirmation','{"confirmed":false}'::jsonb),('receipt_tax_settings','{"configured":false}'::jsonb)
on conflict(setting_key) do nothing;
create table public.audit_logs(
  id bigint generated always as identity primary key,actor_id uuid references public.profiles(id) on delete set null,
  action text not null,entity_table text not null,entity_id text,before_data jsonb,after_data jsonb,created_at timestamptz not null default now()
);
create index audit_logs_created_at_idx on public.audit_logs(created_at desc);
create or replace function public.write_audit_log()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare v_old jsonb;v_new jsonb;v_id text;
begin
  if tg_op<>'INSERT' then v_old:=to_jsonb(old); end if;
  if tg_op<>'DELETE' then v_new:=to_jsonb(new); end if;
  v_id:=coalesce(v_new->>'id',v_old->>'id');
  insert into public.audit_logs(actor_id,action,entity_table,entity_id,before_data,after_data)
  values(auth.uid(),tg_op,tg_table_name,v_id,v_old,v_new);
  if tg_op='DELETE' then return old; else return new; end if;
end;
$$;
create trigger bookings_audit after insert or update or delete on public.bookings for each row execute function public.write_audit_log();
create trigger calls_audit after insert or update or delete on public.crm_calls for each row execute function public.write_audit_log();
create trigger interviews_audit after insert or update or delete on public.interviews for each row execute function public.write_audit_log();
create trigger enrollments_audit after insert or update or delete on public.enrollments for each row execute function public.write_audit_log();
create trigger expenses_audit after insert or update or delete on public.expenses for each row execute function public.write_audit_log();
create or replace function public.reject_immutable_financial_change()
returns trigger language plpgsql set search_path=pg_catalog,public,pg_temp as $$
begin
  raise exception 'Écriture financière ou reçu immuable; utiliser une écriture inverse traçable.' using errcode='55000';
end;
$$;
create trigger payments_immutable before update or delete on public.payments for each row execute function public.reject_immutable_financial_change();
create trigger receipts_immutable before update or delete on public.receipts for each row execute function public.reject_immutable_financial_change();
create trigger movements_immutable before update or delete on public.cash_movements for each row execute function public.reject_immutable_financial_change();

alter table public.profiles enable row level security;
alter table public.user_permissions enable row level security;
alter table public.modules enable row level security;
alter table public.schedule_slots enable row level security;
alter table public.slot_modules enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.bookings enable row level security;
alter table public.call_statuses enable row level security;
alter table public.crm_calls enable row level security;
alter table public.interviews enable row level security;
alter table public.plan_templates enable row level security;
alter table public.enrollments enable row level security;
alter table public.financial_accounts enable row level security;
alter table public.cash_movements enable row level security;
alter table public.payments enable row level security;
alter table public.receipts enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.custom_fields enable row level security;
alter table public.system_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select on public.profiles for select to authenticated using(id=auth.uid() or public.has_permission('users','view'));
create policy profiles_update on public.profiles for update to authenticated using(public.has_permission('users','update')) with check(public.has_permission('users','update'));
create policy permissions_select on public.user_permissions for select to authenticated using(user_id=auth.uid() or public.has_permission('users','view'));
create policy permissions_manage on public.user_permissions for all to authenticated
  using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active and p.role_name='Administrateur principal'))
  with check(exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_active and p.role_name='Administrateur principal'));
create policy modules_public_read on public.modules for select to anon,authenticated using(is_active or public.has_permission('schedule','view'));
create policy modules_admin_manage on public.modules for all to authenticated using(public.has_permission('schedule','update')) with check(public.has_permission('schedule','update'));
create policy slots_public_read on public.schedule_slots for select to anon,authenticated using(is_active or public.has_permission('schedule','view'));
create policy slots_admin_manage on public.schedule_slots for all to authenticated using(public.has_permission('schedule','update')) with check(public.has_permission('schedule','update'));
create policy slot_modules_public_read on public.slot_modules for select to anon,authenticated using(true);
create policy slot_modules_admin_manage on public.slot_modules for all to authenticated using(public.has_permission('schedule','update')) with check(public.has_permission('schedule','update'));
create policy dates_admin_read on public.blocked_dates for select to authenticated using(public.has_permission('schedule','view'));
create policy dates_admin_manage on public.blocked_dates for all to authenticated using(public.has_permission('schedule','update')) with check(public.has_permission('schedule','update'));
create policy bookings_select on public.bookings for select to authenticated using(public.has_permission('bookings','view'));
create policy bookings_update on public.bookings for update to authenticated using(public.has_permission('bookings','update')) with check(public.has_permission('bookings','update'));
create policy bookings_delete on public.bookings for delete to authenticated using(public.has_permission('bookings','delete'));
create policy call_statuses_read on public.call_statuses for select to authenticated using(public.has_permission('calls','view'));
create policy call_statuses_manage on public.call_statuses for all to authenticated using(public.has_permission('settings','update')) with check(public.has_permission('settings','update'));
create policy calls_select on public.crm_calls for select to authenticated using(public.has_permission('calls','view'));
create policy calls_insert on public.crm_calls for insert to authenticated with check(public.has_permission('calls','create'));
create policy calls_update on public.crm_calls for update to authenticated using(public.has_permission('calls','update')) with check(public.has_permission('calls','update'));
create policy calls_delete on public.crm_calls for delete to authenticated using(public.has_permission('calls','delete'));
create policy interviews_select on public.interviews for select to authenticated using(public.has_permission('interviews','view'));
create policy interviews_insert on public.interviews for insert to authenticated with check(public.has_permission('interviews','create'));
create policy interviews_update on public.interviews for update to authenticated using(public.has_permission('interviews','update')) with check(public.has_permission('interviews','update'));
create policy interviews_delete on public.interviews for delete to authenticated using(public.has_permission('interviews','delete'));
create policy plans_read on public.plan_templates for select to authenticated using(public.has_permission('enrollments','view'));
create policy plans_manage on public.plan_templates for all to authenticated using(public.has_permission('settings','update')) with check(public.has_permission('settings','update'));
create policy enrollments_select on public.enrollments for select to authenticated using(public.has_permission('enrollments','view'));
create policy enrollments_insert on public.enrollments for insert to authenticated with check(public.has_permission('enrollments','create'));
create policy enrollments_update on public.enrollments for update to authenticated using(public.has_permission('enrollments','update')) with check(public.has_permission('enrollments','update'));
create policy enrollments_delete on public.enrollments for delete to authenticated using(public.has_permission('enrollments','delete'));
create policy accounts_read on public.financial_accounts for select to authenticated using(public.has_permission('accounting','view') or public.has_permission('payments','create'));
create policy accounts_manage on public.financial_accounts for all to authenticated using(public.has_permission('settings','update')) with check(public.has_permission('settings','update'));
create policy payments_read on public.payments for select to authenticated using(public.has_permission('payments','view'));
create policy receipts_read on public.receipts for select to authenticated using(public.has_permission('receipts','view') or public.has_permission('payments','view'));
create policy movements_read on public.cash_movements for select to authenticated using(public.has_permission('accounting','view'));
create policy categories_read on public.expense_categories for select to authenticated using(public.has_permission('accounting','view'));
create policy categories_manage on public.expense_categories for all to authenticated using(public.has_permission('settings','update')) with check(public.has_permission('settings','update'));
create policy expenses_select on public.expenses for select to authenticated using(public.has_permission('accounting','view'));
create policy expenses_insert on public.expenses for insert to authenticated with check(public.has_permission('accounting','create'));
create policy expenses_update on public.expenses for update to authenticated using(public.has_permission('accounting','update')) with check(public.has_permission('accounting','update'));
create policy custom_fields_read on public.custom_fields for select to authenticated using(public.has_permission(module_key,'view') or public.has_permission('settings','view'));
create policy custom_fields_manage on public.custom_fields for all to authenticated using(public.has_permission('settings','update')) with check(public.has_permission('settings','update'));
create policy settings_read on public.system_settings for select to authenticated using(public.has_permission('settings','view'));
create policy settings_manage on public.system_settings for all to authenticated using(public.has_permission('settings','update')) with check(public.has_permission('settings','update'));
create policy audit_read on public.audit_logs for select to authenticated using(public.has_permission('audit','view') or public.has_permission('users','view'));

revoke create on schema public from public,anon,authenticated;
grant usage on schema public to anon,authenticated;
revoke all on all tables in schema public from anon;
grant select on public.modules,public.schedule_slots,public.slot_modules to anon;
grant select,insert,update,delete on all tables in schema public to authenticated;

revoke all on function public.reserve_session(uuid,uuid,date,text,text,text,text) from public,anon,authenticated;
grant execute on function public.reserve_session(uuid,uuid,date,text,text,text,text) to anon,authenticated;
revoke all on function public.handle_new_auth_user() from public,anon,authenticated;
revoke all on function public.protect_profile_privileges() from public,anon,authenticated;
revoke all on function public.enforce_booking_capacity() from public,anon,authenticated;
revoke all on function public.prevent_capacity_below_occupancy() from public,anon,authenticated;
revoke all on function public.sync_call_interview() from public,anon,authenticated;
revoke all on function public.initialize_enrollment_due_date() from public,anon,authenticated;
revoke all on function public.record_enrollment_payment(uuid,numeric,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.record_enrollment_payment(uuid,numeric,text,uuid,uuid) to authenticated;
revoke all on function public.reverse_enrollment_payment(uuid,text) from public,anon,authenticated;
grant execute on function public.reverse_enrollment_payment(uuid,text) to authenticated;
revoke all on function public.post_paid_expense() from public,anon,authenticated;
revoke all on function public.write_audit_log() from public,anon,authenticated;
revoke all on function public.reject_immutable_financial_change() from public,anon,authenticated;
revoke all on function public.has_permission(text,text) from public,anon,authenticated;
grant execute on function public.has_permission(text,text) to anon,authenticated;