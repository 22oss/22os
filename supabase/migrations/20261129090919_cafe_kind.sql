-- 업종에 카페를 더한다. 앵무새 카페는 음식점이 아니라 카페다.
-- 손님 화면에서는 음식점과 카페가 F&B 카테고리로 묶인다(묶음은 아직 앱 안에 있다).

alter table public.businesses drop constraint businesses_kind_check;
alter table public.businesses add constraint businesses_kind_check
  check (kind in ('restaurant', 'cafe', 'beauty', 'realestate', 'pcbang', 'coworking', 'other'));

update public.businesses set kind = 'cafe' where id = 'parrot';
