import { AppError } from '../errors/app-error.js';
import { isAdminAccount } from '../middleware/admin.middleware.js';
import { fetchAiUsage, fetchUsageStats, listBlockedUsers, listPaymentsPage, listUsersPage, saveUserBlock, searchUsers } from '../repositories/admin.repository.js';
import { findUserById } from '../repositories/user.repository.js';
import type { AdminBlock, AdminPayment, AdminUser, AdminUserOption, AiUsage, UsageStats } from '../types/admin.js';
import { isBlocked } from '../utils/account-block.js';

const PAGE_SIZE = 20;
const SEARCH_LIMIT = 20;
const BLOCK_LIST_LIMIT = 100;

export async function getAdminOverview(days: number): Promise<UsageStats & { days: number }> {
  return { days, ...(await fetchUsageStats(days)) };
}

export async function getAdminUsers(page: number) {
  const { rows, total } = await listUsersPage(page, PAGE_SIZE);
  const users: AdminUser[] = rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    signupMethod: row.signup_method,
    plan: row.membership_plan,
    planExpiresAt: row.membership_expires_at,
    createdAt: row.created_at,
    deleting: Boolean(row.deleting_at),
    blocked: isBlocked(row),
    projectCount: (row.projects[0]?.count ?? 0) + (row.generation_projects[0]?.count ?? 0),
  }));
  return { page, pageSize: PAGE_SIZE, total, users };
}

export async function getAdminPayments(page: number) {
  const { rows, total } = await listPaymentsPage(page, PAGE_SIZE);
  const payments: AdminPayment[] = rows.map((row) => ({
    orderId: row.order_id,
    userId: row.user_id,
    userEmail: row.users?.email ?? null,
    plan: row.plan_id,
    amount: row.amount,
    status: row.status,
    method: row.method,
    approvedAt: row.approved_at,
    createdAt: row.created_at,
  }));
  return { page, pageSize: PAGE_SIZE, total, payments };
}

export async function findAdminUsers(query: string): Promise<{ users: AdminUserOption[] }> {
  const rows = await searchUsers(query, SEARCH_LIMIT);
  return {
    users: rows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      signupMethod: row.signup_method,
      activePlan: row.membership_expires_at && new Date(row.membership_expires_at).getTime() > Date.now() ? row.membership_plan : null,
      blocked: isBlocked(row),
      admin: isAdminAccount(row),
    })),
  };
}

export async function getAdminBlocks(): Promise<{ total: number; blocks: AdminBlock[] }> {
  const { rows, total } = await listBlockedUsers(BLOCK_LIST_LIMIT);
  return {
    total,
    blocks: rows.map((row) => ({ id: row.id, email: row.email, name: row.name, blockedAt: row.blocked_at, blockedUntil: row.blocked_until ?? null, reason: row.blocked_reason })),
  };
}

/** block이 null이면 해제. 관리자끼리 서로 막아 아무도 못 들어오는 일이 없도록 관리자 계정은 차단하지 않는다. */
export async function changeUserBlock(adminId: string, userId: string, block: { days: number | null; reason: string } | null) {
  const user = await findUserById(userId, 'auth');
  if (!user || user.deleting_at) throw new AppError('NOT_FOUND', undefined, '사용자를 찾을 수 없습니다.');
  if (block && isAdminAccount(user)) throw new AppError('USER_NOT_BLOCKABLE');
  const saved = await saveUserBlock(adminId, userId, block);
  if (!saved) throw new AppError('NOT_FOUND', undefined, '사용자를 찾을 수 없습니다.');
  return { id: userId, blocked: Boolean(saved.blocked_at), blockedUntil: saved.blocked_until };
}

export async function getAdminAiUsage(days: number | null): Promise<AiUsage> {
  return fetchAiUsage(days);
}
