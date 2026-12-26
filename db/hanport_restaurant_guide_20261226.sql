begin;
-- Additive, isolated table. Existing account, offer and business data are untouched.
create table if not exists kokoway_private.hp_restaurant_guide(
 id text primary key check(id ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
 revision integer not null default 1 check(revision>0),
 state text not null check(state in ('held','approved')),
 name text not null, ko text not null, city text not null, district text not null,
 dish text not null, dish_en text not null default '', dish_ko text not null default '',
 source_url text not null, checked_on date not null,
 updated_at timestamptz not null default now()
);
alter table kokoway_private.hp_restaurant_guide enable row level security;
revoke all on kokoway_private.hp_restaurant_guide from public,anon,authenticated;
create index if not exists hp_restaurant_guide_visible on kokoway_private.hp_restaurant_guide(state,checked_on,city);
-- These reference entries were reviewed using the linked tourism pages on 2026-12-26.
insert into kokoway_private.hp_restaurant_guide(id,state,name,ko,city,district,dish,source_url,checked_on) values
 ('myeongdong','approved','Myeongdong Kyoja','명동교자','Seoul','서울 중구 명동','noodles','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=99925','2026-12-26'),
 ('woorae','approved','Woo Lae Oak','우래옥','Seoul','서울 중구','cold','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=99856','2026-12-26'),
 ('tosokchon','approved','Tosokchon Samgyetang','토속촌삼계탕','Seoul','서울 종로구','chicken','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=97919','2026-12-26'),
 ('balwoo','approved','Balwoo Gongyang','발우공양','Seoul','서울 종로구','temple','https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=185372','2026-12-26'),
 ('gajok','approved','Gajok Hoegwan','가족회관','Jeonju','전북 전주시','bibimbap','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=192083','2026-12-26'),
 ('ssangdungi','approved','Ssangdungi Dwaeji Gukbap','쌍둥이돼지국밥','Busan','부산 남구','pork','https://www.visitbusan.net/index.do?lang_cd=en&menuCd=DOM_000000301002001000&uc_seq=1542','2026-12-26'),
 ('geumsubokguk','approved','Geumsubokguk Haeundae','금수복국 해운대본점','Busan','부산 해운대구','fish','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=217018','2026-12-26'),
 ('myeongjin','approved','Myeongjin Jeonbok','명진전복','Jeju','제주 제주시 구좌읍','abalone','https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=53388','2026-12-26')
on conflict(id) do nothing;
create or replace function kokoway_private.hp_restaurant_guide(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare today date:=(now() at time zone 'Asia/Seoul')::date;
 rid text; vrev int; st text; nm text; kn text; ct text; ds text; di text; de text; dk text; src text; ck date; n int;
begin
 -- Existing gate and cryptographic request bucket. Public can read only current approved rows.
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>5000 then raise exception 'invalid_input' using errcode='22023';end if;
 if p_op='public_list' then
  if p_data<>'{}'::jsonb then raise exception 'invalid_input' using errcode='22023';end if;
  perform kokoway_private.hit('hp_restaurant_public:'||p_ip,60,60);
  return jsonb_build_object('today',today,'items',coalesce((select jsonb_agg(to_jsonb(z)) from (select id,name,ko,city,district,dish,dish_en,dish_ko,source_url,checked_on from kokoway_private.hp_restaurant_guide where state='approved' and checked_on between today-180 and today order by city,name,id limit 500) z),'[]'::jsonb));
 end if;
 if p_op not in ('admin_list','admin_save') then raise exception 'invalid_input' using errcode='22023';end if;
 -- Existing active, verified, allowlisted administrator/session check, no new auth.
 if auth.uid() is null then raise exception 'forbidden' using errcode='42501';end if;
 perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
 if p_op='admin_list' then
  if p_data<>'{}'::jsonb then raise exception 'invalid_input' using errcode='22023';end if;
  return jsonb_build_object('today',today,'items',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from kokoway_private.hp_restaurant_guide order by updated_at desc,id limit 500) z),'[]'::jsonb));
 end if;
 if exists(select 1 from jsonb_object_keys(p_data) as k where k not in ('id','revision','state','name','ko','city','district','dish','dish_en','dish_ko','source_url','checked_on','confirmed')) then raise exception 'invalid_input' using errcode='22023';end if;
 rid:=p_data->>'id'; vrev:=(p_data->>'revision')::int;st:=p_data->>'state';nm:=btrim(p_data->>'name');kn:=btrim(p_data->>'ko');ct:=p_data->>'city';ds:=btrim(p_data->>'district');di:=p_data->>'dish';de:=btrim(p_data->>'dish_en');dk:=btrim(p_data->>'dish_ko');src:=p_data->>'source_url';ck:=(p_data->>'checked_on')::date;
 if rid is null or rid !~ '^[a-z0-9][a-z0-9-]{1,63}$' or vrev is null or vrev<0 or vrev>=2147483647 or st is null or st not in ('held','approved')
  or nm is null or length(nm) not between 2 and 100 or kn is null or length(kn) not between 2 and 100 or ds is null or length(ds) not between 2 and 140
  or (nm||kn||ds||coalesce(de,'')||coalesce(dk,'')) ~ '[[:cntrl:]<>]'
  or ct is null or ct not in ('Seoul','Busan','Jeonju','Jeju','Incheon','Gyeonggi','Daejeon','Daegu','Gwangju','Ulsan','Gangwon','Chungbuk','Chungnam','Jeonbuk','Jeonnam','Gyeongbuk','Gyeongnam','Sejong')
  or di is null or di not in ('noodles','cold','chicken','temple','bibimbap','pork','fish','abalone','other')
  or de is null or dk is null or (di='other' and (length(de) not between 2 and 100 or length(dk) not between 2 and 100)) or (di<>'other' and (de<>'' or dk<>''))
  or src is null or length(src)>500 or src !~ '^https://(english[.]visitkorea[.]or[.]kr|www[.]visitbusan[.]net)/[^[:space:]#]+$'
  or ck is null or ck>today or (st='approved' and (ck<today-180 or p_data->>'confirmed' is distinct from 'true'))
  then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('hp_restaurant_admin:'||auth.uid()::text,60,30);
 if vrev=0 then
  insert into kokoway_private.hp_restaurant_guide(id,state,name,ko,city,district,dish,dish_en,dish_ko,source_url,checked_on) values(rid,st,nm,kn,ct,ds,di,de,dk,src,ck) on conflict(id) do nothing;
 else
  update kokoway_private.hp_restaurant_guide set revision=revision+1,state=st,name=nm,ko=kn,city=ct,district=ds,dish=di,dish_en=de,dish_ko=dk,source_url=src,checked_on=ck,updated_at=now() where id=rid and revision=vrev;
 end if;
 get diagnostics n=row_count;if n<>1 then raise exception 'conflict' using errcode='40001';end if;
 insert into kokoway_private.audit(actor,action) values(auth.uid(),'restaurant_'||st||':'||rid);
 return jsonb_build_object('ok',true,'revision',vrev+1);
exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format then raise exception 'invalid_input' using errcode='22023';
end$$;
revoke all on function kokoway_private.hp_restaurant_guide(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.hp_restaurant_guide(text,text,jsonb,text) to anon,authenticated;
create or replace function public.hanport_restaurant_guide(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.hp_restaurant_guide(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.hanport_restaurant_guide(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_restaurant_guide(text,text,jsonb,text) to anon,authenticated;
commit;
