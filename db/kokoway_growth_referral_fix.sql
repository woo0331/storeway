do $patch$
declare f text:=pg_get_functiondef('kokoway_private.growth(text,text,jsonb,text)'::regprocedure);
begin
 if position('i.code=code' in f)=0 then raise exception 'growth_source_changed'; end if;
 f:=replace(f,'tok text; code text;','tok text; referral_code text;');
 f:=replace(f,'code:=nullif(p_data','referral_code:=nullif(p_data');
 f:=replace(f,'if code is not null then','if referral_code is not null then');
 f:=replace(f,'or code !~','or referral_code !~');
 f:=replace(f,'i.code=code','i.code=referral_code');
 execute f;
end $patch$;
notify pgrst,'reload schema';
