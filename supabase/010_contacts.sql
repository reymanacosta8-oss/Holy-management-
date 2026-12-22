begin;
create table public.store_contacts (
 store_id uuid primary key references public.stores(id) on delete cascade,
 phone text not null default '',
 whatsapp text not null default '',
 email text not null default '',
 address text not null default '',
 hours text not null default '',
 instagram text not null default ''
);
alter table public.store_contacts enable row level security;
grant select on public.store_contacts to anon,authenticated;
grant insert,update on public.store_contacts to authenticated;
create policy contacts_public_read on public.store_contacts for select to anon,authenticated using(true);
create policy contacts_owner_insert on public.store_contacts for insert to authenticated with check(exists(select 1 from public.stores s where s.id=store_contacts.store_id and s.owner_id=auth.uid()));
create policy contacts_owner_update on public.store_contacts for update to authenticated using(exists(select 1 from public.stores s where s.id=store_contacts.store_id and s.owner_id=auth.uid())) with check(exists(select 1 from public.stores s where s.id=store_contacts.store_id and s.owner_id=auth.uid()));
commit;