-- Add approved roommate introductions and a two-area filter to the existing member RPC.
-- No tables, grants, authentication, or other projects are changed.
do $migration$
declare f text; before_categories text:='''culture'',''regular'') or coalesce'; after_categories text:='''culture'',''regular'',''sharehouse'') or coalesce';
 old_browse text:=$a$  if k not in ('used','connect') then raise exception 'invalid_input' using errcode='22023';end if;
  return jsonb_build_object('items',$a$;
 new_browse text:=$b$  if k not in ('used','connect') then raise exception 'invalid_input' using errcode='22023';end if;
  if p_data ? 'areas' then
   if k<>'connect' or jsonb_typeof(p_data->'areas') is distinct from 'array' then raise exception 'invalid_input' using errcode='22023';end if;
   if jsonb_array_length(p_data->'areas')>2 or exists(select 1 from jsonb_array_elements_text(p_data->'areas') aa(area) where aa.area is null or aa.area not in ('seoul','busan','daegu','incheon','gwangju','daejeon','ulsan','sejong','gyeonggi','gangwon','chungbuk','chungnam','jeonbuk','jeonnam','gyeongbuk','gyeongnam','jeju','metro','other')) then raise exception 'invalid_input' using errcode='22023';end if;
  end if;
  return jsonb_build_object('items',$b$;
 old_area text:=$a$   and (r='all' or x.region=r) and (l='all' or x.lang=l) and (c='all' or x.category=c)$a$;
 new_area text:=$b$   and (r='all' or x.region=r) and (l='all' or x.lang=l) and (c='all' or (c='gatherings' and k='connect' and x.category<>'sharehouse') or x.category=c)
   and (not (p_data ? 'areas') or p_data->'areas'='[]'::jsonb or exists(select 1 from jsonb_array_elements_text(p_data->'areas') aa(area) where (aa.area in ('seoul','metro','other') and x.region=aa.area) or x.detail->>'province'=aa.area))$b$;
 old_detail text:=$a$   d:=jsonb_build_object('starts',d->>'starts','capacity',(d->>'capacity')::int,'age',d->>'age','venue',kokoway_private.hp_public_text(d->>'venue',100));$a$;
 new_detail text:=$b$   -- Province is the desired public activity area, not a home address.
   if d ? 'province' and (coalesce(d->>'province','') not in ('seoul','busan','daegu','incheon','gwangju','daejeon','ulsan','sejong','gyeonggi','gangwon','chungbuk','chungnam','jeonbuk','jeonnam','gyeongbuk','gyeongnam','jeju') or r<>case when d->>'province'='seoul' then 'seoul' when d->>'province' in ('gyeonggi','incheon') then 'metro' else 'other' end) then raise exception 'invalid_input' using errcode='22023';end if;
   if c='sharehouse' then
    if not (d ? 'province') or coalesce(d->>'budget_krw','') !~ '^[0-9]{1,7}$' or (d->>'budget_krw')::int not between 10000 and 5000000 or coalesce(d->>'move_month','') !~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' or coalesce(d->>'routine','') not in ('flexible','quiet','social') then raise exception 'invalid_input' using errcode='22023';end if;
    if (d->>'move_month') < to_char(now() at time zone 'Asia/Seoul','YYYY-MM') or (d->>'move_month') > to_char((now() at time zone 'Asia/Seoul')+interval '12 months','YYYY-MM') then raise exception 'invalid_input' using errcode='22023';end if;
    if (t||' '||ds||' '||coalesce(d->>'venue',''))~*'(선입금|입금 먼저|계좌이체|deposit first|prepay|wire transfer|외부결제|중개수수료|broker fee|đặt cọc trước)' then raise exception 'invalid_input' using errcode='22023';end if;
   end if;
   d:=jsonb_build_object('starts',d->>'starts','capacity',(d->>'capacity')::int,'age',d->>'age','venue',kokoway_private.hp_public_text(d->>'venue',100))
      || case when d ? 'province' then jsonb_build_object('province',d->>'province') else '{}'::jsonb end
      || case when c='sharehouse' then jsonb_build_object('budget_krw',(d->>'budget_krw')::int,'move_month',d->>'move_month','routine',d->>'routine') else '{}'::jsonb end;$b$;
begin
 select pg_get_functiondef('kokoway_private.hp_life(text,text,jsonb,text)'::regprocedure) into f;
 if position(after_categories in f)>0 and position(new_browse in f)>0 and position(new_area in f)>0 and position(new_detail in f)>0 then return;end if;
 if position(before_categories in f)=0 or position(old_browse in f)=0 or position(old_area in f)=0 or position(old_detail in f)=0 then raise exception 'HANPORT life RPC version mismatch; no change made';end if;
 f:=replace(replace(replace(replace(f,before_categories,after_categories),old_browse,new_browse),old_area,new_area),old_detail,new_detail);
 execute f;
end
$migration$;
