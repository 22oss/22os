-- 손님 화면이 읽는 가게 정보: 가게, 자리(사람을 고르는 업종에서는 사람), 메뉴, 리뷰, 홍보 배너.
-- 지금은 누구나 읽기만 한다. 쓰기는 로그인을 붙일 때 정책과 함께 연다.
-- 예약(방문)과 요청, 자리의 지금 상태는 아직 여기에 없다.

create table public.businesses (
  id text primary key,
  name text not null,
  kind text not null check (kind in ('restaurant', 'beauty', 'realestate', 'pcbang', 'coworking', 'other')),
  area text not null default '',
  intro text not null default '',
  tags text[] not null default '{}',
  -- 예약을 받는 시각(시). open_hour부터 close_hour 전까지 30분 단위로 받는다.
  open_hour numeric(3, 1) not null default 11,
  close_hour numeric(3, 1) not null default 21,
  -- 배치도의 크기와 고정물(창, 입구, 계산대 등)
  floor jsonb not null default '{"w": 1480, "h": 800, "fixtures": []}',
  sort int not null default 0,
  created_at timestamptz not null default now(),
  check (open_hour >= 0 and close_hour <= 24 and open_hour < close_hour)
);

-- 자리 id와 메뉴 id는 가게 안에서만 겹치지 않는다
create table public.slots (
  business_id text not null references public.businesses on delete cascade,
  id text not null,
  name text not null,
  capacity int not null check (capacity > 0),
  note text,
  -- 배치도에서의 위치와 크기
  layout jsonb not null,
  sort int not null default 0,
  primary key (business_id, id)
);

create table public.menu_items (
  business_id text not null references public.businesses on delete cascade,
  id text not null,
  name text not null,
  -- 원 단위. 0이면 무료
  price int not null check (price >= 0),
  note text,
  -- 사람을 고르는 업종에서 이것을 하지 않는 사람(같은 가게의 slots.id). 비어 있으면 누구나 한다.
  except_slots text[] not null default '{}',
  sort int not null default 0,
  primary key (business_id, id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id text not null references public.businesses on delete cascade,
  name text not null,
  rating int not null check (rating between 1 and 5),
  text text not null,
  created_at timestamptz not null default now()
);
create index reviews_business_id on public.reviews (business_id);

create table public.banners (
  id bigint generated always as identity primary key,
  business_id text not null references public.businesses on delete cascade,
  title text not null,
  text text not null,
  sort int not null default 0
);
create index banners_business_id on public.banners (business_id);

-- 프로젝트 설정이 새 표를 자동으로 열어 주든 아니든 결과가 같도록, 모두 거둔 뒤 읽기만 준다
revoke all on public.businesses, public.slots, public.menu_items, public.reviews, public.banners from anon, authenticated;
grant select on public.businesses, public.slots, public.menu_items, public.reviews, public.banners to anon, authenticated;

alter table public.businesses enable row level security;
alter table public.slots enable row level security;
alter table public.menu_items enable row level security;
alter table public.reviews enable row level security;
alter table public.banners enable row level security;

create policy "read businesses" on public.businesses for select to anon, authenticated using (true);
create policy "read slots" on public.slots for select to anon, authenticated using (true);
create policy "read menu items" on public.menu_items for select to anon, authenticated using (true);
create policy "read reviews" on public.reviews for select to anon, authenticated using (true);
create policy "read banners" on public.banners for select to anon, authenticated using (true);
