-- 가게 상세의 선택 조건판과 사전 요청 칩.
-- site_rule: 가게가 지키는 현장 기준 한 줄(예: 90분 동안 자리 유지). 가게 상세 "선택 항목" 탭 맨 위에 보인다.
-- ask_chips: 손님이 예약자 단계에서 골라 가게에 미리 전하는 요청 칩(5개까지, 하나는 15자까지).
-- 별점과 리뷰(reviews.rating)는 화면에서만 숨기고 그대로 둔다.

alter table public.businesses
  add column site_rule text check (char_length(site_rule) <= 40),
  add column ask_chips text[] not null default '{}' check (cardinality(ask_chips) <= 5 and public.all_short(ask_chips, 15));

update public.businesses as b set site_rule = v.site_rule, ask_chips = v.ask_chips
from (values
  ('parrot', '케어 시간 안내 · 강한 향수 자제', array['교감존 거리감', '먹이 체험 함께', '아이 동반']),
  ('22bunsik', '90분 동안 자리 유지', array['안쪽 자리', '조용히 식사', '아이 의자']),
  ('atelier22', '상담 포함 소요 시간 안내', array['두피 민감', '조용히 진행', '네일 함께']),
  ('ongi', '90분 동안 자리 유지', array['혼자 식사', '바 좌석', '조용히 식사']),
  ('hwaro', '90분 동안 자리 유지', array['한 테이블로', '주차 필요', '아이 의자']),
  ('gyeol', '상담 포함 소요 시간 안내', array['조용히 진행', '대화 편하게', '상담 먼저']),
  ('maeul', '계약 강요 없음 · 볼 범위 사전 확정', array['핵심만 짧게', '주차 가능 매물', '반려동물 가능']),
  ('playzone', '120분 동안 자리 유지', array['팀석 붙은 자리', '조용한 구역', '흡연실 먼 자리']),
  ('workroom', '120분 동안 자리 유지', array['통화 눈치 없음', '조용한 자리', '콘센트 가까이'])
) as v(id, site_rule, ask_chips)
where b.id = v.id;

-- 마을공인중개사: 방문 목적에 매매 상담을 더한다(전월세 담당인 김 소장은 하지 않음)
insert into public.menu_items (business_id, id, name, price, note, except_slots, sort) values
  ('maeul', 'm3', '매매 상담', 0, null, array['s1'], 2)
on conflict do nothing;
update public.menu_items set sort = 3 where business_id = 'maeul' and id = 'm2';

-- 플레이존: 이용 시간과 주변기기를 먹거리보다 위에 둔다
insert into public.menu_items (business_id, id, name, price, note, except_slots, sort) values
  ('playzone', 'm4', '1시간 이용', 1500, null, '{}', 1),
  ('playzone', 'm5', '헤드셋 대여', 1000, null, '{}', 3)
on conflict do nothing;
update public.menu_items as m set sort = v.sort
from (values ('m1', 2), ('m2', 4), ('m3', 5)) as v(id, sort)
where m.business_id = 'playzone' and m.id = v.id;

-- 워크룸 22: 공간 유형(1인석/미팅룸)과 통화 가능 여부를 자리에, 모니터·젠더 대여를 이용권에 둔다
update public.slots as s set name = v.name, note = v.note
from (values
  ('s1', '1인석 1', '창가 · 통화는 미팅룸에서'),
  ('s2', '1인석 2', '창가 · 통화는 미팅룸에서'),
  ('s3', '미팅룸 A', '통화 가능'),
  ('s4', '미팅룸 B', '통화 가능')
) as v(id, name, note)
where s.business_id = 'workroom' and s.id = v.id;
update public.menu_items set name = '1인석 1일권' where business_id = 'workroom' and id = 'm1';
insert into public.menu_items (business_id, id, name, price, note, except_slots, sort) values
  ('workroom', 'm4', '모니터 대여', 5000, null, '{}', 4),
  ('workroom', 'm5', '젠더 대여', 0, 'HDMI·USB-C', '{}', 5)
on conflict do nothing;
