begin;
alter table public.catalog_products add column if not exists category text not null default '';
create or replace function public.save_catalog_product(p_store uuid,p_id uuid,p_name text,p_price bigint,p_stock integer,p_barcode text,p_published boolean,p_category text,p_image text,p_cost bigint) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if not exists(select 1 from public.stores where id=p_store and owner_id=auth.uid()) then raise exception 'Acceso no autorizado'; end if;
 if p_name is null or length(trim(p_name)) not between 1 and 100 or p_price is null or p_price<0 or p_stock is null or p_stock<0 or p_cost is null or p_cost<0 or length(coalesce(p_category,''))>80 or length(coalesce(p_image,''))>2000 or (coalesce(p_image,'')<>'' and p_image not like 'https://%') then raise exception 'Datos de producto inválidos'; end if;
 if p_id is null then
 insert into public.catalog_products(store_id,name,price_cents,stock,barcode,published,category,image_url) values(p_store,trim(p_name),p_price,p_stock,nullif(trim(p_barcode),''),p_published,trim(coalesce(p_category,'')),nullif(p_image,'')) returning id into v_id;
 else
 update public.catalog_products set name=trim(p_name),price_cents=p_price,stock=p_stock,barcode=nullif(trim(p_barcode),''),published=p_published,category=trim(coalesce(p_category,'')),image_url=nullif(p_image,'') where id=p_id and store_id=p_store returning id into v_id;
 if not found then raise exception 'Producto no encontrado'; end if;
 end if;
 insert into public.product_costs(product_id,cost_cents) values(v_id,p_cost) on conflict(product_id) do update set cost_cents=excluded.cost_cents;
 return v_id;
end; $$;
revoke all on function public.save_catalog_product(uuid,uuid,text,bigint,integer,text,boolean,text,text,bigint) from public,anon;
grant execute on function public.save_catalog_product(uuid,uuid,text,bigint,integer,text,boolean,text,text,bigint) to authenticated;
commit;