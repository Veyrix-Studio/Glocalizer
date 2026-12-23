import { supabase } from '../config/supabase.js';
import { unwrapList, unwrapVoid } from '../utils/db-result.js';

export type DownloadKind = 'single' | 'zip';

export interface DownloadStats {
  total: number;
  byKind: Record<string, number>;
}

export async function insertDownloadEvent(projectId: string, kind: DownloadKind, languageCode: string | null): Promise<void> {
  const result = await supabase.from('download_events').insert({ project_id: projectId, kind, language_code: languageCode });
  unwrapVoid(result, '다운로드 완료 기록에 실패했습니다.');
}

export async function countDownloadEvents(): Promise<DownloadStats> {
  const result = await supabase.from('download_events').select('kind');
  const rows = unwrapList<{ kind: string }>(result, '다운로드 완주 횟수 조회에 실패했습니다.');

  const byKind: Record<string, number> = {};
  for (const row of rows) byKind[row.kind] = (byKind[row.kind] ?? 0) + 1;

  return { total: rows.length, byKind };
}

/** 마이페이지 통계용. 프로젝트가 없으면 쿼리를 보내지 않고 0을 돌려준다. */
export async function countDownloadEventsByProjectIds(projectIds: string[]): Promise<number> {
  if (projectIds.length === 0) return 0;
  const result = await supabase.from('download_events').select('id').in('project_id', projectIds);
  return unwrapList<{ id: string }>(result, '다운로드 수를 불러오지 못했습니다.').length;
}
