begin;
grant select on public.store_settings to anon;
drop policy if exists settings_public_read on public.store_settings;
create policy settings_public_read on public.store_settings for select to anon,authenticated using (true);
commit;
