begin;
create table if not exists public.andrea_inquiries (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 name text not null check(char_length(name) between 1 and 160),
 phone text not null check(char_length(phone) between 1 and 80),
 email text not null check(char_length(email) between 3 and 254),
 preferences jsonb not null default '{}' check(jsonb_typeof(preferences)='object' and octet_length(preferences::text)<=12000),
 consent boolean not null check(consent),
 created_at timestamptz not null default now()
);
alter table public.andrea_inquiries enable row level security;
revoke all on public.andrea_inquiries from anon,authenticated;
grant insert(store_id,name,phone,email,preferences,consent) on public.andrea_inquiries to anon,authenticated;
grant select on public.andrea_inquiries to authenticated;
create policy andrea_inquiry_submit on public.andrea_inquiries for insert to anon,authenticated with check(store_id='80d56c3a-7e08-4fbf-8df6-69150a3b1c05'::uuid and consent);
create policy andrea_inquiry_private_read on public.andrea_inquiries for select to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()) or exists(select 1 from public.platform_admins p where p.user_id=auth.uid()));
create index if not exists andrea_inquiries_store_date on public.andrea_inquiries(store_id,created_at desc);
commit;