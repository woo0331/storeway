begin;
-- Non-cash activity only. No redemption, marketing subscription or payment is enabled.
create table if not exists kokoway_private.hp_daily_quiz(
 member_id uuid not null references kokoway_private.hp_members(id) on delete cascade,
 day date not null, quiz_id integer not null check(quiz_id between 0 and 19), completed_at timestamptz not null default now(),
 primary key(member_id,day)
);
alter table kokoway_private.hp_daily_quiz enable row level security;
revoke all on kokoway_private.hp_daily_quiz from public,anon,authenticated;
create index if not exists hp_daily_quiz_day on kokoway_private.hp_daily_quiz(day);
create table if not exists kokoway_private.hp_daily_bulletins(
 id uuid primary key, revision integer not null default 1, state text not null check(state in ('held','approved')),
 topic text not null check(topic in ('life','jobs','culture','support')), region text not null check(region in ('all','seoul','metro','other')),
 title_ko text not null, title_en text not null, title_vi text not null, source_url text not null,
 checked_on date not null, expires_on date not null, published_at timestamptz, updated_at timestamptz not null default now()
);
alter table kokoway_private.hp_daily_bulletins enable row level security;
revoke all on kokoway_private.hp_daily_bulletins from public,anon,authenticated;
create index if not exists hp_daily_bulletins_public on kokoway_private.hp_daily_bulletins(state,expires_on,region);
create or replace function kokoway_private.hp_daily_cycle(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare today date:=(now() at time zone 'Asia/Seoul')::date; quiz int:=((today-date '2025-01-01')%20+20)%20;
-- Correct option positions correspond to public/assets/hp-daily-quiz.js. These are educational exercises, not tamper-proof assessment.
 answers int[]:=array[1,0,2,1,2,0,1,2,0,2,1,0,2,1,0,2,0,1,2,1];
 m jsonb; mid uuid; checked boolean; solved boolean; award boolean:=false; ok boolean:=false; inserted int:=0; ncheck bigint; nquiz bigint;
 rg text; t text; sid uuid; prev integer; st text; ck date; ex date; src text; ko text; en text; vi text; changed integer;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>5000 then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_op='daily_bulletins' then
  perform kokoway_private.hit('hp_daily_public:'||p_ip,60,60);
  rg:=coalesce(p_data->>'region','all');if rg not in ('all','seoul','metro','other') then raise exception 'invalid_input' using errcode='22023';end if;
  return jsonb_build_object('today',today,'items',coalesce((select jsonb_agg(to_jsonb(z)) from (
   select id,topic,region,title_ko,title_en,title_vi,source_url,checked_on,expires_on,published_at from kokoway_private.hp_daily_bulletins where state='approved' and checked_on<=today and expires_on>=today and (rg='all' or region in ('all',rg)) order by published_at desc,id limit 30
  )z),'[]'::jsonb));
 end if;
 if p_op like 'admin_daily_cycle%' then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  if p_op='admin_daily_cycle' then
   return jsonb_build_object('today',today,
    'checkins_today',(select count(*) from kokoway_private.hp_pass_checkins where day=today),
    'quizzes_today',(select count(*) from kokoway_private.hp_daily_quiz where day=today),
    'both_today',(select count(*) from kokoway_private.hp_pass_checkins c join kokoway_private.hp_daily_quiz q using(member_id,day) where c.day=today),
    'active7',(select count(distinct member_id) from (select member_id,day from kokoway_private.hp_pass_checkins where day>=today-6 union select member_id,day from kokoway_private.hp_daily_quiz where day>=today-6)a),
    'repeat7',(select count(*) from (select member_id from (select member_id,day from kokoway_private.hp_pass_checkins where day>=today-6 union select member_id,day from kokoway_private.hp_daily_quiz where day>=today-6)b group by member_id having count(*)>=2)c),
    'points_issued',(select count(*)*10 from kokoway_private.hp_pass_checkins)+(select count(*)*10 from kokoway_private.hp_daily_quiz),
    'redemption_enabled',false,
    'bulletins',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from kokoway_private.hp_daily_bulletins order by updated_at desc,id limit 100)z),'[]'::jsonb));
  end if;
  if p_op<>'admin_daily_cycle_save' then raise exception 'invalid_input' using errcode='22023';end if;
  sid:=(p_data->>'id')::uuid;prev:=(p_data->>'revision')::int;st:=p_data->>'state';rg:=p_data->>'region';t:=p_data->>'topic';ck:=(p_data->>'checked_on')::date;ex:=(p_data->>'expires_on')::date;
  src:=p_data->>'source_url';ko:=btrim(p_data->>'title_ko');en:=btrim(p_data->>'title_en');vi:=btrim(p_data->>'title_vi');
  if sid is null or prev is null or prev<0 or st is null or st not in ('held','approved') or rg is null or rg not in ('all','seoul','metro','other') or t is null or t not in ('life','jobs','culture','support') or ck is null or ex is null or ck>today or ex<ck or ex>today+90 or src is null or length(src)>400 or src !~ '^https://((www|english)[.])?(hikorea[.]go[.]kr|work24[.]go[.]kr|visitkorea[.]or[.]kr|korea[.]net|gov[.]kr|moel[.]go[.]kr|immigration[.]go[.]kr|liveinkorea[.]kr)(/[^[:space:]]*)?$'
   or ko is null or en is null or vi is null or length(ko) not between 2 and 140 or length(en) not between 2 and 140 or length(vi) not between 2 and 140 or (st='approved' and (p_data->>'confirmed' is distinct from 'true' or ex<today or ck<today-30)) then raise exception 'invalid_input' using errcode='22023';end if;
  if prev=0 then
   insert into kokoway_private.hp_daily_bulletins(id,state,topic,region,title_ko,title_en,title_vi,source_url,checked_on,expires_on,published_at) values(sid,st,t,rg,ko,en,vi,src,ck,ex,case when st='approved' then now() else null end) on conflict do nothing;
  else
   update kokoway_private.hp_daily_bulletins set revision=revision+1,state=st,topic=t,region=rg,title_ko=ko,title_en=en,title_vi=vi,source_url=src,checked_on=ck,expires_on=ex,published_at=case when st='approved' then coalesce(published_at,now()) else published_at end,updated_at=now() where id=sid and revision=prev;
  end if;
  get diagnostics changed=row_count;if changed<>1 then raise exception 'conflict' using errcode='40001';end if;
  return jsonb_build_object('ok',true,'revision',prev+1);
 end if;
 if p_op not in ('daily_cycle_get','daily_cycle_answer') then raise exception 'invalid_input' using errcode='22023';end if;
 m:=kokoway_private.hp_life(p_key,'me',jsonb_build_object('session',p_data->>'session'),p_ip);mid:=(m->>'id')::uuid;
 if mid is null then raise exception 'unauthorized' using errcode='42501';end if;
 if p_op='daily_cycle_answer' then
  if coalesce((m->>'restricted')::boolean,true) then raise exception 'forbidden' using errcode='42501';end if;
  if p_data->>'day' is distinct from today::text or p_data->>'quiz_id' is distinct from quiz::text or p_data->>'answer' is null or p_data->>'answer' !~ '^[012]$' then raise exception 'invalid_input' using errcode='22023';end if;
  perform kokoway_private.hit('daily_cycle_quiz:'||mid::text||':'||today::text,86400,40);
  ok:=(p_data->>'answer')::int=answers[quiz+1];
  if ok then insert into kokoway_private.hp_daily_quiz(member_id,day,quiz_id) values(mid,today,quiz) on conflict do nothing;get diagnostics inserted=row_count;award:=inserted=1;end if;
 end if;
 select count(*),coalesce(bool_or(day=today),false) into ncheck,checked from kokoway_private.hp_pass_checkins where member_id=mid;
 select count(*),coalesce(bool_or(day=today),false) into nquiz,solved from kokoway_private.hp_daily_quiz where member_id=mid;
 return jsonb_build_object('today',today,'quiz_id',quiz,'checked',checked,'solved',solved,'correct',ok,'awarded',award,'checkin_points',ncheck*10,'quiz_points',nquiz*10,'activity_points',(ncheck+nquiz)*10,'restricted',coalesce((m->>'restricted')::boolean,true),'redemption_enabled',false);
end$$;
revoke all on function kokoway_private.hp_daily_cycle(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.hp_daily_cycle(text,text,jsonb,text) to anon,authenticated;
create or replace function public.hanport_daily_cycle(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.hp_daily_cycle(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.hanport_daily_cycle(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_daily_cycle(text,text,jsonb,text) to anon,authenticated;
commit;
