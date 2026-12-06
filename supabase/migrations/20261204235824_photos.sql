-- 메뉴 사진과 리뷰 사진, 그리고 그 둘을 저장하기 위한 쓰기 권한.
-- 1) 메뉴: 그 가게의 사업주와 총관리자가 올리고, 고치고, 내린다. 사진은 menu_items.photo에 저장소 경로로 적는다.
-- 2) 리뷰: 로그인한 손님이 자기 계정으로 쓰고, 자기 것을 지운다. 총관리자도 지울 수 있다(사업주는 지우지 못한다).
-- 3) 사진 저장소(photos 버킷): 누구나 볼 수 있고, 쓰기는 경로로 나눠 막는다.
--    menu/<가게 id>/…  그 가게를 맡은 사업주와 총관리자
--    review/<계정 id>/… 그 계정 본인 (지우기는 총관리자도)

-- 지금 로그인한 계정이 그 가게를 다룰 수 있는가 (총관리자, 또는 그 가게를 맡은 사업주)
create function public.can_manage(target text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and (role = 'super' or (role = 'owner' and target = any (business_ids)))
  );
$$;
revoke all on function public.can_manage(text) from public;
grant execute on function public.can_manage(text) to authenticated;

-- 경로가 모두 그 폴더 안에 있는가. 비어 있으면 참이다.
create function public.all_under(paths text[], prefix text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(bool_and(starts_with(p, prefix)), true) from unnest(paths) as p;
$$;

-- 메뉴 --------------------------------------------------------------------------------

alter table public.menu_items
  add column photo text check (photo is null or starts_with(photo, 'menu/' || business_id || '/'));

grant insert, update, delete on public.menu_items to authenticated;
create policy "managers add menu items" on public.menu_items for insert to authenticated
  with check (public.can_manage(business_id));
create policy "managers change menu items" on public.menu_items for update to authenticated
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
create policy "managers remove menu items" on public.menu_items for delete to authenticated
  using (public.can_manage(business_id));

-- 리뷰 --------------------------------------------------------------------------------

-- 계정이 지워져도 리뷰는 남기고 쓴 사람만 비운다. 예시 리뷰는 쓴 사람이 없다.
alter table public.reviews
  add column user_id uuid default auth.uid() references auth.users (id) on delete set null,
  add column photos text[] not null default '{}' check (cardinality(photos) <= 3);
create index reviews_user_id on public.reviews (user_id);

-- 쓴 사람(user_id), 시각, id는 손님이 정하지 못하게 이 칸들만 쓰게 한다
grant insert (business_id, name, rating, text, photos) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
create policy "members write own reviews" on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and char_length(btrim(name)) between 1 and 20
    and char_length(btrim(text)) between 5 and 300
    and public.all_under(photos, 'review/' || (select auth.uid())::text || '/')
  );
create policy "members and supers remove reviews" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_super());

-- 사진 저장소 --------------------------------------------------------------------------

-- 화면에서 1280px 안쪽의 JPEG로 줄여 올린다. 그래도 큰 파일과 다른 형식은 저장소가 받지 않는다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "photos: managers upload menu photos" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'menu'
    and public.can_manage((storage.foldername(name))[2])
  );
create policy "photos: members upload own review photos" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'review'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
-- 지우는 사람만 그 파일을 목록으로 읽을 수 있다(저장소가 지우기 전에 읽는다). 사진을 보는 데는 이 규칙이 필요 없다(공개 주소).
create function public.can_remove_photo(path text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select case (storage.foldername(path))[1]
    when 'menu' then public.can_manage((storage.foldername(path))[2])
    when 'review' then (storage.foldername(path))[2] = (select auth.uid())::text or public.is_super()
    else false
  end;
$$;
revoke all on function public.can_remove_photo(text) from public;
grant execute on function public.can_remove_photo(text) to authenticated;

create policy "photos: removers read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.can_remove_photo(name));
create policy "photos: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.can_remove_photo(name));
