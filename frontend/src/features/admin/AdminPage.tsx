import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/Button'
import StateNotice from '../../components/StateNotice'
import { useSiteLang } from '../../i18n/LanguageContext'
import { RequestError, requestErrorMessage } from '../../lib/requestError'
import NotFound from '../../pages/NotFound'
import { useAuth } from '../../store/AuthContext'
import { checkAdmin } from './adminApi'
import AiUsageTab from './AiUsageTab'
import BlocksTab from './BlocksTab'
import MaintenanceTab from './MaintenanceTab'
import NoticeTab from './NoticeTab'
import OverviewTab from './OverviewTab'
import PaymentsTab from './PaymentsTab'
import UsersTab from './UsersTab'
import './admin.css'

const TABS = [
  { id: 'overview', label: '현황', Content: OverviewTab },
  { id: 'users', label: '사용자', Content: UsersTab },
  { id: 'blocks', label: '차단', Content: BlocksTab },
  { id: 'payments', label: '결제', Content: PaymentsTab },
  { id: 'ai-usage', label: 'AI 사용량', Content: AiUsageTab },
  { id: 'notice', label: '공지', Content: NoticeTab },
  { id: 'maintenance', label: '점검 모드', Content: MaintenanceTab },
]

type Access = { status: 'checking' } | { status: 'allowed' } | { status: 'denied' } | { status: 'failed'; message: string }

/**
 * 관리자 페이지. 팀만 쓰므로 문구는 한국어만 둔다.
 * 여기서 화면을 가리는 것은 안내일 뿐이고, 실제 차단은 서버의 /admin API가 한다.
 */
export default function AdminPage() {
  const { token, isAuthenticated, refreshUser } = useAuth()
  const { lang } = useSiteLang()
  const [searchParams] = useSearchParams()
  const [access, setAccess] = useState<Access>({ status: 'checking' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    setAccess({ status: 'checking' })
    checkAdmin(token, controller.signal).then(
      () => { if (!controller.signal.aborted) setAccess({ status: 'allowed' }) },
      async (error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof RequestError && error.status === 404) return setAccess({ status: 'denied' })
        // 만료된 로그인이면 refreshUser가 세션을 지우고, 아래에서 로그인 화면으로 보낸다.
        if (error instanceof RequestError && error.status === 401) await refreshUser()
        if (!controller.signal.aborted) setAccess({ status: 'failed', message: requestErrorMessage(error, lang, '관리자 정보를 불러오지 못했어요.') })
      },
    )
    return () => controller.abort()
  }, [token, attempt, lang, refreshUser])

  if (!isAuthenticated) return <Navigate to="/login?next=/admin" replace />
  if (access.status === 'denied') return <NotFound />
  if (access.status === 'checking') return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">확인하고 있어요.</main>
  if (access.status === 'failed') {
    return (
      <main id="main-content" tabIndex={-1} className="ui-recovery-page">
        <StateNotice error action={<Button size="sm" variant="outline" onClick={() => setAttempt(value => value + 1)}>다시 시도</Button>}>{access.message}</StateNotice>
      </main>
    )
  }

  const requested = searchParams.get('tab')
  const current = TABS.find(tab => tab.id === requested) ?? TABS[0]
  return (
    <main id="main-content" tabIndex={-1} className="layout-app adm-page">
      <h1>관리자</h1>
      <nav className="adm-tabs" aria-label="관리자 메뉴">
        {TABS.map(tab => <Link key={tab.id} to={`/admin?tab=${tab.id}`} aria-current={tab === current ? 'page' : undefined}>{tab.label}</Link>)}
      </nav>
      <current.Content />
    </main>
  )
}
