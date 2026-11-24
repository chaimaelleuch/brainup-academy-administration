alter table public.cash_movements add column if not exists payment_method text;
update public.cash_movements m set payment_method=p.payment_method
from public.payments p where m.source_type='payment' and m.source_id=p.id and m.payment_method is null;
update public.cash_movements m set payment_method=e.payment_method
from public.expenses e where m.id=e.cash_movement_id and m.payment_method is null;

create table if not exists public.cash_transfers (
  id uuid primary key default gen_random_uuid(),
  transfer_number text not null unique default ('TRF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  request_id uuid not null unique,
  source_account_id uuid not null references public.financial_accounts(id) on delete restrict,
  destination_account_id uuid not null references public.financial_accounts(id) on delete restrict,
  amount numeric(12,3) not null check (amount > 0),
  transfer_date date not null default (now() at time zone 'Africa/Tunis')::date,
  description text not null,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (source_account_id <> destination_account_id)
);

alter table public.cash_transfers enable row level security;
drop policy if exists cash_transfers_read on public.cash_transfers;
create policy cash_transfers_read on public.cash_transfers
  for select to authenticated using (public.has_permission('accounting','view'));
grant select,insert,update,delete on public.cash_transfers to authenticated;

create or replace function public.record_manual_revenue(
  p_request_id uuid, p_amount numeric, p_description text, p_payment_method text,
  p_account_id uuid, p_reference text default null, p_movement_date date default null
)
returns uuid language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare v_existing public.cash_movements%rowtype;v_movement_id uuid;
begin
  if not public.has_permission('accounting','create') then raise exception 'Permission refusée pour ajouter une recette.' using errcode='42501'; end if;
  if p_request_id is null or p_amount<=0 or nullif(btrim(p_description),'') is null or nullif(btrim(p_payment_method),'') is null then
    raise exception 'Clé, montant, description et mode de paiement obligatoires.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select * into v_existing from public.cash_movements where source_type='manual_revenue' and source_id=p_request_id and movement_kind='revenue';
  if found then
    if v_existing.amount<>p_amount or v_existing.account_id<>p_account_id or v_existing.description<>p_description or v_existing.reference is distinct from p_reference then
      raise exception 'Cette clé de requête est déjà associée à une autre recette.' using errcode='22023';
    end if;
    return v_existing.id;
  end if;
  if not exists(select 1 from public.financial_accounts where id=p_account_id and is_active) then raise exception 'Compte financier invalide.' using errcode='22023'; end if;
  insert into public.cash_movements(account_id,direction,movement_kind,amount,movement_date,description,reference,source_type,source_id,recorded_by,payment_method)
  values(p_account_id,'in','revenue',p_amount,coalesce(p_movement_date,(now() at time zone 'Africa/Tunis')::date),btrim(p_description),p_reference,'manual_revenue',p_request_id,auth.uid(),btrim(p_payment_method))
  returning id into v_movement_id;
  return v_movement_id;
end;
$$;

create or replace function public.record_cash_transfer(
  p_request_id uuid, p_source_account_id uuid, p_destination_account_id uuid,
  p_amount numeric, p_description text, p_transfer_date date default null
)
returns table(transfer_id uuid,transfer_number text)
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare v_transfer public.cash_transfers%rowtype;v_transfer_id uuid;v_number text;v_date date;v_description text;
begin
  if not public.has_permission('accounting','create') then raise exception 'Permission refusée pour effectuer un transfert.' using errcode='42501'; end if;
  if p_request_id is null or p_amount<=0 or p_source_account_id=p_destination_account_id then raise exception 'Clé, montant ou comptes de transfert invalides.' using errcode='22023'; end if;
  v_date:=coalesce(p_transfer_date,(now() at time zone 'Africa/Tunis')::date);
  v_description:=coalesce(nullif(btrim(p_description),''),'Transfert interne');
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select * into v_transfer from public.cash_transfers where request_id=p_request_id;
  if found then
    if v_transfer.source_account_id<>p_source_account_id or v_transfer.destination_account_id<>p_destination_account_id or v_transfer.amount<>p_amount or v_transfer.transfer_date<>v_date or v_transfer.description<>v_description then
      raise exception 'Cette clé de requête est déjà associée à un autre transfert.' using errcode='22023';
    end if;
    transfer_id:=v_transfer.id;transfer_number:=v_transfer.transfer_number;return next;return;
  end if;
  if not exists(select 1 from public.financial_accounts where id=p_source_account_id and is_active) or not exists(select 1 from public.financial_accounts where id=p_destination_account_id and is_active) then
    raise exception 'Compte financier invalide.' using errcode='22023';
  end if;
  insert into public.cash_transfers as created_transfer(request_id,source_account_id,destination_account_id,amount,transfer_date,description,recorded_by)
  values(p_request_id,p_source_account_id,p_destination_account_id,p_amount,v_date,v_description,auth.uid())
  returning created_transfer.id,created_transfer.transfer_number into v_transfer_id,v_number;
  insert into public.cash_movements(account_id,direction,movement_kind,amount,movement_date,description,reference,source_type,source_id,recorded_by,payment_method)
  values
    (p_source_account_id,'out','transfer',p_amount,v_date,'Transfert vers '||(select name from public.financial_accounts where id=p_destination_account_id),v_number,'transfer_out',v_transfer_id,auth.uid(),'Transfert interne'),
    (p_destination_account_id,'in','transfer',p_amount,v_date,'Transfert depuis '||(select name from public.financial_accounts where id=p_source_account_id),v_number,'transfer_in',v_transfer_id,auth.uid(),'Transfert interne');
  transfer_id:=v_transfer_id;transfer_number:=v_number;return next;
end;
$$;

create or replace view public.cash_account_balances with (security_invoker=true) as
select a.id,a.name,a.account_type,a.opening_balance,
  coalesce(sum(case when m.direction='in' then m.amount else -m.amount end),0)::numeric(12,3) as movement_balance,
  (a.opening_balance+coalesce(sum(case when m.direction='in' then m.amount else -m.amount end),0))::numeric(12,3) as current_balance
from public.financial_accounts a left join public.cash_movements m on m.account_id=a.id
group by a.id;

create or replace view public.finance_monthly_summary with (security_invoker=true) as
select date_trunc('month',movement_date)::date as month,
  coalesce(sum(amount) filter(where direction='in' and movement_kind='revenue'),0)::numeric(12,3) as revenue,
  coalesce(sum(amount) filter(where direction='out' and movement_kind='expense'),0)::numeric(12,3) as paid_expenses,
  coalesce(sum(case when direction='in' then amount else -amount end),0)::numeric(12,3) as net_cash_movement
from public.cash_movements group by date_trunc('month',movement_date)::date;

create or replace view public.expenses_by_category with (security_invoker=true) as
select c.id as category_id,c.name as category,
  coalesce(sum(e.amount) filter(where e.is_paid),0)::numeric(12,3) as paid_amount,
  count(e.id) filter(where e.is_paid)::integer as paid_count
from public.expense_categories c left join public.expenses e on e.category_id=c.id
group by c.id,c.name;

grant select on public.cash_account_balances,public.finance_monthly_summary,public.expenses_by_category to authenticated;
revoke all on function public.record_manual_revenue(uuid,numeric,text,text,uuid,text,date) from public,anon,authenticated;
grant execute on function public.record_manual_revenue(uuid,numeric,text,text,uuid,text,date) to authenticated;
revoke all on function public.record_cash_transfer(uuid,uuid,uuid,numeric,text,date) from public,anon,authenticated;
grant execute on function public.record_cash_transfer(uuid,uuid,uuid,numeric,text,date) to authenticated;