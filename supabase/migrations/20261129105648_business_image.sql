-- 가게 표지 사진. image는 사이트 안의 경로(/images/…)이고, image_credit은 사진과 함께 보여 줄 출처다.
-- 사진이 없으면 지금처럼 업종 색 바탕에 이름 첫 두 글자를 쓴다.

alter table public.businesses add column image text, add column image_credit text;

update public.businesses set image = '/images/parrot-cafe.jpg', image_credit = 'www.magnific.com' where id = 'parrot';
