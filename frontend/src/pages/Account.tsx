import { CreditCard, LockKeyhole, Settings2, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import PlanPanel from '../components/account/PlanPanel'
import PreferencesPanel from '../components/account/PreferencesPanel'
import PrivacyPanel from '../components/account/PrivacyPanel'
import ProfilePanel from '../components/account/ProfilePanel'
import SecurityPanel from '../components/account/SecurityPanel'
import SessionNotice from '../components/SessionNotice'
import { accountCopy } from '../i18n/account'
import { experienceCopy } from '../i18n/experience'
import { useSiteLang } from '../i18n/LanguageContext'
import { useAuth } from '../store/AuthContext'

// 왼쪽 목록의 순서. 주소의 #security 같은 이름이기도 하다.
const ACCOUNT_GROUPS = ['profile', 'plan', 'security', 'preferences', 'privacy'] as const
type AccountGroup = (typeof ACCOUNT_GROUPS)[number]
const GROUP_ICONS = { profile: UserRound, plan: CreditCard, security: LockKeyhole, preferences: Settings2, privacy: ShieldCheck }

/** 주소에 맞는 묶음. 본문 바로가기(#main-content)처럼 묶음이 아닌 주소면 null이라 보던 묶음을 그대로 둔다. */
function groupFromHash(hash: string): AccountGroup | null {
  if (!hash) return 'profile'
  return ACCOUNT_GROUPS.find(id => id === hash.slice(1)) ?? null
}

export default function Account() {
  const { user, isAuthenticated, checkingSession, refreshUser } = useAuth()
  const { lang } = useSiteLang()
  const tAccount = accountCopy(lang)
  const enteredAuthenticated = useRef(isAuthenticated)
  const { hash } = useLocation()
  const hashGroup = groupFromHash(hash)
  const [shownGroup, setShownGroup] = useState<AccountGroup>(hashGroup ?? 'profile')
  if (hashGroup && hashGroup !== shownGroup) setShownGroup(hashGroup)
  const navRef = useRef<HTMLElement>(null)
  const openedGroup = useRef(shownGroup)

  useEffect(() => {
    if (isAuthenticated) void refreshUser()
  }, [isAuthenticated, refreshUser])

  // 묶음을 바꾸면 새 묶음의 처음부터 보여 준다. 처음 열 때는 브라우저가 정한 위치를 건드리지 않는다.
  useEffect(() => {
    if (openedGroup.current === shownGroup) return
    openedGroup.current = shownGroup
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [shownGroup])

  // 좁은 화면의 가로 목록에서 고른 묶음이 화면 밖에 있으면 보이는 곳으로 옮긴다.
  const pageReady = Boolean(isAuthenticated && user)
  useEffect(() => {
    const nav = navRef.current
    const current = nav?.querySelector<HTMLElement>('[aria-current]')
    if (nav && current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2
  }, [shownGroup, pageReady])

  if (checkingSession && !user) return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">{experienceCopy[lang].loading}</main>
  if (!isAuthenticated || !user) return <Navigate to={enteredAuthenticated.current ? '/' : `/login?next=/account${encodeURIComponent(hash)}`} replace />

  const groupLabels: Record<AccountGroup, string> = {
    profile: tAccount.accountNavProfile,
    plan: tAccount.accountNavPlan,
    security: tAccount.accountNavSecurity,
    preferences: tAccount.accountNavPreferences,
    privacy: tAccount.accountNavPrivacy,
  }
  // 묶음은 숨기기만 하고 없애지 않는다. 다른 묶음을 보고 와도 쓰던 입력이 남아 있어야 한다.
  const panel = (id: AccountGroup) => ({ id: `account-${id}`, className: 'account-panel', hidden: shownGroup !== id, 'aria-labelledby': `account-${id}-title` })
  const groupTitle = (id: AccountGroup) => <h2 id={`account-${id}-title`}>{groupLabels[id]}</h2>

  return (
    <div className="min-h-screen bg-card">
      <main id="main-content" tabIndex={-1} className="account">
        <div className="account-heading">
          <SessionNotice />
          <h1 className="page-title">{tAccount.accountTitle}</h1>
        </div>
        <nav ref={navRef} aria-label={tAccount.accountNavLabel} className="account-nav">
          {ACCOUNT_GROUPS.map(id => {
            const Icon = GROUP_ICONS[id]
            return <Link key={id} to={{ hash: id }} aria-current={shownGroup === id ? 'page' : undefined}><Icon aria-hidden="true" />{groupLabels[id]}</Link>
          })}
        </nav>
        <div className="account-main">
          <section {...panel('profile')}>
            {groupTitle('profile')}
            <ProfilePanel user={user} />
          </section>

          <section {...panel('plan')}>
            {groupTitle('plan')}
            <PlanPanel />
          </section>

          <section {...panel('security')}>
            {groupTitle('security')}
            <SecurityPanel user={user} />
          </section>

          <section {...panel('preferences')}>
            {groupTitle('preferences')}
            <PreferencesPanel />
          </section>

          <section {...panel('privacy')}>
            {groupTitle('privacy')}
            <PrivacyPanel user={user} />
          </section>
        </div>
      </main>
    </div>
  )
}
