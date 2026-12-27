import { supabase } from '../config/supabase.js';
import { unwrapRow } from '../utils/db-result.js';

/** features: 업로드·번역·편집·결제만 막는다. all: 점검 화면만 보이고 조회까지 막는다. */
export type MaintenanceScope = 'features' | 'all';

export const NOTICE_CATEGORIES = ['info', 'update', 'event', 'caution'] as const;
export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number];

export interface SiteSettingsRow {
  maintenance: boolean;
  maintenance_scope: MaintenanceScope;
  message: string;
  updated_at: string;
  notice_enabled: boolean;
  notice_text: string;
  notice_category: NoticeCategory;
  notice_version: number;
  notice_updated_at: string | null;
}

// 모든 요청이 이 조회를 기다릴 수 있으므로 DB가 멈춰도 오래 붙잡지 않는다.
const READ_TIMEOUT_MS = 3000;

export async function fetchSiteSettings(): Promise<SiteSettingsRow> {
  const query = supabase.from('site_settings')
    .select('maintenance, maintenance_scope, message, updated_at, notice_enabled, notice_text, notice_category, notice_version, notice_updated_at').eq('id', true)
    .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS)).single();
  return unwrapRow<SiteSettingsRow>(await query, '사이트 설정을 불러오지 못했습니다.');
}

/** 설정을 바꾸고 관리자 기록을 함께 남긴다. */
export async function saveMaintenance(adminId: string, next: { maintenance: boolean; message: string; scope: MaintenanceScope }): Promise<SiteSettingsRow> {
  return unwrapRow<SiteSettingsRow>(
    await supabase.rpc('set_site_maintenance', { p_admin: adminId, p_enabled: next.maintenance, p_message: next.message, p_scope: next.scope }),
    '점검 설정을 저장하지 못했습니다.',
  );
}

export async function saveNotice(adminId: string, next: { enabled: boolean; text: string; category: NoticeCategory }): Promise<SiteSettingsRow> {
  return unwrapRow<SiteSettingsRow>(
    await supabase.rpc('set_site_notice', { p_admin: adminId, p_enabled: next.enabled, p_text: next.text, p_category: next.category }),
    '공지를 저장하지 못했습니다.',
  );
}
