-- 오늘 리뷰 분석을 몇 번 했는지 읽기만 한다. 모델을 고를 때 먼저 읽고, 분석이 끝난 뒤에 count_insight_call()로 올린다.
-- 그래야 키가 없거나 모델 호출이 실패한 시도는 세지 않는다.

create function public.insight_calls_today() returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select count from public.insight_calls where day = (now() at time zone 'Asia/Seoul')::date), 0);
$$;

revoke all on function public.insight_calls_today() from public;
grant execute on function public.insight_calls_today() to anon, authenticated;
