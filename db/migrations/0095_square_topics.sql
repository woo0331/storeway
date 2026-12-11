begin;

set local lock_timeout = '3s';

alter table public.square_post
  drop constraint square_post_category_check,
  add constraint square_post_category_check check (category in (
    'today', 'question', 'review', 'startup', 'operation', 'support', 'transfer', 'closure'
  )),
  drop constraint square_post_industry_check,
  add constraint square_post_industry_check check (industry in (
    '외식업', '카페·베이커리', '주점', '정육·식품', '소매업', '편의점·무인매장',
    '미용·뷰티', '교육업', '운동·여가', '숙박업', '온라인 판매', '도매업', '제조·가공업', '서비스업', '기타'
  ));

insert into schema_version (n, name) values (95, '0095_square_topics');

commit;
