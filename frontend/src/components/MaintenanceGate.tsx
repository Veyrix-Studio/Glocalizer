import { Activity, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSiteLang } from '../i18n/LanguageContext'
import { maintenanceCopy } from '../i18n/maintenance'
import { useAuth } from '../store/AuthContext'
import { pollWhileVisible, STATUS_FRESH_MS, useSiteStatus } from '../store/SiteStatusContext'
import { AppErrorBoundary } from './AppErrorBoundary'
import Button from './Button'
import LanguageSelect from './LanguageSelect'
import Logo from './Logo'

/**
 * 작업 화면에 들어올 때 점검 중이면 안내를 보여준다.
 * 이미 들어온 사람은 점검이 시작돼도 내보내지 않는다. 저장하지 않은 작업이 사라지지 않게 하기 위해서다.
 * 라우트마다 key를 다르게 줘야 다른 화면으로 옮길 때 새로 판단한다.
 */
export default function MaintenanceGate({ children }: { children: ReactNode }) {
  const { status, check } = useSiteStatus()
  const [enteredAt] = useState(() => Date.now())
  const [admitted, setAdmitted] = useState(false)
  const locked = Boolean(status?.maintenance && !status.isAdmin)

  useEffect(() => {
    void check()
    return pollWhileVisible(check)
  }, [check])

  // 오래된 "점검 아님"으로 들여보내지 않도록, 들어온 시점에 유효한 확인 결과가 있을 때만 확정한다.
  if (!admitted && status && !locked && status.checkedAt >= enteredAt - STATUS_FRESH_MS) setAdmitted(true)

  return locked && !admitted ? <MaintenanceNotice message={status?.message ?? ''} /> : children
}

// 사이트를 닫아도 여는 화면: 관리자가 로그인해 점검을 끄는 길, 이미 낸 결제의 결과, 늘 공개해야 하는 약관과 개인정보 처리방침.
const OPEN_WHEN_CLOSED = /^\/(?:login|admin|auth\/\w+\/callback|payment\/\w+|terms|privacy)\/?$/

/** 사이트 전체를 닫으면 헤더까지 가리고 점검 화면만 보여준다. 보던 화면은 숨겨 두었다가 점검이 끝나면 그대로 다시 연다. */
export function ClosedSite({ children }: { children: ReactNode }) {
  const { closed, status } = useSiteStatus()
  const { pathname } = useLocation()
  const hidden = closed && !OPEN_WHEN_CLOSED.test(pathname)
  useLayoutEffect(() => { document.documentElement.removeAttribute('data-site-closed') }, [])
  return (
    <>
      {hidden && (
        <div className="site-closed">
          <div className="layout-wide site-closed-bar"><Logo /><LanguageSelect /></div>
          <MaintenanceNotice closed message={status?.message ?? ''} />
        </div>
      )}
      {/* 숨긴 화면이 불러오기에 실패해도 점검 화면이 오류 화면으로 바뀌지 않게 따로 감싼다. */}
      <Activity mode={hidden ? 'hidden' : 'visible'}><AppErrorBoundary>{children}</AppErrorBoundary></Activity>
    </>
  )
}

function MaintenanceNotice({ message, closed = false }: { message: string; closed?: boolean }) {
  const { lang } = useSiteLang()
  const { isAuthenticated } = useAuth()
  const { check } = useSiteStatus()
  const [checking, setChecking] = useState(false)
  const copy = maintenanceCopy[lang]
  const recheck = async () => {
    setChecking(true)
    await check(true)
    setChecking(false)
  }

  return (
    <main id="main-content" tabIndex={-1} className="ui-recovery-page">
      <section>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{copy.title}</h1>
        <p className="mt-3 break-keep text-balance text-sub">{closed ? copy.closedDescription : copy.description}</p>
        {message && <p className="mt-5 whitespace-pre-line break-words rounded-panel border border-line bg-card p-4 text-ink">{message}</p>}
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button disabled={checking} onClick={() => { void recheck() }}>{checking ? copy.checking : copy.recheck}</Button>
          {!closed && isAuthenticated && <Link to="/archive" className="inline-flex min-h-11 items-center font-bold underline">{copy.archive}</Link>}
          {/* '/'는 로그인한 사람을 대시보드로 보내 이 화면으로 되돌아오므로 쓰지 않는다. */}
          {!closed && <Link to="/landing" className="inline-flex min-h-11 items-center font-bold underline">{copy.intro}</Link>}
        </div>
      </section>
    </main>
  )
}
