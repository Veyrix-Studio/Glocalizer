-- 공지 종류. 백엔드보다 먼저 적용해야 한다. 새 백엔드는 사이트 설정을 읽을 때 이 컬럼도 읽는다.
-- 기본값 caution은 지금까지의 모습(노란 배너)이라, 이미 올라간 공지는 그대로 보인다.
alter table public.site_settings
  add column notice_category text not null default 'caution' check (notice_category in ('info', 'update', 'event', 'caution'));

-- 종류까지 정하는 새 정의. 인자 3개짜리 함수는 배포가 끝날 때까지 이전 서버가 쓰므로 남겨 둔다.
-- 종류만 바꾸면 이미 닫은 사람에게 다시 띄우지 않는다.
create function public.set_site_notice(p_admin uuid, p_enabled boolean, p_text text, p_category text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare result jsonb;
begin
  update site_settings set
      notice_version = notice_version + case when p_enabled and (not notice_enabled or notice_text <> p_text) then 1 else 0 end,
      notice_enabled = p_enabled, notice_text = p_text, notice_category = p_category, notice_updated_at = now()
    where id returning to_jsonb(site_settings) into strict result;
  insert into admin_audit_log(admin_id, action, details)
    values (p_admin, 'notice', jsonb_build_object('enabled', p_enabled, 'text', p_text, 'category', p_category));
  return result;
end;
$$;
revoke all on function public.set_site_notice(uuid, boolean, text, text) from public, anon, authenticated;
grant execute on function public.set_site_notice(uuid, boolean, text, text) to service_role;
