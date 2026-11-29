-- 예시 가게 하나를 더한다: 앵무새 카페. 실제 업체의 데이터가 아니다 (src/domain/sample.ts와 같은 내용).
-- sort가 0이라 가게 목록과 배너의 맨 앞에 온다.

insert into public.businesses (id, name, kind, area, intro, tags, open_hour, close_hour, floor, sort) values
  ('parrot', '앵무새 카페', 'restaurant', '연남', '앵무새와 함께 쉬어 가는 카페. 먹이 주기 체험은 예약할 때 골라 두세요', array['카페', '앵무새', '체험'], 11, 20, '{"w":1480,"h":800,"fixtures":[]}'::jsonb, 0);

insert into public.slots (business_id, id, name, capacity, note, layout, sort) values
  ('parrot', 's1', '창가 1', 2, null, '{"x":60,"y":80,"w":260,"h":150}'::jsonb, 1),
  ('parrot', 's2', '창가 2', 2, null, '{"x":400,"y":80,"w":260,"h":150}'::jsonb, 2),
  ('parrot', 's3', '큰 테이블', 4, null, '{"x":740,"y":80,"w":260,"h":150}'::jsonb, 3),
  ('parrot', 's4', '새장 옆', 4, '앵무새가 가까이 옵니다', '{"x":1080,"y":80,"w":260,"h":150}'::jsonb, 4);

insert into public.menu_items (business_id, id, name, price, note, except_slots, sort) values
  ('parrot', 'm1', '아메리카노', 4500, null, '{}', 1),
  ('parrot', 'm2', '카페라테', 5000, null, '{}', 2),
  ('parrot', 'm3', '당근 케이크', 6500, null, '{}', 3),
  ('parrot', 'm4', '앵무새 먹이 주기 체험', 3000, '해바라기씨 한 컵', '{}', 4);

insert into public.reviews (business_id, name, rating, text, created_at) values
  ('parrot', '서준', 5, '예약해 둔 새장 옆 자리에 앉았더니 앵무새가 어깨에 올라왔어요.', now() - interval '1 days'),
  ('parrot', '채원', 5, '먹이 주기 체험을 미리 골라 두니 도착하자마자 준비해 주셨습니다.', now() - interval '4 days'),
  ('parrot', '이안', 5, '아이와 갔는데 직원분이 새를 다루는 법을 차근차근 알려 주셨어요.', now() - interval '9 days');

insert into public.banners (business_id, title, text, sort) values
  ('parrot', '앵무새와 함께 쉬어 가세요', '새장 옆 자리와 먹이 주기 체험을 예약으로', 0);
