import { apiFetch, RequestError, responseFailure } from '../../lib/requestError'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'

interface UsageCounts { localizations: number; downloads: number; paidCount: number; paidAmount: number }
export interface DailyUsage extends UsageCounts { date: string; signups: number }
export interface Overview { days: number; totals: UsageCounts & { users: number }; daily: DailyUsage[] }

export interface AdminUser {
  id: string
  email: string | null
  name: string | null
  signupMethod: string
  plan: string | null
  planExpiresAt: string | null
  createdAt: string
  deleting: boolean
  projectCount: number
}

export interface AdminPayment {
  orderId: string
  userId: string
  userEmail: string | null
  plan: string
  amount: number
  status: string
  method: string | null
  approvedAt: string | null
  createdAt: string
}

export interface Maintenance { maintenance: boolean; message: string; updatedAt: string | null }

export interface Paged { page: number; pageSize: number; total: number }

async function adminRequest<T>(path: string, token: string, signal?: AbortSignal, body?: object): Promise<T> {
  const response = await apiFetch(`${API_BASE_URL}/admin${path}`, {
    ...(body ? { method: 'PUT', body: JSON.stringify(body) } : {}),
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    signal,
  }, 30_000)
  if (!response.ok) {
    const error = await responseFailure(response, '관리자 정보를 불러오지 못했어요.')
    throw new RequestError(error.message, error.status, error.code, error.retryAfterSeconds)
  }
  return response.json() as Promise<T>
}

/** 관리자가 아니면 서버가 404로 답한다. */
export async function checkAdmin(token: string, signal?: AbortSignal): Promise<void> {
  await adminRequest<{ admin: true }>('/me', token, signal)
}

export const fetchOverview = (days: number, token: string, signal?: AbortSignal) =>
  adminRequest<Overview>(`/overview?days=${days}`, token, signal)
export const fetchUsers = (page: number, token: string, signal?: AbortSignal) =>
  adminRequest<Paged & { users: AdminUser[] }>(`/users?page=${page}`, token, signal)
export const fetchPayments = (page: number, token: string, signal?: AbortSignal) =>
  adminRequest<Paged & { payments: AdminPayment[] }>(`/payments?page=${page}`, token, signal)
export const fetchMaintenance = (_key: number, token: string, signal?: AbortSignal) =>
  adminRequest<Maintenance>('/maintenance', token, signal)
export const saveMaintenance = (next: { maintenance: boolean; message: string }, token: string) =>
  adminRequest<Maintenance>('/maintenance', token, undefined, next)
