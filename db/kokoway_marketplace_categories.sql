-- Broaden only intake and manually approved public catalogue categories.
-- Automatic matching/provider and financial settlement rules are intentionally unchanged.
begin;
alter table kokoway_private.cases drop constraint if exists cases_category_check;
alter table kokoway_private.cases add constraint cases_category_check check(category in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel','general'));
alter table kokoway_private.offers drop constraint if exists offers_category_check;
alter table kokoway_private.offers add constraint offers_category_check check(category in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel'));
-- Patch only exact existing clauses; preserve all deployed authentication, verification, review
-- and referral/collection protections. Reapplying this migration is safe.
do $market$
declare f text; old text; new text;
begin
 f:=pg_get_functiondef('kokoway_private.growth(text,text,jsonb,text)'::regprocedure);
 old:=$a$if cat is not null and cat not in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits')$a$;
 new:=$a$if cat is not null and cat not in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel')$a$;
 if position(old in f)>0 then
  if (length(f)-length(replace(f,old,'')))/length(old)<>1 then raise exception 'marketplace_growth_source_changed'; end if;
  execute replace(f,old,new);
 elsif position(new in f)=0 then raise exception 'marketplace_growth_source_changed'; end if;
 f:=pg_get_functiondef('kokoway_private.partner_launch(text,text,jsonb,text)'::regprocedure);
 old:=$a$cat not in ('all','internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','general')$a$;
 new:=$a$cat not in ('all','internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel','general')$a$;
 if position(old in f)>0 then
  if (length(f)-length(replace(f,old,'')))/length(old)<>1 then raise exception 'marketplace_partner_source_changed'; end if;
  execute replace(f,old,new);
 elsif position(new in f)=0 then raise exception 'marketplace_partner_source_changed'; end if;
 -- Keep the older catalog API equally fail-closed when an approval is revoked/expired.
 f:=pg_get_functiondef('kokoway_private.dispatch(text,text,jsonb,text)'::regprocedure);
 old:=$a$select id,category,title,provider,region,description,verified_at from kokoway_private.offers where published and verified_at>now()-interval '30 days' and (p_data->>'category' is null or category=p_data->>'category') order by verified_at desc limit 100$a$;
 new:=$a$select o.id,o.category,o.title,o.provider,o.region,o.description,o.verified_at from kokoway_private.offers o join kokoway_private.cases pc on pc.id=o.partner_case where o.published and o.verified_at>now()-interval '30 days' and pc.kind='partner' and pc.status='approved' and pc.expires_at>now() and (p_data->>'category' is null or o.category=p_data->>'category') order by o.verified_at desc limit 100$a$;
 if position(old in f)>0 then
  if (length(f)-length(replace(f,old,'')))/length(old)<>1 then raise exception 'marketplace_catalog_source_changed'; end if;
  execute replace(f,old,new);
 elsif position(new in f)=0 then raise exception 'marketplace_catalog_source_changed'; end if;
end $market$;
notify pgrst,'reload schema';
commit;
