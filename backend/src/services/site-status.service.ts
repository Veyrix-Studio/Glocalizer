import { logger } from '../config/logger.js';
import { fetchSiteSettings, saveMaintenance, saveNotice, type MaintenanceScope, type NoticeCategory, type SiteSettingsRow } from '../repositories/site-settings.repository.js';

export interface SiteStatus {
  maintenance: boolean;
  scope: MaintenanceScope;
  message: string;
  updatedAt: string | null;
  notice: { enabled: boolean; text: string; category: NoticeCategory; version: number; updatedAt: string | null };
}

const CACHE_MS = 10_000;
const OFF: SiteStatus = { maintenance: false, scope: 'features', message: '', updatedAt: null, notice: { enabled: false, text: '', category: 'caution', version: 0, updatedAt: null } };

let known = OFF;
let checkedAt = -Infinity;
let reading: Promise<void> | null = null;
// 스위치를 바꾸기 전에 시작한 조회가 늦게 끝나 새 값을 덮지 않도록 구분한다.
let version = 0;

const toStatus = (row: SiteSettingsRow): SiteStatus => ({
  maintenance: row.maintenance,
  scope: row.maintenance_scope,
  message: row.message,
  updatedAt: row.updated_at,
  notice: { enabled: row.notice_enabled, text: row.notice_text, category: row.notice_category, version: row.notice_version, updatedAt: row.notice_updated_at },
});

function remember(status: SiteStatus) {
  version += 1;
  known = status;
  checkedAt = Date.now();
}

async function refresh() {
  const startedAt = version;
  try {
    const status = toStatus(await fetchSiteSettings());
    if (version === startedAt) remember(status);
  } catch (err) {
    // 마지막으로 읽은 값을 유지한다. 한 번도 못 읽었으면 꺼짐으로 보고, 다음 조회까지 똑같이 기다린다.
    if (version === startedAt) checkedAt = Date.now();
    logger.warn({ err }, 'Site settings read failed; keeping the last known value');
  }
}

/** 약 10초 동안 기억한 사이트 상태. 조회에 실패해도 던지지 않는다. */
export async function currentSiteStatus(): Promise<SiteStatus> {
  if (Date.now() - checkedAt >= CACHE_MS) {
    reading ??= refresh().finally(() => { reading = null; });
    await reading;
  }
  return known;
}

/** 관리자 화면용. 기억한 값이 아니라 DB의 값을 읽고, 실패하면 오류를 알린다. */
export async function readSiteStatus(): Promise<SiteStatus> {
  const startedAt = version;
  const status = toStatus(await fetchSiteSettings());
  if (version === startedAt) remember(status);
  return status;
}

export async function changeMaintenance(adminId: string, next: Parameters<typeof saveMaintenance>[1]): Promise<SiteStatus> {
  const status = toStatus(await saveMaintenance(adminId, next));
  remember(status);
  return status;
}

export async function changeNotice(adminId: string, next: Parameters<typeof saveNotice>[1]): Promise<SiteStatus> {
  const status = toStatus(await saveNotice(adminId, next));
  remember(status);
  return status;
}

export function resetSiteStatusForTests() {
  known = OFF; checkedAt = -Infinity; reading = null; version += 1;
}
