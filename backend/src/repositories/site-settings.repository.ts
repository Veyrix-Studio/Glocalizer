import { supabase } from '../config/supabase.js';
import { unwrapRow } from '../utils/db-result.js';

export interface SiteSettingsRow { maintenance: boolean; message: string; updated_at: string }

// 모든 쓰기 요청이 이 조회를 기다릴 수 있으므로 DB가 멈춰도 오래 붙잡지 않는다.
const READ_TIMEOUT_MS = 3000;

export async function fetchSiteSettings(): Promise<SiteSettingsRow> {
  const query = supabase.from('site_settings').select('maintenance, message, updated_at').eq('id', true)
    .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS)).single();
  return unwrapRow<SiteSettingsRow>(await query, '점검 설정을 불러오지 못했습니다.');
}

/** 설정을 바꾸고 관리자 기록을 함께 남긴다. */
export async function saveMaintenance(adminId: string, maintenance: boolean, message: string): Promise<SiteSettingsRow> {
  return unwrapRow<SiteSettingsRow>(
    await supabase.rpc('set_site_maintenance', { p_admin: adminId, p_enabled: maintenance, p_message: message }),
    '점검 설정을 저장하지 못했습니다.',
  );
}
