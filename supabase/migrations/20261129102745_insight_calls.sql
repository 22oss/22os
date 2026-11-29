-- 리뷰 분석(AI)을 하루에 몇 번 했는지 센다. 하루 20번까지는 정밀한 모델, 그 뒤로는 값싼 모델을 쓰기 위해서다.
-- 날짜는 한국 시간 기준이다.

create table public.insight_calls (
  day date primary key,
  count int not null default 0
);

-- 표는 아무에게도 열지 않는다. 아래 함수로만 센다.
alter table public.insight_calls enable row level security;
revoke all on public.insight_calls from anon, authenticated;

-- 오늘의 횟수를 하나 올리고 올린 뒤의 값을 돌려준다.
-- 로그인이 없어 누구나 부를 수 있다. 일부러 많이 불러도 일어나는 일은 그날 값싼 모델로 넘어가는 것뿐이다.
create function public.count_insight_call() returns int
language sql
security definer
set search_path = ''
as $$
  insert into public.insight_calls (day, count)
  values ((now() at time zone 'Asia/Seoul')::date, 1)
  on conflict (day) do update set count = public.insight_calls.count + 1
  returning count;
$$;

revoke all on function public.count_insight_call() from public;
grant execute on function public.count_insight_call() to anon, authenticated;
