begin;
create table public.support_access (
 store_id uuid primary key references public.stores(id) on delete cascade,
 granted_by uuid not null references auth.users(id),
 expires_at timestamptz not null
);
alter table public.support_access enable row level security;
grant select on public.support_access to authenticated;
create policy support_read on public.support_access for select to authenticated using (
 exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid())
 or exists(select 1 from public.platform_admins a where a.user_id=auth.uid())
);
create function public.set_support_access(p_store uuid,p_allow boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.stores where id=p_store and owner_id=auth.uid()) then raise exception 'Acceso no autorizado'; end if;
 if p_allow then
 insert into public.support_access(store_id,granted_by,expires_at) values(p_store,auth.uid(),now()+interval '24 hours') on conflict(store_id) do update set granted_by=excluded.granted_by,expires_at=excluded.expires_at;
 else delete from public.support_access where store_id=p_store; end if;
end; $$;
revoke all on function public.set_support_access(uuid,boolean) from public,anon;
grant execute on function public.set_support_access(uuid,boolean) to authenticated;
create policy catalog_support_read on public.catalog_products for select to authenticated using (
 exists(select 1 from public.platform_admins a where a.user_id=auth.uid())
 and exists(select 1 from public.support_access x join public.stores s on s.id=x.store_id where x.store_id=catalog_products.store_id and x.granted_by=s.owner_id and x.expires_at>now())
);
commit;