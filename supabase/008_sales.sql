begin;
create table public.sales (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 product_id uuid not null references public.catalog_products(id),
 quantity integer not null check(quantity>0),
 unit_price_cents bigint not null check(unit_price_cents>=0),
 request_id uuid not null,
 created_at timestamptz not null default now(),
 unique(store_id,request_id)
);
alter table public.sales enable row level security;
grant select on public.sales to authenticated;
create policy sales_owner_read on public.sales for select to authenticated using (exists(select 1 from public.stores s where s.id=sales.store_id and s.owner_id=auth.uid()));
create function public.record_sale(p_store uuid,p_product uuid,p_quantity integer,p_request uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare p public.catalog_products%rowtype; result uuid; prior public.sales%rowtype;
begin
 if not exists(select 1 from public.stores where id=p_store and owner_id=auth.uid()) then raise exception 'Acceso no autorizado'; end if;
 if p_quantity is null or p_quantity<1 or p_request is null then raise exception 'Cantidad o identificador inválido'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_store::text||p_request::text,0));
 select * into prior from public.sales where store_id=p_store and request_id=p_request;
 if found then
 if prior.product_id<>p_product or prior.quantity<>p_quantity then raise exception 'Identificador de venta reutilizado'; end if;
 return prior.id;
 end if;
 select * into p from public.catalog_products where id=p_product and store_id=p_store for update;
 if not found then raise exception 'Producto no encontrado'; end if;
 if p.stock<p_quantity then raise exception 'Inventario insuficiente'; end if;
 update public.catalog_products set stock=stock-p_quantity where id=p.id;
 insert into public.sales(store_id,product_id,quantity,unit_price_cents,request_id) values(p_store,p.id,p_quantity,p.price_cents,p_request) returning id into result;
 return result;
end; $$;
revoke all on function public.record_sale(uuid,uuid,integer,uuid) from public,anon;
grant execute on function public.record_sale(uuid,uuid,integer,uuid) to authenticated;
commit;