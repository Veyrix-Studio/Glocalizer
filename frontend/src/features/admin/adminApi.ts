import { apiFetch, RequestError, responseFailure } from '../../lib/requestError'
import type { NoticeCategory } from '../../store/SiteStatusContext'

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
  blocked: boolean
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

export type MaintenanceScope = 'features' | 'all'
export interface Maintenance { maintenance: boolean; scope: MaintenanceScope; message: string; updatedAt: string | null }
export interface Notice { enabled: boolean; text: string; category: NoticeCategory; version: number; updatedAt: string | null }

/** 차단할 사용자를 고르는 목록의 한 줄. */
export interface UserOption {
  id: string
  email: string | null
  name: string | null
  signupMethod: string
  activePlan: string | null
  blocked: boolean
  admin: boolean
}

export interface Block { id: string; email: string | null; name: string | null; blockedAt: string; blockedUntil: string | null; reason: string | null }
export type BlockDays = 1 | 7 | 30 | null

export interface AiUsage {
  totals: { users: number; images: number; failedImages: number; costUsd: number; localizations: number }
  users: Array<{ id: string; name: string | null; email: string | null; images: number; failedImages: number; costUsd: number; localizations: number; lastAt: string }>
}

export interface Paged { page: number; pageSize: number; total: number }

async function adminRequest<T>(path: string, token: string, signal?: AbortSignal, body?: object, method = 'PUT'): Promise<T> {
  const response = await apiFetch(`${API_BASE_URL}/admin${path}`, {
    ...(body ? { method, body: JSON.stringify(body) } : {}),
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
export const saveMaintenance = (next: { maintenance: boolean; scope: MaintenanceScope; message: string }, token: string) =>
  adminRequest<Maintenance>('/maintenance', token, undefined, next)
export const fetchNotice = (_key: number, token: string, signal?: AbortSignal) =>
  adminRequest<Notice>('/notice', token, signal)
export const saveNotice = (next: { enabled: boolean; text: string; category: NoticeCategory }, token: string) =>
  adminRequest<Notice>('/notice', token, undefined, next)
/** 이메일이 주소와 서버 로그에 남지 않도록 검색어를 본문으로 보낸다. */
export const searchUsers = async (query: string, token: string, signal?: AbortSignal) =>
  (await adminRequest<{ users: UserOption[] }>('/users/search', token, signal, { query }, 'POST')).users
export const fetchBlocks = (_key: number, token: string, signal?: AbortSignal) =>
  adminRequest<{ total: number; blocks: Block[] }>('/blocks', token, signal)
export const blockUser = (userId: string, block: { days: BlockDays; reason: string }, token: string) =>
  adminRequest<unknown>(`/users/${userId}/block`, token, undefined, { blocked: true, ...block })
export const unblockUser = (userId: string, token: string) =>
  adminRequest<unknown>(`/users/${userId}/block`, token, undefined, { blocked: false })
/** days가 0이면 전체 기간. */
export const fetchAiUsage = (days: number, token: string, signal?: AbortSignal) =>
  adminRequest<AiUsage>(`/ai-usage${days ? `?days=${days}` : ''}`, token, signal)
