begin;
drop policy if exists platform_stores_insert on public.stores;
create policy platform_stores_insert on public.stores for insert to authenticated with check(exists(select 1 from public.platform_admins where user_id=auth.uid()));
update public.store_settings set primary_color='#00baff' where store_id='bc3a6182-a0de-48c9-a45e-563d1f5c7cd0';
commit;