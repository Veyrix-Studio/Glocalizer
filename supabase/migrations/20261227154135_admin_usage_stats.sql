-- 관리자 페이지(/admin) 이용 현황 집계. 날짜는 한국 시간 기준이고, 작업·다운로드는 팀원(internal)·데모(demo)를 뺀 실사용자(external)만 센다.
-- jobs/download_events는 만료 프로젝트와 함께 지워져 과거 수치가 줄어들므로 analytics_events로 센다.
-- 이 함수가 없어도 관리자 현황 화면만 실패하고 서비스는 정상이라 backend_schema_ready()에는 넣지 않는다.
create or replace function public.admin_usage_stats(p_days integer) returns jsonb
language sql stable security invoker set search_path = public as $$
  with days as (
    select generate_series(today - (p_days - 1), today, interval '1 day')::date as day
    from (select (now() at time zone 'Asia/Seoul')::date as today) t
  ),
  since as (select min(day)::timestamp at time zone 'Asia/Seoul' as at from days),
  signups as (
    select (created_at at time zone 'Asia/Seoul')::date as day, count(*) as n
    from users where created_at >= (select at from since) group by 1
  ),
  events as (
    select (occurred_at at time zone 'Asia/Seoul')::date as day,
      count(*) filter (where event_name = 'localization_completed') as localizations,
      count(*) filter (where event_name = 'export_succeeded') as downloads
    from analytics_events
    where experiment_group = 'external' and event_name in ('localization_completed', 'export_succeeded') and occurred_at >= (select at from since)
    group by 1
  ),
  paid as (
    select (approved_at at time zone 'Asia/Seoul')::date as day, count(*) as n, sum(amount) as amount
    from payments where status = 'done' and approved_at >= (select at from since) group by 1
  )
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'users', (select count(*) from users),
      'localizations', (select count(*) from analytics_events where experiment_group = 'external' and event_name = 'localization_completed'),
      'downloads', (select count(*) from analytics_events where experiment_group = 'external' and event_name = 'export_succeeded'),
      'paidCount', (select count(*) from payments where status = 'done'),
      'paidAmount', (select coalesce(sum(amount), 0) from payments where status = 'done')
    ),
    'daily', (
      select jsonb_agg(jsonb_build_object(
        'date', to_char(d.day, 'YYYY-MM-DD'),
        'signups', coalesce(s.n, 0),
        'localizations', coalesce(e.localizations, 0),
        'downloads', coalesce(e.downloads, 0),
        'paidCount', coalesce(p.n, 0),
        'paidAmount', coalesce(p.amount, 0)
      ) order by d.day)
      from days d left join signups s using (day) left join events e using (day) left join paid p using (day)
    )
  );
$$;

revoke all on function public.admin_usage_stats(integer) from public, anon, authenticated;
grant execute on function public.admin_usage_stats(integer) to service_role;
