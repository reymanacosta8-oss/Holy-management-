begin;
create table if not exists public.andrea_push_jobs(
 id uuid primary key default gen_random_uuid(), inquiry_id uuid not null references public.andrea_inquiries(id) on delete cascade,
 subscription_id uuid not null references public.andrea_push_subscriptions(id) on delete cascade,
 status text not null default 'pending', attempts int not null default 0, next_at timestamptz not null default now(), claim_id uuid,
 unique(inquiry_id,subscription_id)
);
alter table public.andrea_push_jobs enable row level security;
revoke all on public.andrea_push_jobs from anon,authenticated;
create or replace function public.andrea_queue_push() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.andrea_push_jobs(inquiry_id,subscription_id)
 select new.id,s.id from public.andrea_push_subscriptions s where s.store_id=new.store_id on conflict do nothing;
 return new;
end $$;
drop trigger if exists andrea_queue_push on public.andrea_inquiries;
create trigger andrea_queue_push after insert on public.andrea_inquiries for each row execute function public.andrea_queue_push();
create or replace function public.andrea_claim_push() returns setof public.andrea_push_jobs language sql security definer set search_path=public as $$
 update public.andrea_push_jobs set status='working',attempts=attempts+1,next_at=now()+interval '5 minutes',claim_id=gen_random_uuid()
 where id in (select id from public.andrea_push_jobs where status in ('pending','retry','working') and next_at<=now() and attempts<5 order by next_at limit 5 for update skip locked)
 returning *;
$$;
create or replace function public.andrea_finish_push(job_id uuid,claim_id uuid,outcome text) returns void language sql security definer set search_path=public as $$
 update public.andrea_push_jobs j set status=case when outcome='retry' and attempts>=5 then 'failed' else outcome end,next_at=now()+interval '2 minutes' where j.id=job_id and j.claim_id=andrea_finish_push.claim_id and outcome in ('sent','retry','discard');
$$;
revoke all on function public.andrea_claim_push() from public,anon,authenticated;
revoke all on function public.andrea_finish_push(uuid,uuid,text) from public,anon,authenticated;
revoke all on function public.andrea_queue_push() from public,anon,authenticated;
grant execute on function public.andrea_claim_push() to service_role;
grant execute on function public.andrea_finish_push(uuid,uuid,text) to service_role;
commit;