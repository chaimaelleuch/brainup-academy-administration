alter table public.receipts
  add column if not exists enrollment_total_amount numeric(12,3) not null default 0,
  add column if not exists tax_identifier text not null default '',
  add column if not exists fiscal_mention text not null default '';

create or replace function public.snapshot_receipt_tax_settings()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_settings jsonb;
  v_total_amount numeric(12,3);
begin
  select total_amount into v_total_amount
  from public.enrollments
  where id = new.enrollment_id;

  select setting_value into v_settings
  from public.system_settings
  where setting_key = 'receipt_tax_settings';

  new.enrollment_total_amount := coalesce(v_total_amount, 0);
  new.tax_identifier := coalesce(v_settings->>'tax_identifier', '');
  new.fiscal_mention := coalesce(v_settings->>'fiscal_mention', '');
  return new;
end;
$$;

create trigger receipts_snapshot_tax_settings
before insert on public.receipts
for each row execute function public.snapshot_receipt_tax_settings();

insert into public.system_settings(setting_key, setting_value)
values ('receipt_tax_settings', '{"tax_identifier":"","fiscal_mention":""}'::jsonb)
on conflict (setting_key) do nothing;
