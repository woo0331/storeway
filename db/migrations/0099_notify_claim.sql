-- Storeway notification delivery: atomic claim before external I/O.
-- Preserve existing status values; a stale/ambiguous delivery goes to gave_up
-- for operator review and is NOT automatically resent.
begin;
set local lock_timeout='3s';
alter table public.notify_job add column claim_token uuid;
alter table public.notify_job add column claim_at timestamptz;
alter table public.notify_job add constraint notify_claim_pair
 check ((claim_token is null) = (claim_at is null));

create or replace function public.claim_notify(p_job uuid) returns uuid
language sql security definer set search_path='' as $$
 update public.notify_job as j
 set claim_token=gen_random_uuid(),claim_at=now(),updated_at=now()
 where j.id=p_job and j.status in ('pending','failed')
   and j.next_at<=now() and j.claim_token is null
 returning j.claim_token
$$;
revoke all on function public.claim_notify(uuid) from public,anon,authenticated;
grant execute on function public.claim_notify(uuid) to service_role;

create or replace function public.finish_notify(p_job uuid,p_claim uuid,p_ok boolean,
 p_err text default null,p_uncertain boolean default false) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
 update public.notify_job j set
  tries=j.tries+1,
  status=case when p_ok then 'sent'
              when p_uncertain or j.tries+1>=5 then 'gave_up' else 'failed' end,
  last_error=case when p_ok then null when p_uncertain then 'delivery_review'
    when coalesce(p_err,'') ~ '^(webhook|resend)_[0-9]{3}$|^(off|nowhere|timeout|error)$'
       then p_err else 'error' end,
  next_at=now()+case j.tries+1 when 1 then interval '5 min' when 2 then interval '30 min'
                      when 3 then interval '2 hour' else interval '12 hour' end,
  claim_token=null,claim_at=null,updated_at=now()
 where j.id=p_job and j.claim_token=p_claim and p_claim is not null
   and j.status in ('pending','failed')
 returning j.status into result;
 return coalesce(result,'skip');
end $$;
revoke all on function public.finish_notify(uuid,uuid,boolean,text,boolean) from public,anon,authenticated;
grant execute on function public.finish_notify(uuid,uuid,boolean,text,boolean) to service_role;

create or replace function public.due_notify(p_limit int default 20)
returns table(id uuid,kind text,request_id uuid,apply_id uuid,tries int)
language plpgsql security definer set search_path='' as $$
begin
 -- The worker might have died after the delivery provider accepted a message.
 -- Never silently retry a claim whose outcome is unknown.
 update public.notify_job j set status='gave_up',last_error='delivery_review',
  claim_token=null,claim_at=null,updated_at=now()
 where j.status in ('pending','failed') and j.claim_at<now()-interval '15 min';
 return query select j.id,j.kind,j.request_id,j.apply_id,j.tries
 from public.notify_job j
 where j.status in ('pending','failed') and j.next_at<=now() and j.claim_token is null
 order by j.next_at limit greatest(1,least(p_limit,100));
end $$;
revoke all on function public.due_notify(int) from public,anon,authenticated;
grant execute on function public.due_notify(int) to service_role;
-- Do not let an outdated result writer settle a currently claimed job.
-- Retire it at cutover (old application must be quiesced before migration).
revoke execute on function public.mark_notify(uuid,boolean,text) from public,anon,authenticated,service_role;
insert into public.schema_version(n,name) values(99,'0099_notify_claim');
commit;
