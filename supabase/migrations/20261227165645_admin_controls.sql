-- 관리자 기능 추가: 공지 배너, 점검 범위(기능만/전체), 사용자 차단, AI 사용량.
-- 백엔드보다 먼저 적용해야 한다. 새 백엔드는 로그인 확인마다 users.blocked_at을 읽는다.

alter table public.site_settings
  add column maintenance_scope text not null default 'features' check (maintenance_scope in ('features', 'all')),
  add column notice_enabled boolean not null default false,
  add column notice_text text not null default '' check (char_length(notice_text) <= 100),
  add column notice_version integer not null default 1, -- 문구가 바뀌거나 다시 켜지면 올라가, 닫았던 사람에게도 새로 보인다
  add column notice_updated_at timestamptz,
  add constraint site_settings_notice_has_text check (not notice_enabled or notice_text <> '');

-- 코드에 적혀 있던 공지를 그대로 옮긴다. 1번은 브라우저에 남아 있는 기존 "닫음" 값('1')과 같다.
update public.site_settings set notice_enabled = true, notice_text = '4개월 동안의 개발 기간이라 서비스가 불안정할 수 있어요.';

alter table public.users
  add column blocked_at timestamptz,
  add column blocked_until timestamptz, -- null이면 관리자가 해제할 때까지
  add column blocked_reason text check (char_length(blocked_reason) <= 200); -- 관리자만 본다
create index users_blocked_idx on public.users (blocked_at desc) where blocked_at is not null;

-- 범위까지 정하는 새 정의. p_scope에 기본값을 두면 인자 3개짜리 호출과 구분할 수 없으므로 두지 않는다.
-- 인자 3개짜리 함수는 배포가 끝날 때까지 이전 서버가 쓰므로 남겨 둔다.
create function public.set_site_maintenance(p_admin uuid, p_enabled boolean, p_message text, p_scope text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare result jsonb;
begin
  update site_settings set maintenance = p_enabled, message = p_message, maintenance_scope = p_scope, updated_at = now() where id
    returning to_jsonb(site_settings) into strict result;
  insert into admin_audit_log(admin_id, action, details)
    values (p_admin, 'maintenance', jsonb_build_object('enabled', p_enabled, 'message', p_message, 'scope', p_scope));
  return result;
end;
$$;

create function public.set_site_notice(p_admin uuid, p_enabled boolean, p_text text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare result jsonb;
begin
  update site_settings set
      notice_version = notice_version + case when p_enabled and (not notice_enabled or notice_text <> p_text) then 1 else 0 end,
      notice_enabled = p_enabled, notice_text = p_text, notice_updated_at = now()
    where id returning to_jsonb(site_settings) into strict result;
  insert into admin_audit_log(admin_id, action, details)
    values (p_admin, 'notice', jsonb_build_object('enabled', p_enabled, 'text', p_text));
  return result;
end;
$$;

-- 차단하거나 해제한다. 없는 계정이나 탈퇴 처리 중인 계정이면 null을 돌려주고 아무것도 바꾸지 않는다.
create function public.set_user_block(p_admin uuid, p_user uuid, p_blocked boolean, p_days integer, p_reason text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare result jsonb;
begin
  if p_blocked is null or (p_days is not null and p_days not in (1, 7, 30)) then raise exception 'INVALID_BLOCK'; end if;
  update users set
      blocked_at = case when p_blocked then now() end,
      blocked_until = case when p_blocked and p_days is not null then now() + make_interval(days => p_days) end,
      blocked_reason = case when p_blocked then nullif(p_reason, '') end
    where id = p_user and deleting_at is null
    returning jsonb_build_object('blocked_at', blocked_at, 'blocked_until', blocked_until) into result;
  if result is null then return null; end if;
  insert into admin_audit_log(admin_id, action, details) values (p_admin, case when p_blocked then 'block' else 'unblock' end,
    jsonb_build_object('user_id', p_user) || case when p_blocked then jsonb_build_object('days', p_days, 'reason', p_reason) else '{}' end);
  return result;
end;
$$;

-- 사용자별 AI 사용량. p_days가 null이면 전체 기간. 비용은 이미지 생성만 기록되어 있어 번역은 횟수만 센다.
-- 지운 프로젝트의 기록은 함께 사라지므로 실제보다 적을 수 있다.
create function public.admin_ai_usage(p_days integer) returns jsonb
language sql stable security invoker set search_path = public as $$
  with since as (
    select coalesce(((now() at time zone 'Asia/Seoul')::date - (p_days - 1))::timestamp at time zone 'Asia/Seoul', '-infinity'::timestamptz) as at
  ),
  images as (
    select p.owner_id as user_id, count(*) filter (where i.status = 'completed') as done, count(*) filter (where i.status = 'failed') as failed,
      coalesce(sum(i.cost_usd), 0) as cost, max(i.created_at) as last_at
    from generation_images i join generation_projects p on p.id = i.project_id
    where i.created_at >= (select at from since) group by 1
  ),
  localizations as (
    select p.owner_id as user_id, count(*) as done, max(j.created_at) as last_at
    from jobs j join projects p on p.id = j.project_id
    where j.status = 'completed' and p.owner_id is not null and j.created_at >= (select at from since) group by 1
  ),
  per_user as (
    select user_id, coalesce(i.done, 0) as images, coalesce(i.failed, 0) as failed, coalesce(i.cost, 0) as cost,
      coalesce(l.done, 0) as localizations, greatest(i.last_at, l.last_at) as last_at
    from images i full join localizations l using (user_id)
  )
  select jsonb_build_object(
    'totals', (select jsonb_build_object('users', count(*), 'images', coalesce(sum(images), 0), 'failedImages', coalesce(sum(failed), 0),
      'costUsd', coalesce(sum(cost), 0), 'localizations', coalesce(sum(localizations), 0)) from per_user),
    'users', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.user_id, 'name', u.name, 'email', u.email, 'images', t.images, 'failedImages', t.failed,
        'costUsd', t.cost, 'localizations', t.localizations, 'lastAt', t.last_at) order by t.cost desc, t.images desc, t.localizations desc, t.user_id)
      from (select * from per_user order by cost desc, images desc, localizations desc, user_id limit 50) t join users u on u.id = t.user_id
    ), '[]')
  );
$$;

revoke all on function public.set_site_maintenance(uuid, boolean, text, text), public.set_site_notice(uuid, boolean, text),
  public.set_user_block(uuid, uuid, boolean, integer, text), public.admin_ai_usage(integer) from public, anon, authenticated;
grant execute on function public.set_site_maintenance(uuid, boolean, text, text), public.set_site_notice(uuid, boolean, text),
  public.set_user_block(uuid, uuid, boolean, integer, text), public.admin_ai_usage(integer) to service_role;

-- 20261227160429의 정의를 그대로 옮기고 이번 항목만 더했다.
create or replace function public.backend_schema_ready() returns boolean language sql security invoker set search_path=public as $$
 select (select bool_and(exists(select 1 from information_schema.columns c where c.table_schema='public' and c.table_name=required.tab and c.column_name=required.col))
 from (values ('users','session_version'),('users','deleting_at'),('users','membership_plan'),('users','kakao_id'),('users','security_email_notifications'),('users','security_email_new_device'),('users','security_email_password_changed'),('users','security_email_sessions_revoked'),('projects','deleting_at'),('projects','persona'),('projects','share_token_hash'),('jobs','lease_token'),('jobs','asset_ids'),('jobs','initial_states'),('jobs','payload'),
 ('generation_images','lease_token'),('generation_images','heartbeat_at'),('generation_images','artifact_path'),('deletion_tasks','paths'),
 ('user_sessions','revoked_at'),('user_sessions','expires_at'),('user_known_devices','device_id'),('payments','status'),('payments','confirmation_started_at'),
 ('qa_reports','findings'),('analytics_events','client_event_id'),('analytics_events','stage_durations'),('site_settings','maintenance'),('site_settings','maintenance_scope'),('site_settings','notice_version'),('users','blocked_at'),('users','blocked_until'),('admin_audit_log','action')) required(tab,col))
 and (select bool_and(case when to_regprocedure(signature) is null then false else has_function_privilege(current_user,to_regprocedure(signature),'EXECUTE') end)
 from unnest(array['public.enqueue_localization_job(uuid,text[],jsonb)','public.claim_localization_job(text)','public.recover_localization_jobs(integer)',
 'public.mutate_localization_job(uuid,uuid,text,uuid,jsonb)','public.touch_localization_lease(uuid,uuid)','public.finish_localization_job(uuid,uuid,text,text,boolean)',
 'public.claim_generation_job(text)','public.touch_generation_lease(uuid,uuid)','public.recover_generation_jobs(integer)','public.mutate_generation_job(uuid,uuid,jsonb)',
 'public.reserve_deletion(text,uuid)','public.claim_deletion(uuid)','public.touch_deletion(uuid,uuid)','public.finish_deletion(uuid,uuid,text)','public.orphan_artifact_paths()','public.mark_orphan_artifacts(text[])',
 'public.claim_payment_confirmation(text,uuid,integer,text)','public.finalize_payment_and_membership(text,uuid,text,text,jsonb,timestamp with time zone)','public.fail_payment_confirmation(text,text,jsonb)','public.set_site_maintenance(uuid,boolean,text,text)','public.set_site_notice(uuid,boolean,text)','public.set_user_block(uuid,uuid,boolean,integer,text)']) signature);
$$;
