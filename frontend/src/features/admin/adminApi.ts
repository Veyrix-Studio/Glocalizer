import { apiFetch, RequestError, responseFailure } from '../../lib/requestError'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'

async function adminRequest<T>(path: string, token: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(`${API_BASE_URL}/admin${path}`, { headers: { Authorization: `Bearer ${token}` }, signal }, 30_000)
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
