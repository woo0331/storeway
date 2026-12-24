-- Isolated QA database only. Existing launch and sales migrations must be installed first.
\set ON_ERROR_STOP on
insert into kokoway_private.config(key_hash) values(sha256(convert_to('test-gate','UTF8')));
\ir db/hanport_engagement_metrics.sql
create function public.qa_check(condition boolean, message text) returns void language plpgsql as $$begin if condition is distinct from true then raise exception 'QA: %',message; end if;end$$;
select qa_check(not has_table_privilege('anon','kokoway_private.hp_engagement_days','select'),'anon cannot directly read engagement');
select qa_check(not has_table_privilege('authenticated','kokoway_private.hp_outreach_channels','insert'),'authenticated cannot directly write outreach');
select qa_check((select bool_and(relrowsecurity) from pg_class where relnamespace='kokoway_private'::regnamespace and relname in ('hp_engagement_days','hp_engagement_revoked','hp_outreach_partners','hp_outreach_channels')),'all four new tables RLS enabled');
select qa_check((select count(*) from kokoway_private.hp_engagement_days)=0,'no seeded events');
set role anon;
do $$begin
 begin perform public.hanport_engagement('wrong','engagement_record','{}',repeat('a',64));raise exception 'bad gate passed';exception when insufficient_privilege then null;end;
 begin perform public.hanport_engagement('test-gate','engagement_record','{"device":"00000000-0000-4000-8000-000000000001","route":"home","lang":"ko","event":"view","seconds":0,"consent":false}',repeat('a',64));raise exception 'no consent passed';exception when invalid_parameter_value then null;end;
 begin perform public.hanport_engagement('test-gate','admin_outreach_list','{}',repeat('a',64));raise exception 'anon admin passed';exception when insufficient_privilege then null;end;
end$$;
select public.hanport_engagement('test-gate','engagement_record','{"device":"00000000-0000-4000-8000-000000000001","route":"home","lang":"ko","event":"view","seconds":0,"consent":true}',repeat('a',64));
select public.hanport_engagement('test-gate','engagement_record','{"device":"00000000-0000-4000-8000-000000000001","route":"home","lang":"ko","event":"active","seconds":30,"consent":true}',repeat('a',64));
select public.hanport_engagement('test-gate','engagement_record','{"device":"00000000-0000-4000-8000-000000000001","route":"quest","lang":"vi","event":"quest_start","seconds":0,"consent":true}',repeat('a',64));
select public.hanport_engagement('test-gate','engagement_record','{"device":"00000000-0000-4000-8000-000000000001","route":"quest","lang":"vi","event":"quest_done","seconds":0,"consent":true}',repeat('a',64));
reset role;
select qa_check((select count(*) from kokoway_private.hp_engagement_days)=2,'records group by route');
select qa_check((select sum(seconds) from kokoway_private.hp_engagement_days)=30,'active seconds accumulated');
set role authenticated;
set test.uid='00000000-0000-4000-8000-000000000001';
set test.session='00000000-0000-4000-8000-000000000002';
select qa_check((public.hanport_engagement('test-gate','admin_engagement_summary','{}',repeat('a',64))->>'device30')::int=1,'unique device counts across languages/routes');
select qa_check((public.hanport_engagement('test-gate','admin_engagement_summary','{}',repeat('a',64))->>'quest_done30')::int=1,'quest completed device day');
select qa_check((public.hanport_engagement('test-gate','admin_outreach_summary','{}',repeat('a',64))->>'promoters')::int=0,'no fake promoters');
select public.hanport_engagement('test-gate','admin_outreach_save_partner',jsonb_build_object('id',null,'revision',0,'label','QA alias','lang','ko','status','verified','verified_on',(now() at time zone 'Asia/Seoul')::date,'last_activity',(now() at time zone 'Asia/Seoul')::date),repeat('a',64)) as partner \gset
select qa_check((public.hanport_engagement('test-gate','admin_outreach_summary','{}',repeat('a',64))->>'promoters')::int=1,'verified partner actual activity');
select public.hanport_engagement('test-gate','admin_outreach_save_channel',jsonb_build_object('id',null,'revision',0,'label','QA channel','lang','vi','status','verified','verified_on',(now() at time zone 'Asia/Seoul')::date,'partner_id',(:'partner'::jsonb->>'id'),'campaign_id',null,'platform','community'),repeat('a',64)) as channel \gset
select qa_check((public.hanport_engagement('test-gate','admin_outreach_summary','{}',repeat('a',64))->>'channels')::int=1,'verified channel');
select qa_check(jsonb_array_length(public.hanport_engagement('test-gate','admin_outreach_list','{}',repeat('a',64))->'channel_rows')=1,'list actual channel');
select public.hanport_engagement('test-gate','admin_outreach_save_channel',jsonb_build_object('id',(:'channel'::jsonb->>'id'),'revision',1,'label','QA channel','lang','vi','status','paused','verified_on',(now() at time zone 'Asia/Seoul')::date,'partner_id',(:'partner'::jsonb->>'id'),'campaign_id',null,'platform','community'),repeat('a',64));
select qa_check((public.hanport_engagement('test-gate','admin_outreach_summary','{}',repeat('a',64))->>'channels')::int=0,'paused excluded');
reset role;
set role anon;
select public.hanport_engagement('test-gate','engagement_revoke','{"device":"00000000-0000-4000-8000-000000000001"}',repeat('a',64));
select qa_check((public.hanport_engagement('test-gate','engagement_record','{"device":"00000000-0000-4000-8000-000000000001","route":"home","lang":"ko","event":"view","seconds":0,"consent":true}',repeat('a',64))->>'revoked')::boolean,'stale record cannot reappear after revoke');
reset role;
select qa_check((select count(*) from kokoway_private.hp_engagement_days)=0,'all device rows erased');
update kokoway_private.hp_engagement_revoked set day=current_date-100;
set role anon;
select public.hanport_engagement('test-gate','engagement_maintenance','{}',repeat('a',64));
reset role;
select qa_check((select count(*) from kokoway_private.hp_engagement_revoked)=0,'retention purge');
\echo PASS: actual PostgreSQL RLS, gate, consent, grouping, learning, verified outreach, pause, revocation and retention
