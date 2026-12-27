import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import Button from '../../components/Button'
import StateNotice from '../../components/StateNotice'
import { useSiteLang } from '../../i18n/LanguageContext'
import { RequestError, requestErrorMessage } from '../../lib/requestError'
import NotFound from '../../pages/NotFound'
import { useAuth } from '../../store/AuthContext'
import { checkAdmin } from './adminApi'

type Access = { status: 'checking' } | { status: 'allowed' } | { status: 'denied' } | { status: 'failed'; message: string }

/**
 * 관리자 페이지. 팀만 쓰므로 문구는 한국어만 둔다.
 * 여기서 화면을 가리는 것은 안내일 뿐이고, 실제 차단은 서버의 /admin API가 한다.
 */
export default function AdminPage() {
  const { token, isAuthenticated, refreshUser } = useAuth()
  const { lang } = useSiteLang()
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

  return (
    <main id="main-content" tabIndex={-1} className="ui-recovery-page">
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">관리자</h1>
        <p className="mt-2 font-medium text-sub">관리자 계정으로 확인됐어요. 사용자, 결제, 이용 통계는 아직 준비 중이에요.</p>
      </section>
    </main>
  )
}
