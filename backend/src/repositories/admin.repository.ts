import { supabase } from '../config/supabase.js';
import type { PaymentListRow } from './payment.repository.js';
import type { AiUsage, UsageStats } from '../types/admin.js';
import type { UserRow } from '../types/user.js';
import { unwrapList, unwrapNullableRow, unwrapRow } from '../utils/db-result.js';

// 비밀번호 해시·소셜 ID·결제 키를 읽지 않도록 필요한 컬럼만 적는다. '*'는 쓰지 않는다.
export const ADMIN_USER_COLUMNS = 'id, email, name, signup_method, membership_plan, membership_expires_at, created_at, deleting_at, blocked_at, blocked_until, projects(count), generation_projects(count)';
export const ADMIN_USER_OPTION_COLUMNS = 'id, email, name, signup_method, membership_plan, membership_expires_at, blocked_at, blocked_until';
export const ADMIN_BLOCK_COLUMNS = 'id, email, name, blocked_at, blocked_until, blocked_reason';
export const ADMIN_PAYMENT_COLUMNS = 'order_id, user_id, plan_id, amount, status, method, approved_at, created_at, users(email)';

type CountRelation = Array<{ count: number }>;
export type AdminUserRow = Pick<UserRow, 'id' | 'email' | 'name' | 'signup_method' | 'membership_plan' | 'membership_expires_at' | 'created_at' | 'deleting_at' | 'blocked_at' | 'blocked_until'>
  & { projects: CountRelation; generation_projects: CountRelation };
export type AdminUserOptionRow = Pick<UserRow, 'id' | 'email' | 'name' | 'signup_method' | 'membership_plan' | 'membership_expires_at' | 'blocked_at' | 'blocked_until'>;
export type AdminBlockRow = Pick<UserRow, 'id' | 'email' | 'name' | 'blocked_until'> & { blocked_at: string; blocked_reason: string | null };
export type AdminPaymentRow = Pick<PaymentListRow, 'order_id' | 'user_id' | 'plan_id' | 'amount' | 'status' | 'method' | 'approved_at' | 'created_at'>
  & { users: { email: string | null } | null };

interface Page<T> { rows: T[]; total: number }

async function readPage<T>(table: 'users' | 'payments', columns: string, page: number, pageSize: number, message: string): Promise<Page<T>> {
  const from = (page - 1) * pageSize;
  const result = await supabase
    .from(table)
    .select(columns, { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + pageSize - 1);
  // 마지막 쪽을 넘어간 요청(목록이 그사이 줄어든 경우)은 오류가 아니라 빈 쪽으로 본다.
  if ((result.error as { code?: string } | null)?.code === 'PGRST103') return { rows: [], total: result.count ?? 0 };
  return { rows: unwrapList(result as unknown as { data: T[] | null; error: { message: string } | null }, message), total: result.count ?? 0 };
}

export function listUsersPage(page: number, pageSize: number): Promise<Page<AdminUserRow>> {
  return readPage<AdminUserRow>('users', ADMIN_USER_COLUMNS, page, pageSize, '사용자 목록을 불러오지 못했습니다.');
}

export function listPaymentsPage(page: number, pageSize: number): Promise<Page<AdminPaymentRow>> {
  return readPage<AdminPaymentRow>('payments', ADMIN_PAYMENT_COLUMNS, page, pageSize, '결제 목록을 불러오지 못했습니다.');
}

export async function fetchUsageStats(days: number): Promise<UsageStats> {
  return unwrapRow<UsageStats>(await supabase.rpc('admin_usage_stats', { p_days: days }), '이용 현황을 불러오지 못했습니다.');
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** 이름이나 이메일 일부, 또는 ID 전체로 찾는다. 빈 검색어면 최근 가입자를 준다. 탈퇴 처리 중인 계정은 뺀다. */
export async function searchUsers(query: string, limit: number): Promise<AdminUserOptionRow[]> {
  const base = () => supabase.from('users').select(ADMIN_USER_OPTION_COLUMNS).is('deleting_at', null)
    .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit);
  // 검색어의 %, _가 와일드카드로 동작하지 않게 한다. or() 필터는 쉼표·괄호로 조건이 바뀔 수 있어 쓰지 않는다.
  const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;
  const requests = !query ? [base()] : UUID.test(query) ? [base().eq('id', query)] : [base().ilike('name', pattern), base().ilike('email', pattern)];
  const rows = (await Promise.all(requests)).flatMap(result => unwrapList<AdminUserOptionRow>(result, '사용자를 찾지 못했습니다.'));
  return [...new Map(rows.map(row => [row.id, row])).values()].slice(0, limit);
}

/** 지금 차단 중인 사용자. 기간이 지난 차단은 빠진다. */
export async function listBlockedUsers(limit: number): Promise<Page<AdminBlockRow>> {
  const result = await supabase.from('users').select(ADMIN_BLOCK_COLUMNS, { count: 'exact' }).not('blocked_at', 'is', null)
    .or(`blocked_until.is.null,blocked_until.gt.${new Date().toISOString()}`)
    .order('blocked_at', { ascending: false }).limit(limit);
  return { rows: unwrapList<AdminBlockRow>(result, '차단 목록을 불러오지 못했습니다.'), total: result.count ?? 0 };
}

/** 차단·해제하고 관리자 기록을 함께 남긴다. 없거나 탈퇴 처리 중인 계정이면 null. */
export async function saveUserBlock(adminId: string, userId: string, block: { days: number | null; reason: string } | null): Promise<{ blocked_at: string | null; blocked_until: string | null } | null> {
  return unwrapNullableRow(
    await supabase.rpc('set_user_block', { p_admin: adminId, p_user: userId, p_blocked: block !== null, p_days: block?.days ?? null, p_reason: block?.reason ?? null }),
    '차단 상태를 저장하지 못했습니다.',
  );
}

export async function fetchAiUsage(days: number | null): Promise<AiUsage> {
  return unwrapRow<AiUsage>(await supabase.rpc('admin_ai_usage', { p_days: days }), 'AI 사용량을 불러오지 못했습니다.');
}
