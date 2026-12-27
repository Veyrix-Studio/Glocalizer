import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { checkAdmin } from '../features/admin/adminApi'
import { apiFetch, MAINTENANCE_EVENT } from '../lib/requestError'
import { useAuth } from './AuthContext'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'
/** 이보다 새로 확인한 상태는 다시 묻지 않는다. 서버도 약 10초 동안 같은 값을 준다. */
export const STATUS_FRESH_MS = 10_000
export const STATUS_POLL_MS = 60_000
const CHECK_TIMEOUT_MS = 5000

export interface SiteStatus {
  maintenance: boolean
  message: string
  isAdmin: boolean
  checkedAt: number
}

interface SiteStatusState {
  /** 이 로그인 상태로 아직 확인하지 못했으면 null. */
  status: SiteStatus | null
  check: (force?: boolean) => Promise<void>
}

const SiteStatusContext = createContext<SiteStatusState | null>(null)

async function fetchSiteStatus(): Promise<{ maintenance: boolean; message: string }> {
  const response = await apiFetch(`${API_BASE_URL}/site-status`, {}, CHECK_TIMEOUT_MS)
  if (!response.ok) throw new Error('Site status unavailable')
  const body = await response.json() as { maintenance?: unknown; message?: unknown }
  return { maintenance: body.maintenance === true, message: typeof body.message === 'string' ? body.message : '' }
}

/** 점검 여부를 화면에 알려준다. 안내용이고 실제 차단은 서버가 하므로, 확인에 실패하면 막지 않는다. */
export function SiteStatusProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [known, setKnown] = useState<{ token: string | null; status: SiteStatus } | null>(null)
  const latest = useRef(known)
  const running = useRef<{ token: string | null; promise: Promise<void> } | null>(null)
  const sequence = useRef(0)

  const check = useCallback(async (force = false) => {
    if (!force) {
      if (running.current?.token === token) return running.current.promise
      if (latest.current?.token === token && Date.now() - latest.current.status.checkedAt < STATUS_FRESH_MS) return
    }
    const current = ++sequence.current
    const promise = (async () => {
      let next: Omit<SiteStatus, 'checkedAt'>
      try {
        const site = await fetchSiteStatus()
        // 관리자인지는 점검 중일 때만 묻는다. 두 답을 함께 반영해 관리자에게 안내 화면이 스치지 않게 한다.
        const isAdmin = site.maintenance && token ? await checkAdmin(token, AbortSignal.timeout(CHECK_TIMEOUT_MS)).then(() => true, () => false) : false
        next = { ...site, isAdmin }
      } catch {
        const last = latest.current?.token === token ? latest.current?.status : undefined
        next = last ?? { maintenance: false, message: '', isAdmin: false }
      }
      if (sequence.current !== current) return // 더 새로운 확인이 시작됐다
      running.current = null
      latest.current = { token, status: { ...next, checkedAt: Date.now() } }
      setKnown(latest.current)
    })()
    running.current = { token, promise }
    return promise
  }, [token])

  const maintenance = known?.status.maintenance ?? false
  useEffect(() => {
    void check()
    const onBlocked = () => { void check(true) }
    const onVisible = () => { if (document.visibilityState === 'visible') void check() }
    window.addEventListener(MAINTENANCE_EVENT, onBlocked)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener(MAINTENANCE_EVENT, onBlocked)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [check])

  // 점검이 끝나면 안내가 스스로 사라지게 한다.
  useEffect(() => {
    if (!maintenance) return
    return pollWhileVisible(check)
  }, [maintenance, check])

  const value = useMemo(() => ({ status: known && known.token === token ? known.status : null, check }), [known, token, check])
  return <SiteStatusContext.Provider value={value}>{children}</SiteStatusContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- shared by the provider and the page gate
export function pollWhileVisible(check: () => Promise<void>): () => void {
  const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void check() }, STATUS_POLL_MS)
  return () => window.clearInterval(timer)
}

// oxlint-disable-next-line react/only-export-components -- hook lives beside its provider
export function useSiteStatus(): SiteStatusState {
  const value = useContext(SiteStatusContext)
  if (!value) throw new Error('useSiteStatus must be used within SiteStatusProvider')
  return value
}
