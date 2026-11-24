create or replace function public.validate_active_payment_mode()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if new.entry_kind='reversal' then return new; end if;
  if not exists(select 1 from public.payment_modes where name=new.payment_method and is_active) then
    raise exception 'Le mode de paiement est désactivé ou invalide.' using errcode='22023';
  end if;
  return new;
end;
$$;
create trigger payments_validate_mode before insert on public.payments
for each row execute function public.validate_active_payment_mode();
revoke all on function public.validate_active_payment_mode() from public, anon, authenticated;

create or replace function public.validate_active_expense_mode()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if not exists(select 1 from public.payment_modes where name=new.payment_method and is_active) then
    raise exception 'Le mode de paiement est désactivé ou invalide.' using errcode='22023';
  end if;
  return new;
end;
$$;
create trigger expenses_validate_mode before insert or update of payment_method on public.expenses
for each row execute function public.validate_active_expense_mode();
revoke all on function public.validate_active_expense_mode() from public, anon, authenticated;

create or replace function public.validate_active_manual_revenue_mode()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if new.source_type='manual_revenue' and not exists(
    select 1 from public.payment_modes where name=new.payment_method and is_active
  ) then
    raise exception 'Le mode de paiement est désactivé ou invalide.' using errcode='22023';
  end if;
  return new;
end;
$$;
create trigger cash_movements_validate_revenue_mode before insert on public.cash_movements
for each row execute function public.validate_active_manual_revenue_mode();
revoke all on function public.validate_active_manual_revenue_mode() from public, anon, authenticated;
