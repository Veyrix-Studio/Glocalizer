import { useUploads } from '../store/uploads'
import { useToast } from './Toast'
import { ChevronDown, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { usePopover } from '../hooks/usePopover'
import { useSiteLang } from '../i18n/LanguageContext'
import { accountCopy } from '../i18n/account'
import { cloudCopy } from '../i18n/cloud'
import { legalUi } from '../i18n/legalUi'
import { SITE_LANGS, type Dict } from '../i18n/translations'
import { submitFeedback, type FeedbackCategory } from '../lib/authApi'
import { useAuth } from '../store/AuthContext'
import Modal from './Modal'
import Button from './Button'
import { LanguageChoice } from './LanguagePicker'

const FEEDBACK_MIN_LENGTH = 10
const FEEDBACK_CATEGORIES: FeedbackCategory[] = ['bug', 'feature', 'other']
const FEEDBACK_CATEGORY_LABEL_KEYS: Record<FeedbackCategory, keyof Dict> = {
  bug: 'feedbackCategoryBug',
  feature: 'feedbackCategoryFeature',
  other: 'feedbackCategoryOther',
}

function initialOf(text: string): string {
  return text.trim().charAt(0).toUpperCase() || '?'
}

export default function AccountMenu() {
  const { user, token, logout } = useAuth()
  const { flushCloudWork, cloudSaving } = useUploads()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const { t, lang } = useSiteLang()
  const tAccount = accountCopy(lang)
  const tCloud = cloudCopy(lang)
  const [open, setOpen] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const close = () => { setOpen(false); setLanguageOpen(false) }
  const rootRef = usePopover<HTMLDivElement>(open, close)
  const avatarRef = useRef<HTMLButtonElement>(null)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackCategory, setFeedbackCategory] = useState<FeedbackCategory>('bug')
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [feedbackSending, setFeedbackSending] = useState(false)

  useEffect(() => { setOpen(false); setLanguageOpen(false) }, [location.key])

  if (!user) return null

  const displayName = user.name ?? user.email ?? '사용자'

  const openFeedback = () => {
    // 창을 닫으면 초점이 프로필 버튼으로 돌아온다.
    avatarRef.current?.focus()
    close()
    setFeedbackCategory('bug')
    setFeedbackMessage('')
    setFeedbackOpen(true)
  }

  const onSubmitFeedback = async () => {
    if (!token) return
    const trimmed = feedbackMessage.trim()
    if (trimmed.length < FEEDBACK_MIN_LENGTH) {
      toast(t.feedbackTooShort)
      return
    }
    setFeedbackSending(true)
    try {
      await submitFeedback(token, feedbackCategory, trimmed)
      toast(t.feedbackSuccess, 'success')
      setFeedbackOpen(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : t.feedbackFailed)
    } finally {
      setFeedbackSending(false)
    }
  }

  const picture = user.avatarUrl
    ? <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
    : initialOf(displayName)
  const link = (path: string, label: string) => (
    <Link to={path} className="site-pop-item" aria-current={location.pathname === path ? 'page' : undefined} onClick={close}>{label}</Link>
  )

  return (
    <div ref={rootRef} className="site-pop-anchor">
      <button
        ref={avatarRef}
        type="button"
        className="site-avatar"
        onClick={() => open ? close() : setOpen(true)}
        aria-label={tAccount.accountMenu}
        aria-expanded={open}
        aria-controls="site-account-menu"
      >
        {picture}
      </button>

      {open && (
        <section id="site-account-menu" className="site-pop site-account" aria-label={tAccount.accountMenu}>
          <div className="site-account-who">
            <span className="site-avatar" aria-hidden="true">{picture}</span>
            <div>
              <p>{displayName}</p>
              {user.email && user.email !== displayName && <small>{user.email}</small>}
            </div>
          </div>
          {link('/dashboard', t.navWorkspace)}
          {link('/archive', tCloud.cloudArchive)}
          {link('/account', tAccount.accountTitle)}
          <button type="button" className="site-pop-item" onClick={openFeedback}>{t.feedbackMenuLabel}</button>
          <hr />
          {link('/service', t.navService)}
          {link('/pricing', t.navPrice)}
          <button type="button" className="site-pop-item" aria-expanded={languageOpen} onClick={() => setLanguageOpen(value => !value)}>
            <span className="sr-only">{legalUi[lang].language}: </span>
            {SITE_LANGS.find(item => item.code === lang)?.label}<ChevronDown aria-hidden="true" />
          </button>
          {languageOpen && <LanguageChoice />}
          <hr />
          <button
            type="button"
            className="site-pop-item"
            disabled={cloudSaving}
            onClick={async () => {
              try {
                await flushCloudWork()
                close()
                if (['/account', '/archive'].includes(location.pathname)) navigate('/', { replace: true })
                logout()
              } catch (error) { toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed) }
            }}
          >
            {t.navLogout}
          </button>
        </section>
      )}

      {feedbackOpen && (
        <Modal onClose={() => setFeedbackOpen(false)} labelledBy="feedback-title" closeLabel={t.commonClose}>
          <h2 id="feedback-title" className="text-lg font-extrabold text-ink">{t.feedbackModalTitle}</h2>
          <p className="mt-2 text-sm text-sub">{t.feedbackModalDesc}</p>

          <div className="mt-4 flex rounded-panel bg-surface p-1">
            {FEEDBACK_CATEGORIES.map(category => (
              <button
                key={category}
                type="button"
                onClick={() => setFeedbackCategory(category)}
                className={`h-9 flex-1 rounded-control text-sm font-bold transition-colors ${
                  feedbackCategory === category ? 'bg-card text-ink shadow-sm' : 'text-sub hover:text-ink'
                }`}
              >
                {t[FEEDBACK_CATEGORY_LABEL_KEYS[category]]}
              </button>
            ))}
          </div>

          <textarea
            value={feedbackMessage}
            onChange={event => setFeedbackMessage(event.target.value)}
            placeholder={t.feedbackPlaceholder}
            rows={5}
            autoFocus
            className="mt-4 w-full resize-none rounded-control border border-line px-4 py-3 text-sm font-medium text-ink outline-none transition-colors focus:border-ink"
          />
          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" onClick={() => setFeedbackOpen(false)} disabled={feedbackSending} variant="outline">
              {tAccount.accountCancel}
            </Button>
            <Button type="button" onClick={onSubmitFeedback} disabled={feedbackSending}>
              {feedbackSending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{feedbackSending ? t.feedbackSending : t.feedbackSubmit}</span>
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
