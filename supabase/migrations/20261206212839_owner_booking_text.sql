-- 사장님이 관리자 화면의 "예약 안내" 탭에서 자기 가게의 예약 문구를 고친다.
-- 고칠 수 있는 칸은 자리·메뉴 단계 이름, 일정 단계 안내문, 예약 전 약속 넷뿐이고,
-- 그 가게를 맡은 사업주와 총관리자만 고친다(can_manage).

-- 약속 하나하나가 비어 있지 않고 너무 길지 않은가. 비어 있는 목록은 참이다.
create function public.all_short(items text[], max_len int) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(bool_and(char_length(i) between 1 and max_len), true) from unnest(items) as i;
$$;

alter table public.businesses
  add constraint businesses_agree_items_short check (public.all_short(agree_items, 80));

grant update (slot_label, menu_label, schedule_notice, agree_items) on public.businesses to authenticated;
create policy "managers change booking texts" on public.businesses for update to authenticated
  using (public.can_manage(id)) with check (public.can_manage(id));
