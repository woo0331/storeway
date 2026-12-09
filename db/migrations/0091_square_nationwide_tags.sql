begin;

alter table public.square_post
  drop constraint square_post_region_check,
  add constraint square_post_region_check check (region in (
    '전국', '서울', '경기', '인천', '부산', '대구', '대전', '광주', '울산', '세종',
    '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
    '안양', '군포', '의왕', '기타'
  )),
  drop constraint square_post_industry_check,
  add constraint square_post_industry_check check (industry in (
    '외식업', '소매업', '서비스업', '도매업', '온라인 판매', '제조·가공업',
    '숙박업', '미용·뷰티', '교육업', '운동·여가', '기타'
  ));

insert into schema_version (n, name) values (91, '0091_square_nationwide_tags');

commit;
