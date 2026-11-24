create or replace function public.has_permission(p_module text, p_action text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active
      and (
        lower(btrim(coalesce(p.role_name, ''))) = 'administrateur principal'
        or exists (
          select 1
          from public.user_permissions up
          where up.user_id = p.id
            and up.module_key = p_module
            and case p_action
              when 'view' then up.can_view
              when 'create' then up.can_create
              when 'update' then up.can_update
              when 'delete' then up.can_delete
              when 'export' then up.can_export
              else false
            end
        )
      )
  );
$$;

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'L’identifiant utilisateur ne peut pas être modifié.' using errcode = '42501';
  end if;

  if (new.role_name is distinct from old.role_name or new.is_active is distinct from old.is_active)
    and auth.uid() is not null
    and not exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.is_active
        and lower(btrim(coalesce(p.role_name, ''))) = 'administrateur principal'
    ) then
    raise exception 'Seul l’administrateur principal peut modifier les rôles ou activer un compte.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop policy if exists permissions_manage on public.user_permissions;
create policy permissions_manage on public.user_permissions
  for all to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_active
        and lower(btrim(coalesce(p.role_name, ''))) = 'administrateur principal'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_active
        and lower(btrim(coalesce(p.role_name, ''))) = 'administrateur principal'
    )
  );

revoke all on function public.has_permission(text, text) from public, anon, authenticated;
grant execute on function public.has_permission(text, text) to anon, authenticated;
revoke all on function public.protect_profile_privileges() from public, anon, authenticated;