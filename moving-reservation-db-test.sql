-- Integration test: execute this whole file only in a disposable database.
-- Transaction explicitly rolls back fixtures and test gate; do not split statements.
begin;
do $test$
declare
 gate text:='qa-moving-'||gen_random_uuid()::text;
 ip text:=repeat('a',64);
 ck text:=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex');
 pk text:=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex');
 otherkey text:=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex');
 cid uuid; pcid uuid; ocid uuid; pid uuid; aid uuid; oid uuid; otherpartner uuid; otherprovider uuid; admin_fixture uuid:=gen_random_uuid(); session_fixture uuid:=gen_random_uuid(); rev text; rev2 text;
 req jsonb; res jsonb; whenstr text;
begin
 update kokoway_private.config set key_hash=sha256(convert_to(gate,'UTF8')) where id;
 if not found then raise exception 'QA expected existing gate'; end if;
 insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,status,company)
 values(sha256(convert_to(ck,'UTF8')),'customer','moving','ko','seoul','QA only','QA only','2026-12-18-v1','reviewing','') returning id into cid;
 insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,status,company)
 values(sha256(convert_to(pk,'UTF8')),'partner','moving','ko','seoul','QA only','','2026-12-18-v1','approved','QA only') returning id into pcid;
 insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,status,company)
 values(sha256(convert_to(otherkey,'UTF8')),'customer','moving','ko','seoul','QA only','','2026-12-18-v1','reviewing','') returning id into ocid;
 insert into kokoway_private.providers(application_id,name,category,region,languages,capacity,fee_type,fee_value,enabled,ready,verified_until)
 values(pcid,'QA only','moving','seoul',array['ko'],5,'fixed',0,true,true,now()+interval '20 days') returning id into pid;
 insert into kokoway_private.offers(partner_case,category,title,provider,region,description,published,verified_at)
 values(pcid,'moving','QA only','QA only','seoul','QA only',true,now()) returning id into oid;
 insert into kokoway_private.market_inquiries(case_id,offer_id) values(cid,oid);
 insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,status,company)
 values(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'partner','moving','ko','seoul','QA only','','2026-12-18-v1','approved','QA only') returning id into otherpartner;
 insert into kokoway_private.providers(application_id,name,category,region,languages,capacity,fee_type,fee_value,enabled,ready,verified_until)
 values(otherpartner,'QA other','moving','seoul',array['ko'],5,'fixed',0,true,true,now()+interval '20 days') returning id into otherprovider;
 res:=kokoway_private.automation(gate,'match_view',jsonb_build_object('token',ck),ip);
 if jsonb_array_length(res->'candidates')<>1 or res->'candidates'->0->>'id'<>pid::text then raise exception 'QA selected listing candidate failed'; end if;
 begin perform kokoway_private.automation(gate,'match_accept',jsonb_build_object('token',ck,'provider_id',otherprovider,'consent','match-v1'),ip); raise exception 'QA unrelated provider match failed'; exception when no_data_found then null; end;
 perform kokoway_private.automation(gate,'match_accept',jsonb_build_object('token',ck,'provider_id',pid,'consent','match-v1'),ip);
 update kokoway_private.assignments set status='accepted' where case_id=cid and provider_id=pid returning id into aid;
 whenstr:=to_char((now()+interval '5 days') at time zone 'Asia/Seoul','YYYY-MM-DD')||'T10:00:00+09:00';
 req:=jsonb_build_object('assignment_id',aid,'token',pk,'starts_at',whenstr,'total_krw',450000,'scope','QA scope','consent','moving-reservation-v1');
 -- Gate, cross-role, and foreign-record checks.
 begin perform public.hanport_moving_reservations('bad','moving_partner_propose',req,ip); raise exception 'QA gate failed'; exception when insufficient_privilege then null; end;
 begin perform public.hanport_moving_reservations(gate,'moving_partner_propose',req||jsonb_build_object('token',ck),ip); raise exception 'QA customer impersonation failed'; exception when no_data_found then null; end;
 begin perform public.hanport_moving_reservations(gate,'moving_partner_propose',req||jsonb_build_object('starts_at','2000-01-01T10:00:00+09:00'),ip); raise exception 'QA past date failed'; exception when invalid_parameter_value then null; end;
 perform public.hanport_moving_reservations(gate,'moving_partner_propose',req,ip);
 select revision::text into rev from kokoway_private.moving_reservations where assignment_id=aid;
 perform public.hanport_moving_reservations(gate,'moving_partner_propose',req||jsonb_build_object('revision',rev,'total_krw',460000),ip);
 select revision::text into rev2 from kokoway_private.moving_reservations where assignment_id=aid;
 if rev=rev2 then raise exception 'QA revision failed'; end if;
 res:=public.hanport_moving_reservations(gate,'moving_customer_list',jsonb_build_object('token',otherkey),ip);
 if jsonb_array_length(res->'rows')<>0 then raise exception 'QA customer read isolation failed'; end if;
 begin perform public.hanport_moving_reservations(gate,'moving_customer_agree',jsonb_build_object('assignment_id',aid,'token',otherkey,'revision',rev2,'consent','moving-reservation-v1'),ip); raise exception 'QA foreign mutation failed'; exception when no_data_found then null; end;
 begin perform public.hanport_moving_reservations(gate,'moving_customer_agree',jsonb_build_object('assignment_id',aid,'token',ck,'revision',rev,'consent','moving-reservation-v1'),ip); raise exception 'QA stale approval failed'; exception when invalid_parameter_value then null; end;
 perform public.hanport_moving_reservations(gate,'moving_customer_agree',jsonb_build_object('assignment_id',aid,'token',ck,'revision',rev2,'consent','moving-reservation-v1'),ip);
 if not exists(select 1 from kokoway_private.moving_reservations where assignment_id=aid and status='customer_agreed' and confirmed_at is null and total_krw=460000) then raise exception 'QA agreement state failed'; end if;
 begin perform public.hanport_moving_reservations(gate,'moving_partner_propose',req||jsonb_build_object('revision',rev2),ip); raise exception 'QA rewrite after agreement failed'; exception when invalid_parameter_value then null; end;
 begin perform public.hanport_moving_reservations(gate,'admin_moving_confirm',jsonb_build_object('assignment_id',aid,'revision',rev2,'consent','moving-reservation-v1'),ip); raise exception 'QA unauthorized confirmation failed'; exception when insufficient_privilege then null; end;
 -- Test the genuine authorization guard with an isolated, transaction-only admin and session.
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data,raw_app_meta_data) values(admin_fixture,'qa-'||admin_fixture::text||'@example.invalid',now(),'{}','{}');
 update public.account set role='admin' where id=admin_fixture;
 insert into kokoway_private.admin_allowlist(user_id) values(admin_fixture);
 insert into auth.sessions(id,user_id,created_at,updated_at) values(session_fixture,admin_fixture,now(),now());
 perform set_config('request.jwt.claim.sub',admin_fixture::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_fixture,'session_id',session_fixture,'role','authenticated')::text,true);
 -- Actual admin confirmation with both parties having agreed.
 perform public.hanport_moving_reservations(gate,'admin_moving_confirm',jsonb_build_object('assignment_id',aid,'revision',rev2,'consent','moving-reservation-v1'),ip);
 if not exists(select 1 from kokoway_private.moving_reservations where assignment_id=aid and status='confirmed' and confirmed_by=admin_fixture and confirmed_at is not null) then raise exception 'QA final confirmation failed'; end if;
 begin perform public.hanport_moving_reservations(gate,'moving_customer_cancel',jsonb_build_object('assignment_id',aid,'token',ck,'revision',rev2,'consent','moving-reservation-v1'),ip); raise exception 'QA customer cancelled confirmed booking directly'; exception when invalid_parameter_value then null; end;
 perform public.hanport_moving_reservations(gate,'admin_moving_cancel',jsonb_build_object('assignment_id',aid,'revision',rev2,'consent','moving-reservation-v1'),ip);
 if not exists(select 1 from kokoway_private.moving_reservations where assignment_id=aid and status='cancelled' and cancelled_at is not null) then raise exception 'QA cancel failed'; end if;
 if has_table_privilege('anon','kokoway_private.moving_reservations','SELECT') or has_table_privilege('authenticated','kokoway_private.moving_reservations','UPDATE') then raise exception 'QA direct table access failed'; end if;
end $test$;
rollback;
