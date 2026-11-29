-- 로그인한 계정의 권한. 줄이 없는 계정은 일반회원(손님)이다.
-- super는 총관리자(플랫폼 전체), owner는 사업주(business_ids의 가게만)다.

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('super', 'owner')),
  -- 사업주가 관리하는 가게(businesses.id). 총관리자는 비워 둔다.
  business_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 자기 권한만 읽는다. 권한을 주고 빼는 일은 앱에서 하지 못하고 마이그레이션으로만 한다.
alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
create policy "read own role" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

-- 첫 총관리자를 정한다. 저장소가 공개라 이름을 그대로 적지 않고 이름의 SHA-256으로 계정을 찾는다.
-- 맞는 계정이 꼭 하나일 때만 권한을 주고, 없거나 여럿이면 아무것도 바꾸지 않고 멈춘다.
do $$
declare
  found uuid[];
begin
  select array_agg(id) into found
  from auth.users
  where encode(sha256(convert_to(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', ''), 'UTF8')), 'hex')
    = '8c5138c6377ff04416270f499fe78e16ec966e66900b4f028f6941079343829a';
  if coalesce(array_length(found, 1), 0) <> 1 then
    raise exception '총관리자로 정할 계정을 하나로 정하지 못했습니다 (찾은 수: %)', coalesce(array_length(found, 1), 0);
  end if;
  insert into public.user_roles (user_id, role) values (found[1], 'super');
end $$;
