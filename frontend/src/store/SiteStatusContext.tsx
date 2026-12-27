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
  /** all이면 점검 화면만 보여준다. */
  scope: 'features' | 'all'
  message: string
  isAdmin: boolean
  checkedAt: number
}
export type NoticeCategory = 'info' | 'update' | 'event' | 'caution'
export interface SiteNotice { version: number; text: string; category: NoticeCategory }

interface SiteStatusState {
  /** 이 로그인 상태로 아직 확인하지 못했으면 null. */
  status: SiteStatus | null
  /** 헤더 위 공지. 로그인과 상관없고, 확인하기 전에는 지난번에 받은 공지다. */
  notice: SiteNotice | null
  /** 사이트 전체를 닫았고 이 사람이 관리자로 확인되지 않았다. */
  closed: boolean
  check: (force?: boolean) => Promise<void>
}

const SiteStatusContext = createContext<SiteStatusState | null>(null)

// 다음 방문 때 배너 자리를 미리 잡아 화면이 밀리지 않게 한다. index.html의 인라인 스크립트가 같은 키를 읽는다.
const NOTICE_KEY = 'glocalizer:notice'

function toNotice(value: unknown): SiteNotice | null {
  const { version, text, category } = (value ?? {}) as Partial<SiteNotice>
  if (typeof version !== 'number' || typeof text !== 'string' || !text) return null
  return { version, text, category: category === 'info' || category === 'update' || category === 'event' ? category : 'caution' }
}

function loadNotice(): SiteNotice | null {
  try { return toNotice(JSON.parse(localStorage.getItem(NOTICE_KEY) ?? 'null')) } catch { return null }
}

function rememberNotice(notice: SiteNotice | null) {
  try {
    if (notice) localStorage.setItem(NOTICE_KEY, JSON.stringify(notice))
    else localStorage.removeItem(NOTICE_KEY)
  } catch { /* 저장이 막혀 있으면 다음 방문에서 다시 받는다 */ }
}

// 닫힌 사이트를 새로고침할 때 원래 화면이 먼저 보이지 않게, 이 브라우저가 마지막으로 닫힌 화면을 봤는지 기억한다.
// index.html의 인라인 스크립트가 같은 키를 읽어, 미리 만들어 둔 페이지도 React가 뜨기 전까지 가린다.
const CLOSED_KEY = 'glocalizer:closed'

function loadClosed(): SiteStatus | null {
  try {
    const message = localStorage.getItem(CLOSED_KEY)
    return message === null ? null : { maintenance: true, scope: 'all', message, isAdmin: false, checkedAt: 0 }
  } catch { return null }
}

function rememberClosed({ maintenance, scope, message, isAdmin }: Omit<SiteStatus, 'checkedAt'>) {
  try {
    if (maintenance && scope === 'all' && !isAdmin) localStorage.setItem(CLOSED_KEY, message)
    else localStorage.removeItem(CLOSED_KEY)
  } catch { /* 저장이 막혀 있으면 확인이 끝난 뒤에 가린다 */ }
}

async function fetchSiteStatus() {
  const response = await apiFetch(`${API_BASE_URL}/site-status`, {}, CHECK_TIMEOUT_MS)
  if (!response.ok) throw new Error('Site status unavailable')
  const body = await response.json() as { maintenance?: unknown; scope?: unknown; message?: unknown; notice?: unknown }
  return {
    maintenance: body.maintenance === true,
    scope: body.scope === 'all' ? 'all' as const : 'features' as const,
    message: typeof body.message === 'string' ? body.message : '',
    notice: toNotice(body.notice),
  }
}

/** 점검 여부와 공지를 화면에 알려준다. 안내용이고 실제 차단은 서버가 하므로, 확인에 실패하면 막지 않는다. */
export function SiteStatusProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [known, setKnown] = useState<{ token: string | null; status: SiteStatus } | null>(() => {
    const status = loadClosed()
    return status && { token, status }
  })
  const [notice, setNotice] = useState(loadNotice)
  // 기억해 둔 닫힘은 첫 확인까지만 믿는다. 확인에 실패하면 평소처럼 막지 않도록 여기에는 넣지 않는다.
  const latest = useRef<typeof known>(null)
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
        const { notice: nextNotice, ...site } = await fetchSiteStatus()
        if (sequence.current === current) {
          rememberNotice(nextNotice)
          setNotice(previous => (previous?.version === nextNotice?.version && previous?.text === nextNotice?.text && previous?.category === nextNotice?.category ? previous : nextNotice))
        }
        // 관리자인지는 점검 중일 때만 묻는다. 두 답을 함께 반영해 관리자에게 안내 화면이 스치지 않게 한다.
        const isAdmin = site.maintenance && token ? await checkAdmin(token, AbortSignal.timeout(CHECK_TIMEOUT_MS)).then(() => true, () => false) : false
        next = { ...site, isAdmin }
      } catch {
        // 점검 여부는 누구에게나 같으므로 마지막 값을 쓰고, 관리자 여부는 같은 로그인일 때만 이어 쓴다.
        const last = latest.current
        next = last ? { ...last.status, isAdmin: last.token === token && last.status.isAdmin } : { maintenance: false, scope: 'features', message: '', isAdmin: false }
      }
      if (sequence.current !== current) return // 더 새로운 확인이 시작됐다
      running.current = null
      latest.current = { token, status: { ...next, checkedAt: Date.now() } }
      rememberClosed(next)
      setKnown(latest.current)
    })()
    running.current = { token, promise }
    return promise
  }, [token])

  const maintenance = known?.status.maintenance ?? false
  useEffect(() => {
    void check()
    // 이미 점검 중인 것을 알면 거절될 때마다 다시 묻지 않는다. 전체 점검에서는 조회도 모두 거절되기 때문이다.
    const onBlocked = () => { void check(!latest.current?.status.maintenance) }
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

  const value = useMemo(() => {
    const status = known && known.token === token ? known.status : null
    // 로그인이 바뀌어 다시 확인하는 동안에도 닫힌 상태를 유지한다.
    return { status, notice, closed: Boolean(known?.status.maintenance && known.status.scope === 'all' && !status?.isAdmin), check }
  }, [known, token, notice, check])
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
