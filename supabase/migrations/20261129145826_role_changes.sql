-- 권한을 바꾼 이력. user_roles가 바뀔 때마다 트리거가 한 줄씩 남긴다.
-- 화면에서 바꾼 것뿐 아니라 마이그레이션이나 대시보드에서 직접 바꾼 것도 남는다(그때는 바꾼 사람이 비어 있다).
-- 계정이 지워져도 이력은 읽을 수 있도록 이름과 이메일을 그때의 값으로 적어 둔다.

create table public.role_changes (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  -- 바꾼 사람. 로그인한 사람 없이 DB에서 직접 바꿨으면 비어 있다.
  actor_id uuid,
  actor_name text,
  target_id uuid not null,
  target_name text not null,
  target_email text not null default '',
  -- 'member'는 권한이 없는 상태(user_roles에 줄이 없음)다
  old_role text not null,
  new_role text not null,
  old_business_ids text[] not null default '{}',
  new_business_ids text[] not null default '{}'
);

-- 앱에서는 읽지도 쓰지도 못한다. 총관리자가 아래 함수로만 읽는다.
alter table public.role_changes enable row level security;
revoke all on public.role_changes from anon, authenticated;

create function public.account_label(account uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), nullif(raw_user_meta_data ->> 'name', ''), split_part(email, '@', 1), '이름 없음')::text
  from auth.users where id = account;
$$;

create function public.log_role_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  target uuid;
begin
  if tg_op = 'UPDATE' and new.role = old.role and new.business_ids = old.business_ids then
    return null;
  end if;
  target := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  insert into public.role_changes (actor_id, actor_name, target_id, target_name, target_email, old_role, new_role, old_business_ids, new_business_ids)
  values (
    actor,
    public.account_label(actor),
    target,
    coalesce(public.account_label(target), '지워진 계정'),
    coalesce((select email::text from auth.users where id = target), ''),
    case when tg_op = 'INSERT' then 'member' else old.role end,
    case when tg_op = 'DELETE' then 'member' else new.role end,
    case when tg_op = 'INSERT' then '{}'::text[] else old.business_ids end,
    case when tg_op = 'DELETE' then '{}'::text[] else new.business_ids end
  );
  return null;
end $$;

create trigger log_role_change after insert or update or delete on public.user_roles
for each row execute function public.log_role_change();

-- 이력을 두기 전에 준 권한도 준 시각 그대로 옮겨 둔다
insert into public.role_changes (changed_at, target_id, target_name, target_email, old_role, new_role, new_business_ids)
select r.created_at, r.user_id, coalesce(public.account_label(r.user_id), '지워진 계정'), coalesce(u.email::text, ''), 'member', r.role, r.business_ids
from public.user_roles r left join auth.users u on u.id = r.user_id
order by r.created_at;

-- 최근 이력 300건 (총관리자)
create function public.list_role_changes()
returns table (id bigint, changed_at timestamptz, actor_name text, target_name text, target_email text, old_role text, new_role text, old_business_ids text[], new_business_ids text[])
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_super() then
    raise exception '총관리자만 볼 수 있습니다' using errcode = '42501';
  end if;
  return query
    select c.id, c.changed_at, c.actor_name, c.target_name, c.target_email, c.old_role, c.new_role, c.old_business_ids, c.new_business_ids
    from public.role_changes c
    order by c.changed_at desc, c.id desc
    limit 300;
end $$;

revoke all on function public.account_label(uuid) from public;
revoke all on function public.log_role_change() from public;
revoke all on function public.list_role_changes() from public;
grant execute on function public.list_role_changes() to authenticated;
