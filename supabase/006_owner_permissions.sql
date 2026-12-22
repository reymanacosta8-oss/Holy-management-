begin;
-- Only platform administrators may create or reassign stores.
drop policy if exists store_owner on public.stores;
drop policy if exists platform_stores_insert on public.stores;
create policy store_owner_read on public.stores for select to authenticated using (owner_id = auth.uid());
create policy platform_stores_insert on public.stores for insert to authenticated with check (exists (select 1 from public.platform_admins where user_id=auth.uid()));
create policy platform_stores_update on public.stores for update to authenticated using (exists (select 1 from public.platform_admins where user_id=auth.uid())) with check (exists (select 1 from public.platform_admins where user_id=auth.uid()));
create or replace function public.assign_store_owner(p_store uuid,p_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
 if not exists(select 1 from public.platform_admins where user_id=auth.uid()) then raise exception 'Acceso no autorizado'; end if;
 select id into target from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null;
 if target is null then raise exception 'No existe una cuenta confirmada con ese correo'; end if;
 update public.stores set owner_id=target where id=p_store;
 if not found then raise exception 'Negocio no encontrado'; end if;
end; $$;
revoke all on function public.assign_store_owner(uuid,text) from public,anon;
grant execute on function public.assign_store_owner(uuid,text) to authenticated;
commit;