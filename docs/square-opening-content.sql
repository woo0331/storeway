-- Apply after 0090_owner_square.sql and 0091_square_nationwide_tags.sql.
-- With several admins, set storeway.square_editorial_author to the approved
-- staff/admin user UUID in this transaction before the DO block.
begin;
set local lock_timeout = '5s';

create temporary table square_release_editor (id uuid primary key) on commit drop;
do $$
declare
  editor uuid := nullif(current_setting('storeway.square_editorial_author', true), '')::uuid;
begin
  if editor is null then
    select id into strict editor from public.account where role = 'admin';
  end if;
  if not exists (select 1 from public.account where id = editor and role in ('admin','staff')) then
    raise exception '광장 운영자 계정의 권한을 확인해 주세요.';
  end if;
  insert into square_release_editor values (editor);
exception
  when no_data_found or too_many_rows then
    raise exception '광장 운영자 UUID를 storeway.square_editorial_author에 지정해 주세요.';
end
$$;

create temporary table square_release_posts (
  id uuid primary key, category text, industry text, region text, title text, body text
) on commit drop;
insert into square_release_posts values
  ('0126fe7c-6339-4404-8069-1137aee31a64', 'today', '서비스업', null, '마감하고 가게 문을 닫기 전 마지막으로 하는 일', '예약표를 한 번 더 보고, 간판 불을 끄고, 내일 첫 손님을 위해 자리를 비워두는 일. 사장님 가게에서는 어떤 일로 하루를 끝내나요?'),
  ('083e4cc0-a6b5-4dc0-80de-02ad58c08ebb', 'question', '온라인 판매', null, '포장할 때 주문 누락을 어떻게 확인하세요?', '옵션이나 추가 구성품이 여러 개인 주문은 주문서와 박스를 두 번 보는 것만으로도 헷갈릴 수 있습니다. 주문 건마다 확인표를 쓰는지, 출고 직전에 한꺼번에 확인하는지 궁금합니다. 혼자 포장하는 가게의 방법도 듣고 싶어요.'),
  ('1e5a0200-3123-45c8-8425-80d9c2b0000e', 'review', '소매업', null, '재고 확인, 휴대폰 앱과 손메모를 비교해 주세요', '매장에 남은 수량을 앱으로 세는 방식과 종이에 적는 방식을 둘 다 써본 분 계신가요? 처음 등록하는 시간, 교대할 때 전달하기 편한 정도, 잘못 입력했을 때 수정하는 과정을 각각 듣고 싶습니다.'),
  ('79441b87-5426-4198-b9ac-fa9e198ed0df', 'review', '서비스업', null, '종이 예약표와 공유 캘린더, 둘 다 써본 분 계세요?', '두 방식을 모두 쓰거나 바꿔본 경험을 듣고 싶어요. 변경 내역을 누가 바로 보는지, 전화 중에 빠르게 적을 수 있는지, 바쁜 시간에 중복 예약을 알아채기 쉬운지가 궁금합니다.'),
  ('8d057d39-7c35-4166-982c-935f84fcdb4c', 'question', '미용·뷰티', null, '예약 당일 변경 안내, 어떤 문구를 쓰세요?', '예약이 겹치거나 빈 시간이 생길 때마다 응대 기준을 다시 설명하는 건 부담스럽습니다. 예약 확정할 때 어떤 내용을 먼저 알려두는지, 당일 변경 요청에는 어떻게 응대하는지 공유해주세요.'),
  ('90726785-2b47-4678-913c-8e026c212748', 'review', '외식업', null, '불판 사용기 모집 · 세척 시간이 다른가요?', '불판 두 종류를 써본 분들의 경험을 모으고 있습니다. 가격 외에 마감 세척 시간, 기름이 눌어붙는 정도, 교체할 때 드는 비용이 어땠는지 궁금합니다. 비슷한 양을 구웠을 때를 기준으로 적어주시면 비교하기 좋습니다.'),
  ('99f38271-c5bc-4180-b2d8-f2e15f8834bb', 'today', '소매업', null, '손님 없는 30분, 사장님은 뭘 하세요?', '물건을 다시 채우거나, 지난 주문을 정리하거나, 잠깐 앉아 쉬기도 하죠. 매장이 잠깐 조용해졌을 때 사장님이 제일 먼저 하는 일을 듣고 싶어요.'),
  ('adf304dd-5a3c-4ac8-ab39-4a25508f3741', 'today', null, null, '오늘 장사 한 줄, 어떤 순간이 기억에 남으세요?', '바쁜 시간에 손님이 기다려주던 순간, 생각보다 일찍 끝난 마감, 조용해서 미뤄둔 일을 해낸 오후. 오늘 가게에서 기억에 남은 일을 한 줄로 남겨주세요. 기분 좋은 일이든 마음에 걸리는 일이든 좋습니다.'),
  ('e2c9a71e-50ea-4b58-ac8e-a53b9d4f6b3e', 'question', '외식업', '전국', '삼겹살 한 판에서 몇 인분이 나올까요?', '매입 중량만 알면 실제로 몇 인분을 팔 수 있는지 계산하기 어렵습니다. 손질 전 무게, 손질 후 판매할 수 있는 무게, 1인분 기준 중량을 함께 적어보려 합니다. 사장님 가게는 주문할 때와 손질이 끝났을 때 중 어느 시점에 무게를 기록하시나요? 같은 재료도 어떤 기준으로 소분하는지 궁금합니다.'),
  ('0e0450aa-1b2f-4037-b1d8-d2aaa50b2041', 'review', '온라인 판매', null, '[직원 관점 예시] 송장 대조를 포장 직전에 해본 이야기', '주문서와 송장을 따로 모아두면 비슷한 이름의 주문을 한 번 더 훑게 돼요. 한 주문의 물건을 모은 다음 마지막에 송장을 대조하는 방식이라면 헷갈릴 일이 줄지 않을까 싶어요. 대신 여러 건을 한꺼번에 포장할 때는 작업이 끊길 수도 있고요.'),
  ('1818ca55-4a0c-40be-9b83-ae9289e13269', 'question', '외식업', null, '[손님 관점 예시] 마감 전에 혼자 가도 괜찮을까요?', '퇴근하면 식당에 들어가는 시간이 항상 애매해요. 지도에는 9시까지라고 나오는데 주문은 8시 반에 끝나는 곳도 있더라고요. 가기 전에 전화해서 라스트오더를 물어봐도 괜찮을까요?'),
  ('5ec64cf2-aad9-499a-9be2-65cfaee6d91c', 'today', '서비스업', null, '[직원 관점 예시] 교대 메모에 꼭 있었으면 하는 한 줄', '다음 예약에 특이사항이 있다면 제가 출근해서 가장 먼저 보는 곳에 한 줄만 있었으면 해요. 여러 곳에 적혀 있으면 바쁜 날엔 그중 하나를 놓치기 쉽더라고요. 다른 매장은 어떤 항목을 제일 위에 두세요?'),
  ('86aacf1c-365d-495e-b41e-5a5a2623a890', 'question', '소매업', null, '[사장님 관점 예시] 좁은 매장에서 포장 손님이 어디서 기다리게 하세요?', '계산대 앞을 비우려고 포장 수령 안내를 옆에 붙여놨는데, 손님은 처음 오는 곳이라 자연스럽게 계산대 쪽으로 오시더라고요. 공간이 넓지 않은 매장은 어떻게 하고 계세요?'),
  ('998ae52e-c068-4e49-b0c1-0b89f0c7ded6', 'question', '서비스업', null, '[손님 관점 예시] 예약이 10분 늦어질 것 같으면 전화가 나을까요?', '미용실 예약하러 가는 길에 버스가 밀리면 그냥 도착해서 설명하는 게 나을지, 짧게라도 연락하는 게 나을지 늘 고민돼요. 전화를 받을 수 없는 시간도 있을 것 같아서요.'),
  ('d99d222f-1286-4ccd-bf68-bbb6699d1c6b', 'today', '외식업', null, '[사장님 관점 예시] 오늘 장사 한 줄 · 점심에 딱 한 메뉴만 품절', '점심에 준비해 둔 반찬 하나가 유난히 빨리 떨어졌어요. 주방에서는 알고 있었는데 홀에서 모르고 주문을 받아서 손님께 다시 설명했네요. 내일은 품절부터 서로 먼저 알려주려고요.');

create temporary table square_release_comments (
  id uuid primary key, post_id uuid, body text
) on commit drop;
insert into square_release_comments values
  ('4c6960ed-b3af-4750-a33d-c13461c73401', '0126fe7c-6339-4404-8069-1137aee31a64', '혼자 일하는 날과 직원이 함께하는 날에 마감 순서가 달라진다면, 어떤 항목이 달라지는지도 궁금해요.'),
  ('0188aa41-fa96-4d26-a6f6-9df1e2fedb30', '083e4cc0-a6b5-4dc0-80de-02ad58c08ebb', '빠뜨리기 쉬운 옵션과 마지막으로 확인하는 항목 한 가지씩만 적어도 다른 판매자에게 도움이 됩니다.'),
  ('4ce8b4ab-350d-4060-ab0c-962ad4b93f32', '1e5a0200-3123-45c8-8425-80d9c2b0000e', '상품 수가 대략 얼마나 되는지 범위만 함께 적어주시면, 비슷한 규모의 가게에서 참고하기 좋습니다.'),
  ('411e19d1-1002-438f-a8b8-158a894e63ab', '79441b87-5426-4198-b9ac-fa9e198ed0df', '다시 종이로 돌아간 분도 환영합니다. 어떤 상황에서 더 편했는지 하나만 알려주셔도 좋아요.'),
  ('4d191b1a-247f-4825-9015-0e7fc6ea1f6e', '8d057d39-7c35-4166-982c-935f84fcdb4c', '안내 문구를 공유하실 땐 고객과 가게를 알아볼 수 있는 정보만 빼주세요. 처음 예약할 때 보낸 안내인지, 변경 요청 뒤의 답변인지도 알려주시면 비교하기 좋아요.'),
  ('484adc94-ad0d-4c6b-81ac-bf8c3b522f11', '90726785-2b47-4678-913c-8e026c212748', '측정해 본 적이 있다면 불판 한 장인지 마감 전체인지 같이 써주세요. 제품을 제공받은 경우에는 협찬 여부도 적어주세요.'),
  ('19d44a43-1da8-4abc-9c0b-c2f8eaad5cf7', '99f38271-c5bc-4180-b2d8-f2e15f8834bb', '다른 분도 내일 바로 해볼 수 있도록, 시간이 얼마나 걸리는지도 함께 적어주시면 좋아요.'),
  ('77b19764-bc04-40a5-bb8d-2d6ad4973ec9', 'adf304dd-5a3c-4ac8-ab39-4a25508f3741', '업종이나 지역을 붙여도 좋고, 한 문장만 남겨도 됩니다. 가게 이름과 손님 이름은 빼고 적어주세요.'),
  ('ce4001ea-3ce0-4dae-9e78-c4dea5dd9a0b', 'e2c9a71e-50ea-4b58-ac8e-a53b9d4f6b3e', '직접 계산해 보려면 손질 후 판매 가능 중량을 1인분 중량으로 나눠보세요. 판매 가능한 정수 분량과 남는 중량을 따로 적어두면 매입가를 나눠 볼 때 기준이 생깁니다.'),
  ('95c905a3-9ef4-4f5e-b325-94cf0448691d', '0e0450aa-1b2f-4037-b1d8-d2aaa50b2041', '[사장님 관점 예시] 저는 주문당 걸린 시간보다 확인하려고 박스를 다시 여는 일이 생기는지를 먼저 보고 싶어요. 속도만 재면 중요한 부분을 놓칠 것 같아요.'),
  ('fb6158c1-e14e-4655-85e2-2f5d67eec5be', '0e0450aa-1b2f-4037-b1d8-d2aaa50b2041', '[손님 관점 예시] 옵션이 여러 개일 때 구성품 목록이 박스 안에 짧게 들어 있으면 받는 쪽도 확인하기 편해요.'),
  ('45a4c20d-f2fd-4fd8-aa3a-dd65e1e3b945', '1818ca55-4a0c-40be-9b83-ae9289e13269', '[사장님 관점 예시] 전화 한 통이면 안내하기 편해요. 한 분인지, 포장인지 알려주시면 그 시간에 가능한 메뉴까지 바로 말씀드릴 수 있어요.'),
  ('9e464cd5-73b0-4e37-970c-2601e8ac66fb', '1818ca55-4a0c-40be-9b83-ae9289e13269', '[직원 관점 예시] 저희 같은 홀 입장에선 주방 마감이랑 홀 마감 시간이 다를 때가 있어요. 마감 시간보다 마지막 주문 시간을 물어봐 주시면 정확하게 안내하기 좋아요.'),
  ('34043bd5-901d-453e-b93e-dfb53dd34906', '5ec64cf2-aad9-499a-9be2-65cfaee6d91c', '[사장님 관점 예시] 다음 근무자가 바로 해야 할 일만 맨 위에 적어두는 게 좋겠어요. 이유가 길어지는 건 구두로 따로 전달하고요.'),
  ('e1246f66-88e1-4d25-a575-383c86c7996c', '5ec64cf2-aad9-499a-9be2-65cfaee6d91c', '[직원 관점 예시] 끝난 일은 완료 표시도 같이 있으면 좋아요. 이미 연락한 손님에게 또 전화하는 일을 줄일 수 있으니까요.'),
  ('2db57282-e700-479a-b231-8017ec116a4d', '86aacf1c-365d-495e-b41e-5a5a2623a890', '[직원 관점 예시] 벽에 크게 붙이기 어렵다면 주문 받는 분이 끝에 수령 위치를 한 번 말해주는 것도 좋아요. 길게 설명할 필요는 없더라고요.'),
  ('d212d46a-edb6-4707-804c-0ddac4d23a33', '86aacf1c-365d-495e-b41e-5a5a2623a890', '[손님 관점 예시] 저는 출입문 열고 첫눈에 보이는 안내를 따라가요. 안내가 두 개면 어느 쪽부터 봐야 할지 잘 모르겠어요.'),
  ('3db8e052-523a-4724-902d-85ff565a3561', '998ae52e-c068-4e49-b0c1-0b89f0c7ded6', '[직원 관점 예시] 연락이 되면 예상 도착 시간을 알려주세요. 다음 예약까지 여유가 있는지 먼저 볼 수 있어서 서로 덜 급해져요.'),
  ('d5de2c47-9c0e-4d68-8ca1-0f5c3ca1e581', '998ae52e-c068-4e49-b0c1-0b89f0c7ded6', '[사장님 관점 예시] 전화 연결이 안 되면 예약할 때 받은 채널로 메시지를 남겨주세요. 몇 분 늦는지보다 언제쯤 도착하는지 적어주시면 판단하기 쉬워요.'),
  ('40e5d103-cfc9-41bb-9be3-063987952da6', 'd99d222f-1286-4ccd-bf68-bbb6699d1c6b', '[손님 관점 예시] 자리에 앉기 전에 품절 메뉴를 알 수 있으면 메뉴 고르기가 편해요. 입구 메뉴판이나 주문 화면 중 하나만 바뀌어도 도움이 될 것 같아요.'),
  ('49322ec5-337e-4349-b3b9-41f4f263d16f', 'd99d222f-1286-4ccd-bf68-bbb6699d1c6b', '[직원 관점 예시] 품절이라고만 들으면 이미 들어간 주문도 안 되는 건지 헷갈릴 수 있어요. 마지막으로 받을 수 있는 주문이 어느 건지 같이 알려주시면 좋아요.');

insert into public.square_post (id,author_id,category,industry,region,title,body,operator)
select p.id,e.id,p.category,p.industry,p.region,p.title,p.body,true
from square_release_posts p cross join square_release_editor e
on conflict (id) do nothing;

insert into public.square_comment (id,post_id,author_id,body,operator)
select c.id,c.post_id,e.id,c.body,true
from square_release_comments c cross join square_release_editor e
join public.square_post p on p.id=c.post_id and p.operator and not p.hidden and not p.deleted
on conflict (id) do nothing;

do $$
begin
  if (select count(*) from public.square_post p join square_release_posts s
      on s.id=p.id and s.title=p.title where p.operator and not p.deleted and not p.hidden) <> 15
    or (select count(*) from public.square_comment c join square_release_comments s
        on s.id=c.id and s.post_id=c.post_id where c.operator and not c.hidden) <> 21 then
    raise exception '공개 글 15개와 댓글 21개를 확인할 수 없습니다.';
  end if;
end
$$;

commit;
