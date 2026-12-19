-- Verified listing photos and voluntary, transaction-verified anonymous provider ratings.
-- Existing partner and settlement approval flows remain authoritative.
begin;
create table if not exists kokoway_private.offer_photos (
 offer_id uuid primary key references kokoway_private.offers(id) on delete cascade,
 jpeg text not null check(length(jpeg) between 100 and 80000 and jpeg ~ '^/9j/[A-Za-z0-9+/]+={0,2}$'),
 verified_at timestamptz not null default now()
);
create table if not exists kokoway_private.provider_ratings (
 assignment_id uuid primary key references kokoway_private.assignments(id) on delete cascade,
 rating smallint not null check(rating between 1 and 5),
 reviewed_at timestamptz not null default now()
);
alter table kokoway_private.offer_photos enable row level security;
alter table kokoway_private.provider_ratings enable row level security;
revoke all on kokoway_private.offer_photos,kokoway_private.provider_ratings from public,anon,authenticated;
create or replace function kokoway_private.offer_cards(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_id uuid; tok text; jpeg text; ids uuid[]; a kokoway_private.assignments%rowtype; c kokoway_private.cases%rowtype; r int;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>82000 or (p_op<>'admin_offer_photo' and length(p_data::text)>4000) then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('offer_cards:'||p_ip,60,75);
 if p_op='offer_cards' then
  if jsonb_typeof(p_data->'ids') is distinct from 'array' then raise exception 'invalid_input' using errcode='22023'; end if;
  if jsonb_array_length(p_data->'ids') not between 1 and 8 then raise exception 'invalid_input' using errcode='22023'; end if;
  select array_agg(distinct e::uuid) into ids from jsonb_array_elements_text(p_data->'ids') e;
  return coalesce((select jsonb_agg(to_jsonb(z)) from (
   select o.id, m.jpeg, m.verified_at photo_checked_at, o.verified_at,
    t.monthly_krw,t.setup_krw,t.contract_months,t.languages,t.conditions,t.verified_at terms_verified_at,
    coalesce(p.enabled and p.ready and p.verified_until>now() and p.category=o.category and (p.region=o.region or p.region='unknown')
     and (select count(*) from kokoway_private.assignments x where x.provider_id=p.id and x.status in ('assigned','accepted','reported','confirmed','disputed'))<p.capacity,false) partner_ready,
    case when rr.n>=3 then rr.n else null end review_count,case when rr.n>=3 then rr.score else null end review_score
   from kokoway_private.offers o join kokoway_private.cases q on q.id=o.partner_case
   left join kokoway_private.offer_photos m on m.offer_id=o.id and m.verified_at>now()-interval '30 days'
   left join kokoway_private.offer_terms t on t.offer_id=o.id and t.verified_at>now()-interval '30 days'
   left join kokoway_private.providers p on p.application_id=q.id
   left join lateral (select count(*) n,round(avg(rating),1) score from kokoway_private.provider_ratings s join kokoway_private.assignments ax on ax.id=s.assignment_id join kokoway_private.cases cx on cx.id=ax.case_id join kokoway_private.settlements sx on sx.assignment_id=ax.id where ax.provider_id=p.id and ax.status in ('verified','settled') and cx.expires_at>now() and cx.status not in ('cancelled','rejected')) rr on true
   where o.id=any(ids) and o.published and o.verified_at>now()-interval '30 days' and q.kind='partner' and q.status='approved' and q.expires_at>now()
  ) z),'[]'::jsonb);
 elsif p_op in ('admin_offer_photo','admin_offer_photo_status') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  v_id:=(p_data->>'id')::uuid;
  if not exists(select 1 from kokoway_private.offers where id=v_id) then raise exception 'not_found' using errcode='P0002'; end if;
  if p_op='admin_offer_photo_status' then return coalesce((select jsonb_build_object('jpeg',m.jpeg,'verified_at',m.verified_at) from kokoway_private.offer_photos m where m.offer_id=v_id),'{}'::jsonb); end if;
  if p_data->>'action'='remove' then delete from kokoway_private.offer_photos where offer_id=v_id;
  elsif p_data->>'action'='save' and p_data->>'verified'='true' then
   if not exists(select 1 from kokoway_private.offers o join kokoway_private.cases q on q.id=o.partner_case where o.id=v_id and o.published and o.verified_at>now()-interval '30 days' and q.kind='partner' and q.status='approved' and q.expires_at>now()) then raise exception 'not_found' using errcode='P0002'; end if;
   jpeg:=p_data->>'jpeg';
   if jpeg is null or jpeg !~ '^/9j/[A-Za-z0-9+/]+={0,2}$' or length(jpeg) not between 100 and 80000 or mod(length(jpeg),4)<>0 or substring(decode(jpeg,'base64') from 1 for 3)<>decode('ffd8ff','hex') then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.offer_photos(offer_id,jpeg) values(v_id,jpeg) on conflict(offer_id) do update set jpeg=excluded.jpeg,verified_at=now();
  else raise exception 'invalid_input' using errcode='22023'; end if;
  insert into kokoway_private.audit(actor,action) values(auth.uid(),'offer_photo_'||(p_data->>'action'));
  return '{"ok":true}';
 elsif p_op in ('offer_review_get','offer_review_save') then
  -- Same scoped keys as matching; review cannot expose a customer's name, message or key.
  if p_data ? 'vault' then
   tok:=p_data->>'vault';
   if tok is null or tok !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select q.* into c from kokoway_private.vaults v join kokoway_private.vault_cases vc on vc.vault_id=v.id join kokoway_private.cases q on q.id=vc.case_id where v.token_hash=sha256(convert_to(tok,'UTF8')) and v.expires_at>now() and q.id=(p_data->>'case_id')::uuid and q.kind='customer' and q.expires_at>now() for update of q;
  else
   tok:=p_data->>'token';
   if tok is null or tok !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select * into c from kokoway_private.cases where token_hash=sha256(convert_to(tok,'UTF8')) and kind='customer' and expires_at>now() for update;
  end if;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  select x.* into a from kokoway_private.assignments x join kokoway_private.settlements y on y.assignment_id=x.id where x.id=(p_data->>'id')::uuid and x.case_id=c.id and x.status in ('verified','settled') and x.provider_id is not null and c.status not in ('cancelled','rejected') for update of x;
  if not found then return '{"eligible":false}'; end if;
  if p_op='offer_review_save' then
   if p_data->>'action'='remove' then delete from kokoway_private.provider_ratings where assignment_id=a.id;
   elsif p_data->>'action'='save' and p_data->>'consent'='rating-v1' then
    r:=(p_data->>'rating')::integer;
    if r is null or r not between 1 and 5 then raise exception 'invalid_input' using errcode='22023'; end if;
    insert into kokoway_private.provider_ratings(assignment_id,rating) values(a.id,r) on conflict(assignment_id) do update set rating=excluded.rating,reviewed_at=now();
   else raise exception 'invalid_input' using errcode='22023'; end if;
  end if;
  return jsonb_build_object('eligible',true,'rating',(select rating from kokoway_private.provider_ratings where assignment_id=a.id));
 end if;
 raise exception 'invalid_input' using errcode='22023';
end $$;
revoke all on function kokoway_private.offer_cards(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.offer_cards(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_offer_cards(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.offer_cards(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_offer_cards(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_offer_cards(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
