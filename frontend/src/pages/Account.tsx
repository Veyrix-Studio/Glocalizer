import { Check, ChevronRight, CreditCard, Download, FileText, Loader2, LockKeyhole, Settings2, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import PlanPanel from '../components/account/PlanPanel'
import ProfilePanel from '../components/account/ProfilePanel'
import SecurityPanel from '../components/account/SecurityPanel'
import { verificationErrorMessage } from '../components/account/verificationError'
import DataExportCard from '../components/DataExportCard'
import DefaultTargetLanguages from '../components/DefaultTargetLanguages'
import LanguagePicker from '../components/LanguagePicker'
import Modal from '../components/Modal'
import SessionNotice from '../components/SessionNotice'
import VerificationCodeField from '../components/VerificationCodeField'
import { useAccountExport } from '../components/useAccountExport'
import { experienceCopy } from '../i18n/experience'
import profileDeleteIcon from '../assets/iconsax-profile-delete.svg'
import { useToast } from '../components/Toast'
import { useSiteLang } from '../i18n/LanguageContext'
import { accountCopy } from '../i18n/account'
import type { VerificationProof } from '../lib/authApi'
import { useAuth } from '../store/AuthContext'
import { useTheme } from '../store/ThemeContext'
import Button from '../components/Button'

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
  const { user, isAuthenticated, checkingSession, refreshUser, deleteAccount } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { t, lang } = useSiteLang()
  const tAccount = accountCopy(lang)
  const toast = useToast()
  const navigate = useNavigate()
  const enteredAuthenticated = useRef(isAuthenticated)
  const [deleteProof, setDeleteProof] = useState<VerificationProof | null>(null)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [ackDataLoss, setAckDataLoss] = useState(false)
  const [ackResignup, setAckResignup] = useState(false)
  // 탈퇴는 "데이터 받기" → "확인 체크" 두 단계. 받기는 권하지만 건너뛸 수 있다(백업 오류로 탈퇴가 막히면 안 된다).
  const [deleteStep, setDeleteStep] = useState<'backup' | 'confirm'>('backup')
  const backup = useAccountExport()
  const [deletingAccount, setDeletingAccount] = useState(false)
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

  const openDeleteModal = () => {
    setAckDataLoss(false)
    setAckResignup(false)
    setDeleteStep('backup')
    setDeleteProof(null)
    setDeleteModalOpen(true)
  }

  const onConfirmDelete = async () => {
    setDeletingAccount(true)
    try {
      await deleteAccount(deleteProof ?? undefined)
      setDeleteModalOpen(false)
      toast(tAccount.accountDeleteSuccess, 'success')
      navigate('/')
    } catch (error) {
      toast(verificationErrorMessage(error, lang, tAccount, tAccount.accountDeleteFailed))
    } finally {
      setDeletingAccount(false)
    }
  }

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
        <section className="mt-6 max-w-2xl rounded-panel border border-line bg-card p-6 sm:p-8" aria-label={tAccount.accountThemeTitle}>
          <div className="flex items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <h2 className="text-lg font-extrabold text-ink">{tAccount.accountLanguageTitle}</h2>
              <p className="mt-1 text-sm text-sub">{tAccount.accountLanguageDesc}</p>
            </div>
            <LanguagePicker />
          </div>
          <DefaultTargetLanguages />
          <div className="flex items-center justify-between gap-4 pt-5">
            <div>
              <h2 className="text-lg font-extrabold text-ink">{tAccount.accountThemeTitle}</h2>
              <p className="mt-1 text-sm text-sub">{tAccount.accountThemeDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={theme === 'dark'}
              aria-label={theme === 'dark' ? tAccount.accountThemeLight : tAccount.accountThemeDark}
              onClick={toggleTheme}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${theme === 'dark' ? 'bg-brand' : 'bg-line'}`}
            >
              <span className={`inline-block h-6 w-6 transform rounded-full bg-[#ffffff] shadow transition-transform ${theme === 'dark' ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
        </section>
        </section>

        <section {...panel('privacy')}>
        {groupTitle('privacy')}
        <section className="mt-6 max-w-2xl rounded-panel border border-line bg-card p-6 sm:p-8" aria-label={tAccount.accountPolicyTitle}>
          <h2 className="text-lg font-extrabold text-ink">{tAccount.accountPolicyTitle}</h2>
          <p className="mt-1 text-sm text-sub">{tAccount.accountPolicyDesc}</p>
          <div className="mt-5 divide-y divide-line">
            <button type="button" onClick={() => navigate('/privacy')} className="flex w-full items-center gap-3 py-4 text-left font-bold text-ink transition-colors hover:text-ink">
              <ShieldCheck aria-hidden="true" className="h-5 w-5 text-ink" />
              <span className="flex-1">{t.privacyPolicy}</span>
              <ChevronRight aria-hidden="true" className="h-5 w-5 text-sub" />
            </button>
            <button type="button" onClick={() => navigate('/terms')} className="flex w-full items-center gap-3 py-4 text-left font-bold text-ink transition-colors hover:text-ink">
              <FileText aria-hidden="true" className="h-5 w-5 text-ink" />
              <span className="flex-1">{t.termsOfService}</span>
              <ChevronRight aria-hidden="true" className="h-5 w-5 text-sub" />
            </button>
          </div>
        </section>

        <DataExportCard />

        <section className="mt-6 max-w-2xl rounded-panel border border-danger/40 bg-surface p-6 sm:p-8" aria-label={tAccount.accountDangerZoneTitle}>
          <h2 className="text-lg font-extrabold text-danger">{tAccount.accountDangerZoneTitle}</h2>
          <p className="mt-2 text-sm text-danger">{tAccount.accountDangerZoneDesc}</p>
          <Button
            type="button"
            onClick={openDeleteModal} variant="outline" className="mt-5 text-danger"
          >
            <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center">
              <img src={profileDeleteIcon} alt="" />
            </span>
            {tAccount.accountDeleteButton}
          </Button>
        </section>
        </section>
        </div>
      </main>

      {deleteModalOpen && (
        <Modal
          onClose={() => { if (!deletingAccount && !backup.busy) setDeleteModalOpen(false) }}
          labelledBy="delete-account-title"
          closeLabel={t.commonClose}
        >
          {deletingAccount ? (
            <div className="flex flex-col items-center py-6 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-danger" />
              <h2 id="delete-account-title" className="mt-4 text-lg font-extrabold text-ink">{tAccount.accountDeleteProcessingTitle}</h2>
              <p className="mt-2 text-sm text-sub">{tAccount.accountDeleteProcessingDesc}</p>
            </div>
          ) : deleteStep === 'backup' ? (
            <>
              <h2 id="delete-account-title" className="text-lg font-extrabold text-ink">{tAccount.accountDeleteBackupTitle}</h2>
              <p className="mt-2 text-sm text-sub">{tAccount.accountDeleteBackupDesc}</p>
              <div className="mt-5 rounded-control border border-line p-4">
                <p className="text-sm font-bold text-ink">{tAccount.accountDataTitle}</p>
                <p className="mt-1 text-xs text-sub">{tAccount.accountDataDesc}</p>
                <Button
                  type="button"
                  onClick={() => { void backup.downloadToComputer() }}
                  disabled={backup.busy} variant="outline" size="sm" className="mt-3"
                >
                  {backup.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : backup.downloaded ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                  {backup.downloaded ? tAccount.accountDeleteBackupDone : tAccount.accountDataLocal}
                </Button>
                <p className="mt-2 text-xs font-semibold text-ink" role={backup.busy ? 'status' : undefined} aria-live="polite">{backup.progressLabel ?? tAccount.accountDataTimeNote}</p>
                {backup.busy && <p className="mt-1 text-xs text-sub">{tAccount.accountDataTimeNote}</p>}
                <p className="mt-1 text-xs text-sub">{tAccount.accountDeleteBackupEmailNote}</p>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                {!backup.downloaded && (
                  <button
                    type="button"
                    disabled={backup.busy}
                    onClick={() => setDeleteStep('confirm')}
                    className="mr-auto text-sm font-semibold text-sub underline-offset-2 hover:text-ink hover:underline disabled:opacity-50"
                  >
                    {tAccount.accountDeleteBackupSkip}
                  </button>
                )}
                <Button
                  type="button"
                  disabled={backup.busy}
                  onClick={() => setDeleteModalOpen(false)} variant="outline"
                >
                  {tAccount.accountCancel}
                </Button>
                <Button
                  type="button"
                  disabled={!backup.downloaded}
                  onClick={() => setDeleteStep('confirm')}
                >
                  {tAccount.accountDeleteBackupNext}
                </Button>
              </div>
            </>
          ) : (
            <>
              <h2 id="delete-account-title" className="text-lg font-extrabold text-ink">{tAccount.accountDeleteModalTitle}</h2>
              <p className="mt-2 text-sm text-sub">{tAccount.accountDeleteConfirm}</p>

              <div className="mt-5 space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={ackDataLoss}
                    onChange={event => setAckDataLoss(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-danger focus:ring-danger"
                  />
                  {tAccount.accountDeleteAckData}
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={ackResignup}
                    onChange={event => setAckResignup(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-danger focus:ring-danger"
                  />
                  {tAccount.accountDeleteAckResignup}
                </label>
              </div>

              {user.email && (
                <div className="mt-5 border-t border-line pt-5">
                  <p className="mb-3 text-sm text-sub">{tAccount.accountDeleteCodeDesc}</p>
                  <VerificationCodeField purpose="delete-account" onProofChange={setDeleteProof} />
                </div>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteStep('backup')}
                  className="mr-auto rounded-control px-3 py-2.5 text-sm font-bold text-sub transition-colors hover:text-ink"
                >
                  {tAccount.accountDeleteBack}
                </button>
                <Button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)} variant="outline"
                >
                  {tAccount.accountCancel}
                </Button>
                <Button
                  type="button"
                  disabled={!ackDataLoss || !ackResignup || (Boolean(user.email) && !deleteProof)}
                  onClick={() => { void onConfirmDelete() }} variant="danger"
                >
                  {tAccount.accountDeleteConfirmCta}
                </Button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
