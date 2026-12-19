begin;
-- Customer language preference is explicit; partner/administrative flows remain restricted.
alter table kokoway_private.cases drop constraint cases_lang_check;
alter table kokoway_private.cases add constraint cases_lang_check
check (lang in ('en','ko','vi') or (kind='customer' and lang in ('zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar')));
commit;
