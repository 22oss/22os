-- 홈 화면을 맞출 조건 중심으로 바꾸며 예시 데이터를 다듬는다 (2026-12-12 기획 요청).
-- 앵무새 카페의 임시 실사 사진(사진 위 출처 표시 포함)을 빼고 기본 표지(업종 아이콘 + 대표 조건)를 쓴다.
update public.businesses set image = null, image_credit = null where id = 'parrot';

-- 가게 태그: 메뉴·업종 단어 대신 예약할 때 맞추는 조건
update public.businesses set tags = array['새장 옆 자리', '체험 미리 선택'] where id = 'parrot';
update public.businesses set tags = array['단체석', '메뉴 미리 주문'] where id = '22bunsik';
update public.businesses set tags = array['두피 상담', '헤어·네일 함께'] where id = 'atelier22';
update public.businesses set tags = array['1인 바 좌석', '점심 예약'] where id = 'ongi';
update public.businesses set tags = array['단체석', '주차'] where id = 'hwaro';
update public.businesses set tags = array['긴 상담'] where id = 'gyeol';
update public.businesses set tags = array['임장 동행', '전월세 상담'] where id = 'maeul';
update public.businesses set tags = array['팀룸', '커플석'] where id = 'playzone';
update public.businesses set tags = array['미팅룸', '조용함'] where id = 'workroom';

-- 예시 카드 4장: 줄이 바뀌어도 어색하지 않게 짧게
update public.banners set title = '앵무새와 쉬어 가세요', text = '새장 옆 자리와 먹이 체험을 미리' where business_id = 'parrot';
update public.banners set title = '연말 모임은 자리부터', text = '여덟 명까지 한 테이블' where business_id = 'hwaro';
update public.banners set title = '처음이면 두피 진단부터', text = '고민을 미리 적어 두세요' where business_id = 'atelier22';
update public.banners set title = '회의 전에 미팅룸부터', text = '네 명 방, 여덟 명 방' where business_id = 'workroom';
