begin;
create table public.customer_orders(id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),customer_name text not null,status text not null default 'pending' check(status in ('pending','accepted','completed','cancelled')),created_at timestamptz not null default now());
create table public.customer_order_items(order_id uuid not null references public.customer_orders(id),product_id uuid not null references public.catalog_products(id),quantity integer not null check(quantity>0),unit_price_cents bigint not null,primary key(order_id,product_id));
alter table public.customer_orders enable row level security;
alter table public.customer_order_items enable row level security;
grant select on public.customer_orders,public.customer_order_items to authenticated;
create policy orders_owner_read on public.customer_orders for select to authenticated using(exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()));
create policy order_items_owner_read on public.customer_order_items for select to authenticated using(exists(select 1 from public.customer_orders o where o.id=order_id));
create function public.place_order(p_store uuid,p_name text,p_items jsonb,p_request uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare x record; p public.catalog_products%rowtype; n integer;
begin
 if auth.uid() is null then raise exception 'Inicia sesión para pedir'; end if;
 if p_request is null or p_name is null or length(trim(p_name)) not between 1 and 100 or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then raise exception 'Pedido inválido'; end if;
 insert into public.customer_orders(id,store_id,customer_name) values(p_request,p_store,trim(p_name));
 for x in select (v->>'product_id')::uuid as pid,sum((v->>'quantity')::integer) as qty from jsonb_array_elements(p_items) v group by 1 order by 1 loop
 if x.qty is null or x.qty not between 1 and 100 then raise exception 'Cantidad inválida'; end if;
 n:=x.qty;
 select * into p from public.catalog_products where id=x.pid and store_id=p_store and published for update;
 if not found or p.stock<n then raise exception 'Producto agotado o no disponible'; end if;
 update public.catalog_products set stock=stock-n where id=p.id;
 insert into public.customer_order_items values(p_request,p.id,n,p.price_cents);
 end loop;
 return p_request;
end; $$;
create function public.set_order_status(p_order uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
declare o public.customer_orders%rowtype; x record;
begin
 select a.* into o from public.customer_orders a join public.stores s on s.id=a.store_id where a.id=p_order and s.owner_id=auth.uid() for update of a;
 if not found then raise exception 'Acceso no autorizado'; end if;
 if o.status=p_status then return; end if;
 if not ((o.status='pending' and p_status in ('accepted','cancelled')) or (o.status='accepted' and p_status in ('completed','cancelled'))) then raise exception 'Cambio de estado inválido'; end if;
 if p_status='cancelled' then
 for x in select * from public.customer_order_items where order_id=p_order order by product_id loop
 update public.catalog_products set stock=stock+x.quantity where id=x.product_id and store_id=o.store_id;
 end loop;
 end if;
 update public.customer_orders set status=p_status where id=p_order;
end; $$;
revoke all on function public.place_order(uuid,text,jsonb,uuid),public.set_order_status(uuid,text) from public,anon;
grant execute on function public.place_order(uuid,text,jsonb,uuid),public.set_order_status(uuid,text) to authenticated;
commit;