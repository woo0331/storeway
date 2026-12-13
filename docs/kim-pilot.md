# 김실장 시험 환경

운영 설정과 별도로 시험한다. 새 인증 DB에만 db/proposals/my_shop.sql 전체를 적용한다. 기존 테이블이 있다면 덮어쓰지 말고 kim_usage 추가와 storeway_shop 변경을 별도 이관한다. 서비스 역할은 서버 전용이다. 공개 사용자와 두 매장 계정에서 다른 매장을 조회할 수 없는지 검증한다.

- 생성형 상담은 OPENAI_API_KEY 및 STOREWAY_MARKETING_AI=1, 매장별 동의가 필요하다. 상담은 전송 시 체크, 홍보글은 프로필 동의로 구분한다. 선택 모델은 STOREWAY_MARKETING_MODEL로 지정한다. 하루 계정별 상담 15회, 자동 홍보 생성 시도 3회다.
- KAKAO_LOCAL_KEY 또는 KAKAO_REST_KEY가 있는 앱의 지도 사용 가능 여부를 확인한다. 로그인 사용만으로 조회 성공을 보장하지 않는다.
- SEMAS_SERVICE_KEY, KMA_SERVICE_KEY에 공공데이터포털 일반 인증키의 디코딩 값을 서비스별로 설정한다. NAVER_CLIENT_ID, NAVER_CLIENT_SECRET은 데이터랩 권한이 있는 앱을 쓴다. 검색 조건과 좌표는 요청 때만 전송한다.
- STOREWAY_KIM_MERCHANTS는 시험용 비밀 설정이다. 서버 인증 UUID를 키로 하는 객체에 해당 계정의 tossMid, tossSecret 또는 googleLocation, googleAccessToken을 넣는다. Google 위치는 accounts/숫자/locations/숫자 형식이다. 소유권을 확인한 본인 매장의 테스트 자격만 사용한다. 토큰 자동 갱신, 신청·해지, 지점별 비밀 관리, 토스 조회에 필요한 60초 이상 서버 실행시간, 실제 권한·요금 및 이용조건 검증 전 다중 업체 운영을 열지 않는다. 매장 삭제나 변경 시 매핑을 별도로 해제한다.
- 실적과 장부는 기기별 저장이다. 공용 기기에서 입력하지 않는다. 판매자별 CSV 원본은 지원하지 않는다. 표준 일별 CSV는 8열 UTF-8, 날짜 중복은 확인 후 교체한다. 소진공 상가 파일은 시도별 CSV를 별도로 열고 로컬에서 집계한다.
- 마이크는 동일 출처에만 허용하도록 헤더 변경안이 포함된다. 실제 기기 권한과 브라우저별 음성 전송 안내를 확인한다. 실운영 전 외부 제공 약관과 개인정보 안내를 점검한다.
- node tools/test-promotion-kit.js 및 node tools/test-kim.js 실행. 후자는 테스트 전용 @electric-sql/pglite 0.6.3 필요. 로컬 DB와 가상 공급자만 사용한다. node build-pages.js 이후 node tools/make-restore-public.js로 출력물을 다시 만든다. 운영 설정을 그대로 복사하지 않는다.
