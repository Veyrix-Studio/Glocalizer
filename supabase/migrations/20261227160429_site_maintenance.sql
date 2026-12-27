-- 점검 모드. 관리자 화면의 스위치 하나로 서비스 기능(업로드·번역·편집·결제)을 잠그고, 누가 언제 바꿨는지 남긴다.
create table public.site_settings (
  id boolean primary key default true check (id), -- 항상 한 행만 둔다
  maintenance boolean not null default false,
  message text not null default '' check (char_length(message) <= 200),
  updated_at timestamptz not null default now()
);
insert into public.site_settings default values;

-- admin_id에 외래 키를 걸지 않는다. 관리자가 탈퇴해도 기록은 남아야 하고, 기록 때문에 탈퇴가 막혀도 안 된다.
create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid not null,
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on public.site_settings, public.admin_audit_log from public, anon, authenticated;
grant select, update on public.site_settings to service_role;
grant select, insert on public.admin_audit_log to service_role;

-- 설정 변경과 기록을 한 트랜잭션으로 묶어, 기록 없이 바뀌는 일이 없게 한다.
create or replace function public.set_site_maintenance(p_admin uuid, p_enabled boolean, p_message text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare result jsonb;
begin
  update site_settings set maintenance = p_enabled, message = p_message, updated_at = now() where id
    returning jsonb_build_object('maintenance', maintenance, 'message', message, 'updated_at', updated_at) into strict result;
  insert into admin_audit_log(admin_id, action, details)
    values (p_admin, 'maintenance', jsonb_build_object('enabled', p_enabled, 'message', p_message));
  return result;
end;
$$;
revoke all on function public.set_site_maintenance(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.set_site_maintenance(uuid, boolean, text) to service_role;

-- 20261223010000의 정의를 그대로 옮기고 점검 모드 항목만 더했다.
create or replace function public.backend_schema_ready() returns boolean language sql security invoker set search_path=public as $$
 select (select bool_and(exists(select 1 from information_schema.columns c where c.table_schema='public' and c.table_name=required.tab and c.column_name=required.col))
 from (values ('users','session_version'),('users','deleting_at'),('users','membership_plan'),('users','kakao_id'),('users','security_email_notifications'),('users','security_email_new_device'),('users','security_email_password_changed'),('users','security_email_sessions_revoked'),('projects','deleting_at'),('projects','persona'),('projects','share_token_hash'),('jobs','lease_token'),('jobs','asset_ids'),('jobs','initial_states'),('jobs','payload'),
 ('generation_images','lease_token'),('generation_images','heartbeat_at'),('generation_images','artifact_path'),('deletion_tasks','paths'),
 ('user_sessions','revoked_at'),('user_sessions','expires_at'),('user_known_devices','device_id'),('payments','status'),('payments','confirmation_started_at'),
 ('qa_reports','findings'),('analytics_events','client_event_id'),('analytics_events','stage_durations'),('site_settings','maintenance'),('admin_audit_log','action')) required(tab,col))
 and (select bool_and(case when to_regprocedure(signature) is null then false else has_function_privilege(current_user,to_regprocedure(signature),'EXECUTE') end)
 from unnest(array['public.enqueue_localization_job(uuid,text[],jsonb)','public.claim_localization_job(text)','public.recover_localization_jobs(integer)',
 'public.mutate_localization_job(uuid,uuid,text,uuid,jsonb)','public.touch_localization_lease(uuid,uuid)','public.finish_localization_job(uuid,uuid,text,text,boolean)',
 'public.claim_generation_job(text)','public.touch_generation_lease(uuid,uuid)','public.recover_generation_jobs(integer)','public.mutate_generation_job(uuid,uuid,jsonb)',
 'public.reserve_deletion(text,uuid)','public.claim_deletion(uuid)','public.touch_deletion(uuid,uuid)','public.finish_deletion(uuid,uuid,text)','public.orphan_artifact_paths()','public.mark_orphan_artifacts(text[])',
 'public.claim_payment_confirmation(text,uuid,integer,text)','public.finalize_payment_and_membership(text,uuid,text,text,jsonb,timestamp with time zone)','public.fail_payment_confirmation(text,text,jsonb)','public.set_site_maintenance(uuid,boolean,text)']) signature);
$$;
