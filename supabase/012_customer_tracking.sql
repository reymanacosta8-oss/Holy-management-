begin;
alter table public.customer_orders add column if not exists customer_id uuid references auth.users(id) on delete set null;
create index if not exists customer_orders_customer_idx on public.customer_orders(customer_id,store_id);
create policy orders_customer_read on public.customer_orders for select to authenticated using(customer_id=auth.uid());
create function public.attach_order_customer() returns trigger language plpgsql set search_path='' as $$
begin
 new.customer_id:=auth.uid();
 return new;
end; $$;
create trigger attach_order_customer before insert on public.customer_orders for each row execute function public.attach_order_customer();
commit;