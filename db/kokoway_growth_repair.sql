-- Idempotent, targeted repair for the already deployed growth dispatcher.
-- Run after operations_plus. No records, privileges, keys or schema ownership change.
begin;
do $repair$
declare f text; old text:='tok text; code text;'; new text:='tok text; referral_code text;';
  marker text:=$m$s.collected_at is not null and not exists(select 1 from kokoway_private.referral_credits u where u.qualifying_assignment=a.id)$m$;
  qualified text:=$m$s.collected_at is not null and s.commission>coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=s.assignment_id),0) and not exists(select 1 from kokoway_private.referral_credits u where u.qualifying_assignment=a.id)$m$;
  marker2 text:=$m$s.collected_at is not null and a.status='settled' and not exists(select 1 from kokoway_private.referral_credits u where u.qualifying_assignment=a.id)$m$;
  qualified2 text:=$m$s.collected_at is not null and a.status='settled' and s.commission>coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=s.assignment_id),0) and not exists(select 1 from kokoway_private.referral_credits u where u.qualifying_assignment=a.id)$m$;
begin
 if to_regclass('kokoway_private.settlement_adjustments') is null then raise exception 'operations_plus_missing';end if;
 f:=pg_get_functiondef('kokoway_private.growth(text,text,jsonb,text)'::regprocedure);
 if position(old in f)>0 then
  f:=replace(f,old,new);
  f:=replace(f,$m$code:=nullif(p_data->>'referral','');$m$,$m$referral_code:=nullif(p_data->>'referral','');$m$);
  f:=replace(f,'if code is not null then','if referral_code is not null then');
  f:=replace(f,$m$or code !~ '^[a-f0-9]{32}$'$m$,$m$or referral_code !~ '^[a-f0-9]{32}$'$m$);
  f:=replace(f,'i.code=code','i.code=referral_code');
 elsif position(new in f)=0 then raise exception 'growth_source_changed';end if;
 -- kind was unused as a PL/pgSQL variable but shadowed a table column.
 if position('cat text; kind text; region text;' in f)>0 then
  f:=replace(f,'cat text; kind text; region text;','cat text; region text;');
 elsif position('cat text; region text;' in f)=0 then raise exception 'growth_source_changed';end if;
 if position(marker in f)>0 then f:=replace(f,marker,qualified);
 elsif position(qualified in f)=0 then raise exception 'growth_approval_source_changed';end if;
 if position(marker2 in f)>0 then f:=replace(f,marker2,qualified2);
 elsif position(qualified2 in f)=0 then raise exception 'growth_dashboard_source_changed';end if;
 execute f;
end $repair$;
notify pgrst,'reload schema';
commit;
