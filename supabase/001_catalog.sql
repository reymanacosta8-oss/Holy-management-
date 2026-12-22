-- Initial shared catalog foundation. Run once in a new Supabase project.
begin;
create table public.stores(id uuid primary key default gen_random_uuid(), name text not null, owner_id uuid not null references auth.users(id));
create table public.catalog_products(id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id), name text not null, price_cents bigint not null check(price_cents>=0), stock integer not null default 0 check(stock>=0), barcode text, image_url text, published boolean not null default false, unique(store_id,barcode));
create table public.product_costs(product_id uuid primary key references public.catalog_products(id) on delete cascade, cost_cents bigint not null check(cost_cents>=0));
alter table public.stores enable row level security;
alter table public.catalog_products enable row level security;
alter table public.product_costs enable row level security;
create policy store_owner on public.stores for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy catalog_public on public.catalog_products for select to anon,authenticated using(published);
create policy catalog_owner on public.catalog_products for all to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid())) with check(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()));
create policy costs_owner on public.product_costs for all to authenticated using(exists(select 1 from public.catalog_products p join public.stores s on s.id=p.store_id where p.id=product_id and s.owner_id=auth.uid())) with check(exists(select 1 from public.catalog_products p join public.stores s on s.id=p.store_id where p.id=product_id and s.owner_id=auth.uid()));
revoke all on public.stores,public.product_costs,public.catalog_products from anon,authenticated;
grant select on public.catalog_products to anon;
grant select,insert,update,delete on public.stores,public.catalog_products,public.product_costs to authenticated;
commit;
-- Orders, employee roles, atomic inventory transactions and app integration are separate migrations.
