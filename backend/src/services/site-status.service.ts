import { logger } from '../config/logger.js';
import { fetchSiteSettings, saveMaintenance, type SiteSettingsRow } from '../repositories/site-settings.repository.js';

export interface MaintenanceStatus { maintenance: boolean; message: string; updatedAt: string | null }

const CACHE_MS = 10_000;
const OFF: MaintenanceStatus = { maintenance: false, message: '', updatedAt: null };

let known = OFF;
let checkedAt = -Infinity;
let reading: Promise<void> | null = null;
// 스위치를 바꾸기 전에 시작한 조회가 늦게 끝나 새 값을 덮지 않도록 구분한다.
let version = 0;

const toStatus = (row: SiteSettingsRow): MaintenanceStatus => ({ maintenance: row.maintenance, message: row.message, updatedAt: row.updated_at });

function remember(status: MaintenanceStatus) {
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

/** 약 10초 동안 기억한 점검 상태. 조회에 실패해도 던지지 않는다. */
export async function currentSiteStatus(): Promise<MaintenanceStatus> {
  if (Date.now() - checkedAt >= CACHE_MS) {
    reading ??= refresh().finally(() => { reading = null; });
    await reading;
  }
  return known;
}

/** 관리자 화면용. 기억한 값이 아니라 DB의 값을 읽고, 실패하면 오류를 알린다. */
export async function readMaintenance(): Promise<MaintenanceStatus> {
  const startedAt = version;
  const status = toStatus(await fetchSiteSettings());
  if (version === startedAt) remember(status);
  return status;
}

export async function changeMaintenance(adminId: string, maintenance: boolean, message: string): Promise<MaintenanceStatus> {
  const status = toStatus(await saveMaintenance(adminId, maintenance, message));
  remember(status);
  return status;
}

export function resetSiteStatusForTests() {
  known = OFF; checkedAt = -Infinity; reading = null; version += 1;
}
