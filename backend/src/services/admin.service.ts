import { fetchUsageStats, listPaymentsPage, listUsersPage } from '../repositories/admin.repository.js';
import type { AdminPayment, AdminUser, UsageStats } from '../types/admin.js';

const PAGE_SIZE = 20;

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
