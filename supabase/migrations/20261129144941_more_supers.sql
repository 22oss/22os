-- 총관리자를 더한다. 같은 사람의 계정이 둘이라 둘 다 준다(2026-11-29 결정).
-- 저장소가 공개이므로 이름 대신 이름의 SHA-256을 적는다. 찾은 계정이 정확히 둘이 아니면 아무것도 바꾸지 않는다.
-- 이 뒤로는 총관리자가 가맹주·계정 관리 화면에서 권한을 준다.
do $$
declare
  found uuid[];
begin
  select array_agg(id) into found
  from auth.users
  where encode(sha256(convert_to(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', ''), 'UTF8')), 'hex')
    = 'd25f9a1ab4c1acf1c390c5465ae29a91f119194078ac2addeb1cf45b15173821';
  if coalesce(array_length(found, 1), 0) <> 2 then
    raise exception '총관리자로 정할 계정이 둘이 아닙니다 (찾은 수: %)', coalesce(array_length(found, 1), 0);
  end if;
  insert into public.user_roles (user_id, role, business_ids)
  select unnest(found), 'super', '{}'
  on conflict (user_id) do update set role = 'super', business_ids = '{}';
end $$;
