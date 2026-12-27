-- 배포 중처럼 서버 두 대가 같은 파일 목록을 받으면, 두 번째 기록이 곧바로 infinity를 남겨 1시간 뒤의 재확인이 사라졌다.
-- 첫 기록 후 1시간이 지난 것만 infinity로 바꾸고, 그 전에 온 중복 기록은 무시한다.
create or replace function public.mark_orphan_artifacts(p_paths text[]) returns void language plpgsql security invoker set search_path=public as $$
begin
 update job_artifacts set removed_at=case when removed_at is null then now() else 'infinity' end
  where path=any(p_paths) and (removed_at is null or removed_at<=now()-interval '1 hour');
 update generation_images set artifact_removed_at=case when artifact_removed_at is null then now() else 'infinity' end
  where artifact_path=any(p_paths) and status='failed' and path is null and (artifact_removed_at is null or artifact_removed_at<=now()-interval '1 hour');
end $$;
