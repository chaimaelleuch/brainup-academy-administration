alter table public.enrollments
  add column if not exists creation_request_id uuid,
  add column if not exists initial_payment_amount numeric(12,3) not null default 0;

create unique index if not exists enrollments_creation_request_unique_idx
  on public.enrollments(creation_request_id)
  where creation_request_id is not null;

create or replace function public.create_enrollment_with_payment(
  p_creation_request_id uuid,
  p_parent_name text,
  p_child_name text,
  p_phone text,
  p_address text,
  p_child_age smallint,
  p_plan_id uuid,
  p_enrollment_date date,
  p_start_date date,
  p_end_date date,
  p_total_amount numeric,
  p_first_payment numeric,
  p_payment_method text,
  p_account_id uuid,
  p_renewed_from_id uuid default null
)
returns table (
  enrollment_id uuid,
  enrollment_number text,
  remaining_balance numeric,
  payment_id uuid,
  receipt_id uuid,
  receipt_number text
)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_enrollment public.enrollments%rowtype;
  v_payment record;
begin
  if not public.has_permission('enrollments','create') then
    raise exception 'Permission refusée pour créer une inscription.' using errcode='42501';
  end if;
  if p_first_payment > 0 and not public.has_permission('payments','create') then
    raise exception 'Permission refusée pour enregistrer le premier versement.' using errcode='42501';
  end if;
  if p_creation_request_id is null or p_total_amount < 0 or p_first_payment < 0
    or p_first_payment > p_total_amount or p_end_date < p_start_date then
    raise exception 'Les montants, dates ou clé de requête sont invalides.' using errcode='22023';
  end if;
  if p_first_payment > 0 and (p_account_id is null or nullif(btrim(p_payment_method),'') is null) then
    raise exception 'Le mode et le compte de paiement sont obligatoires pour un premier versement.' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_creation_request_id::text,0));
  select * into v_enrollment from public.enrollments
    where creation_request_id=p_creation_request_id for update;

  if found then
    if v_enrollment.parent_name<>p_parent_name or v_enrollment.child_name<>p_child_name
      or v_enrollment.phone<>p_phone or v_enrollment.address is distinct from p_address
      or v_enrollment.child_age is distinct from p_child_age or v_enrollment.plan_id<>p_plan_id
      or v_enrollment.enrollment_date<>coalesce(p_enrollment_date,(now() at time zone 'Africa/Tunis')::date)
      or v_enrollment.start_date<>p_start_date or v_enrollment.end_date<>p_end_date
      or v_enrollment.total_amount<>p_total_amount
      or v_enrollment.payment_method is distinct from p_payment_method
      or v_enrollment.initial_payment_amount<>p_first_payment
      or v_enrollment.renewed_from_id is distinct from p_renewed_from_id then
      raise exception 'Cette clé de création est déjà associée à une autre inscription.' using errcode='22023';
    end if;
    enrollment_id:=v_enrollment.id;
    enrollment_number:=v_enrollment.enrollment_number;
  else
    if not exists(select 1 from public.plan_templates where id=p_plan_id and is_active) then
      raise exception 'Formule introuvable ou inactive.' using errcode='P0002';
    end if;
    insert into public.enrollments(
      creation_request_id,initial_payment_amount,renewed_from_id,parent_name,child_name,phone,address,child_age,
      plan_id,enrollment_date,start_date,end_date,total_amount,payment_method,next_due_date,created_by
    ) values(
      p_creation_request_id,p_first_payment,p_renewed_from_id,p_parent_name,p_child_name,p_phone,p_address,p_child_age,
      p_plan_id,coalesce(p_enrollment_date,(now() at time zone 'Africa/Tunis')::date),p_start_date,p_end_date,p_total_amount,
      p_payment_method,p_start_date,auth.uid()
    ) returning id,enrollments.enrollment_number into enrollment_id,enrollment_number;
  end if;

  if p_first_payment > 0 then
    select * into v_payment from public.record_enrollment_payment(
      enrollment_id,p_first_payment,p_payment_method,p_account_id,p_creation_request_id
    );
    payment_id:=v_payment.payment_id;
    receipt_id:=v_payment.receipt_id;
    receipt_number:=v_payment.receipt_number;
    remaining_balance:=v_payment.remaining_balance;
  else
    payment_id:=null;
    receipt_id:=null;
    receipt_number:=null;
    remaining_balance:=p_total_amount;
  end if;
  return next;
end;
$$;

revoke all on function public.create_enrollment_with_payment(uuid,text,text,text,text,smallint,uuid,date,date,date,numeric,numeric,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.create_enrollment_with_payment(uuid,text,text,text,text,smallint,uuid,date,date,date,numeric,numeric,text,uuid,uuid) to authenticated;