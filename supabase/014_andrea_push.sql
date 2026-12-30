begin;
create table public.andrea_push_subscriptions (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid(), store_id uuid not null references public.stores(id), endpoint text not null, subscription jsonb not null, unique(user_id,endpoint));
alter table public.andrea_push_subscriptions enable row level security;
revoke all on public.andrea_push_subscriptions from anon,authenticated;
grant select,insert,update,delete on public.andrea_push_subscriptions to authenticated;
create policy andrea_push_own on public.andrea_push_subscriptions for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and store_id='80d56c3a-7e08-4fbf-8df6-69150a3b1c05' and (exists(select 1 from public.stores s where s.id=andrea_push_subscriptions.store_id and s.owner_id=auth.uid()) or exists(select 1 from public.platform_admins p where p.user_id=auth.uid())));
commit;