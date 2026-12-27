import { supabase } from '../config/supabase.js';
import type { PaymentListRow } from './payment.repository.js';
import type { UsageStats } from '../types/admin.js';
import type { UserRow } from '../types/user.js';
import { unwrapList, unwrapRow } from '../utils/db-result.js';

// 비밀번호 해시·소셜 ID·결제 키를 읽지 않도록 필요한 컬럼만 적는다. '*'는 쓰지 않는다.
export const ADMIN_USER_COLUMNS = 'id, email, name, signup_method, membership_plan, membership_expires_at, created_at, deleting_at, projects(count), generation_projects(count)';
export const ADMIN_PAYMENT_COLUMNS = 'order_id, user_id, plan_id, amount, status, method, approved_at, created_at, users(email)';

type CountRelation = Array<{ count: number }>;
export type AdminUserRow = Pick<UserRow, 'id' | 'email' | 'name' | 'signup_method' | 'membership_plan' | 'membership_expires_at' | 'created_at' | 'deleting_at'>
  & { projects: CountRelation; generation_projects: CountRelation };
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
