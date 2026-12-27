-- 이미 끝난 삭제와 이미 지운 파일을 끝없이 다시 지우던 것을 멈춘다.
-- 끊긴 작업이 뒤늦게 올린 파일을 지우려면 다시 훑는 과정 자체는 필요하므로, 횟수만 제한한다.

-- 삭제: 예약한 지 1시간이 지난 뒤의 성공을 마지막으로 본다. infinity는 정리 작업이 다시 집지 않는다는 뜻이다.
create or replace function public.finish_deletion(p_id uuid,p_lease uuid,p_error text default null) returns boolean language plpgsql security invoker set search_path=public as $$
declare t deletion_tasks;
begin
 select * into t from deletion_tasks where id=p_id and lease_token=p_lease and status='running' for update;
 if not found then return false;end if;
 if p_error is not null then
  update deletion_tasks set status='pending',error=left(p_error,1000),next_attempt_at=now()+least(300,30*power(2,least(t.attempts-1,4))) * interval '1 second' where id=p_id;return true;
 end if;
 if t.kind='account' then delete from users where id=t.target_id;
 elsif t.kind='project' then delete from projects where id=t.target_id;
 else delete from generation_projects where id=t.target_id;end if;
 -- Retain the manifest and sweep again to remove a late storage upload from an expired worker.
 -- 연동 로그인 계정은 여기 오기 전에 지워졌으므로 비워, 없는 계정을 다시 지우려 하지 않게 한다.
 update deletion_tasks set status='done',error=null,auth_user_id=null,
  next_attempt_at=case when created_at>now()-interval '1 hour' then now()+interval '5 minutes' else 'infinity' end where id=p_id;
 return true;
end $$;

-- 쓰지 않는 파일: 바로 한 번, 1시간 뒤에 한 번 지운다. 두 번째까지 지우면 removed_at이 infinity가 된다.
create or replace function public.orphan_artifact_paths() returns text[] language sql security invoker set search_path=public as $$
 select coalesce(array_agg(path),'{}') from (
  select path from (
   select a.path,a.removed_at,a.created_at from job_artifacts a join jobs j on j.id=a.job_id
   where (j.status<>'running' or j.lease_token is distinct from a.lease_token)
   and not exists(select 1 from assets s where s.cleaned_path=a.path)
   union all select artifact_path,artifact_removed_at,created_at from generation_images where status='failed' and artifact_path is not null and path is null
  ) all_candidates where removed_at is null or removed_at<=now()-interval '1 hour' order by removed_at nulls first,created_at,path limit 100
 ) candidates;
$$;
create or replace function public.mark_orphan_artifacts(p_paths text[]) returns void language plpgsql security invoker set search_path=public as $$
begin
 update job_artifacts set removed_at=case when removed_at is null then now() else 'infinity' end where path=any(p_paths);
 update generation_images set artifact_removed_at=case when artifact_removed_at is null then now() else 'infinity' end where artifact_path=any(p_paths) and status='failed' and path is null;
end $$;
