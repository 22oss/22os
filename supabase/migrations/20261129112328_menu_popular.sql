-- 메뉴의 인기 표시와 판매량.
-- popular는 사업주가 직접 켠 "인기" 표시이고, sold는 지금까지 팔린 수량이다. 손님 화면의 "인기 1위~3위"는 sold가 많은 순서로 붙는다.

alter table public.menu_items
  add column popular boolean not null default false,
  add column sold int not null default 0 check (sold >= 0);

-- 예시 가게의 예시 숫자다. 실제 판매량이 아니다 (src/domain/sample.ts와 같은 값).
update public.menu_items as m
set sold = v.sold, popular = v.popular
from (values
  ('parrot', 'm1', 140, false),
  ('parrot', 'm2', 88, false),
  ('parrot', 'm3', 52, false),
  ('parrot', 'm4', 117, true),
  ('22bunsik', 'm1', 182, false),
  ('22bunsik', 'm2', 96, false),
  ('22bunsik', 'm3', 61, false),
  ('22bunsik', 'm4', 38, false),
  ('atelier22', 'm1', 74, false),
  ('atelier22', 'm2', 41, false),
  ('atelier22', 'm3', 29, false),
  ('ongi', 'm1', 120, false),
  ('ongi', 'm2', 64, false),
  ('ongi', 'm3', 57, false),
  ('hwaro', 'm1', 210, false),
  ('hwaro', 'm2', 45, false),
  ('hwaro', 'm3', 80, true),
  ('gyeol', 'm1', 95, false),
  ('gyeol', 'm2', 33, false),
  ('gyeol', 'm3', 48, false),
  ('maeul', 'm1', 26, false),
  ('maeul', 'm2', 9, false),
  ('playzone', 'm1', 160, false),
  ('playzone', 'm2', 72, false),
  ('playzone', 'm3', 54, false),
  ('workroom', 'm1', 44, false),
  ('workroom', 'm2', 61, false),
  ('workroom', 'm3', 18, false)
) as v(business_id, id, sold, popular)
where m.business_id = v.business_id and m.id = v.id;
