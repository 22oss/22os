-- 총관리자가 가입한 계정의 명단을 보고 권한을 주고 뺀다.
-- auth.users는 앱에서 직접 읽을 수 없으므로, 부르는 사람이 총관리자인지 확인하는 함수를 거쳐서만 읽고 쓴다.

create function public.is_super() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'super');
$$;

-- 가입한 계정의 명단: 이름, 이메일, 가입한 날, 지금 권한
create function public.list_accounts()
returns table (id uuid, name text, email text, joined_at timestamptz, role text, business_ids text[])
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_super() then
    raise exception '총관리자만 볼 수 있습니다' using errcode = '42501';
  end if;
  return query
    select u.id,
      coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), nullif(u.raw_user_meta_data ->> 'name', ''), split_part(u.email, '@', 1), '이름 없음')::text,
      u.email::text,
      u.created_at,
      r.role,
      coalesce(r.business_ids, '{}')
    from auth.users u
    left join public.user_roles r on r.user_id = u.id
    order by u.created_at;
end $$;

-- 권한을 준다. new_role: 'super'(총관리자), 'owner'(사업주, 맡을 가게가 하나 이상 있어야 한다), 'member'(권한 없음, 손님).
-- 자기 권한은 바꾸지 못한다. 실수로 총관리자가 한 명도 남지 않는 일을 막는다.
create function public.set_account_role(target uuid, new_role text, new_business_ids text[] default '{}')
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_super() then
    raise exception '총관리자만 권한을 바꿀 수 있습니다' using errcode = '42501';
  end if;
  if target = (select auth.uid()) then
    raise exception '자기 권한은 바꿀 수 없습니다';
  end if;
  if not exists (select 1 from auth.users where id = target) then
    raise exception '계정을 찾을 수 없습니다';
  end if;

  if new_role = 'member' then
    delete from public.user_roles where user_id = target;
  elsif new_role = 'super' then
    insert into public.user_roles (user_id, role, business_ids) values (target, 'super', '{}')
    on conflict (user_id) do update set role = 'super', business_ids = '{}';
  elsif new_role = 'owner' then
    if coalesce(array_length(new_business_ids, 1), 0) = 0 then
      raise exception '사업주가 맡을 가게를 하나 이상 골라 주세요';
    end if;
    if exists (select 1 from unnest(new_business_ids) as b(id) where b.id not in (select id from public.businesses)) then
      raise exception '없는 가게가 들어 있습니다';
    end if;
    insert into public.user_roles (user_id, role, business_ids) values (target, 'owner', new_business_ids)
    on conflict (user_id) do update set role = 'owner', business_ids = excluded.business_ids;
  else
    raise exception '알 수 없는 권한입니다';
  end if;
end $$;

revoke all on function public.is_super() from public;
revoke all on function public.list_accounts() from public;
revoke all on function public.set_account_role(uuid, text, text[]) from public;
grant execute on function public.is_super() to authenticated;
grant execute on function public.list_accounts() to authenticated;
grant execute on function public.set_account_role(uuid, text, text[]) to authenticated;
