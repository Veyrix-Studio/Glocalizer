import { requestErrorMessage } from '../lib/requestError'
import { Eye, EyeOff, Loader2, Mail } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import LoginMosaic from '../components/LoginMosaic'
import MiniFooter from '../components/MiniFooter'
import StateNotice from '../components/StateNotice'
import NaverIcon from '../components/NaverIcon'
import KakaoIcon from '../components/KakaoIcon'
import GoogleIcon from '../components/GoogleIcon'
import { useToast } from '../components/Toast'
import { useSiteLang } from '../i18n/LanguageContext'
import { loginCopy } from '../i18n/login'
import { useAuth } from '../store/AuthContext'
import { buildNaverAuthUrl } from '../lib/naverAuth'
import { buildKakaoAuthUrl } from '../lib/kakaoAuth'
import { safeLoginReturn, rememberLoginReturn } from '../lib/loginReturn'
import { workflowCopy } from '../i18n/workflow'
import { preloadGoogleLogin, startGoogleLogin } from '../lib/googleAuth'
import { lastLoginMethod, type LoginMethod } from '../lib/lastLogin'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import '../login.css'

type Mode = 'login' | 'signup'
/** 먼저 네 가지 방법을 보여주고, 이메일을 고르면 입력 양식으로 바꾼다. */
type View = 'ways' | 'email'

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = safeLoginReturn(searchParams.get('next'))
  const { lang } = useSiteLang()
  const t = loginCopy(lang)
  const w = workflowCopy[lang]
  const { loginWithEmail, signupWithEmail, completeGoogleLogin, isAuthenticated, checkingSession, sessionError, refreshUser } = useAuth()
  const toast = useToast()

  const [mode, setMode] = useState<Mode>('login')
  const [view, setView] = useState<View>('ways')
  const [recent] = useState(lastLoginMethod)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [googlePreparing, setGooglePreparing] = useState(true)
  const [googleSubmitting, setGoogleSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  // 회원가입은 약관·개인정보처리방침 동의가 있어야 진행한다 (이메일·구글·네이버 모두).
  const [consent, setConsent] = useState(false)
  const consentRef = useRef<HTMLInputElement>(null)
  const busy = submitting || googleSubmitting
  useDocumentMeta(mode === 'login' ? t.loginTitle : t.loginTabSignup, mode === 'login' ? t.loginSubtitle : t.loginSignupSubtitle)

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode)
    setView('ways')
    setError(null)
    setShowPassword(false)
    setConsent(false)
    headingRef.current?.focus()
  }

  /** 방법을 바꿔도 적은 내용과 약관 동의는 그대로 둔다. */
  const switchView = (nextView: View) => {
    setView(nextView)
    setError(null)
    if (nextView === 'ways') headingRef.current?.focus()
  }

  // 양식이 나타나면 바로 적을 수 있게 이메일 칸으로 옮긴다.
  useEffect(() => { if (view === 'email') emailRef.current?.focus() }, [view])

  /** 가입 탭에서 동의하지 않았다면 안내하고 체크박스로 포커스를 옮긴다. */
  const requireConsent = () => {
    if (mode !== 'signup' || consent) return true
    setError(t.loginConsentRequired)
    consentRef.current?.focus()
    return false
  }

  useEffect(() => {
    let active = true
    preloadGoogleLogin()
      .catch(() => false)
      .finally(() => {
        if (active) setGooglePreparing(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (isAuthenticated && !checkingSession && !sessionError) navigate(returnTo, { replace: true })
  }, [isAuthenticated, checkingSession, sessionError, navigate, returnTo])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!requireConsent()) return
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password)
      } else {
        await signupWithEmail(email, password, name.trim() || undefined)
      }
      toast(t.loginSuccessToast, 'success')
      navigate(returnTo)
    } catch (err) {
      setError(requestErrorMessage(err, lang, w.sessionRetry))
    } finally {
      setSubmitting(false)
    }
  }

  const handleNaverLogin = () => {
    if (!requireConsent()) return
    const url = buildNaverAuthUrl()
    if (!url) {
      toast(t.loginNaverNotConfigured)
      return
    }
    rememberLoginReturn(returnTo)
    window.location.href = url
  }

  const handleKakaoLogin = () => {
    if (!requireConsent()) return
    const url = buildKakaoAuthUrl()
    if (!url) {
      toast(t.loginKakaoNotConfigured)
      return
    }
    rememberLoginReturn(returnTo)
    window.location.href = url
  }

  const handleGoogleLogin = async () => {
    if (googleSubmitting || !requireConsent()) return
    setGoogleSubmitting(true)
    try {
      const accessToken = await startGoogleLogin()
      if (!accessToken) {
        toast(t.loginGoogleNotConfigured)
        return
      }
      await completeGoogleLogin(accessToken)
      toast(t.loginSuccessToast, 'success')
      navigate(returnTo)
    } catch (err) {
      toast(requestErrorMessage(err, lang, t.loginGoogleFailed))
    } finally {
      setGoogleSubmitting(false)
    }
  }

  if (checkingSession) return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">{w.checkingSession}</main>
  if (isAuthenticated && sessionError) return <main id="main-content" tabIndex={-1} className="ui-recovery-page"><h1 className="page-title">{t.loginTitle}</h1><StateNotice error className="mt-5" action={<Button onClick={() => { void refreshUser() }}>{w.retry}</Button>}>{w.sessionRetry}</StateNotice></main>

  const signup = mode === 'signup'
  const describedBy = error ? 'login-error' : undefined
  const errorNotice = error && <div id="login-error"><StateNotice error>{error}</StateNotice></div>
  const consentField = signup && (
    <label className="login-consent" htmlFor="login-consent">
      <input
        id="login-consent"
        ref={consentRef}
        name="consent"
        type="checkbox"
        checked={consent}
        onChange={event => {
          setConsent(event.target.checked)
          if (event.target.checked && error === t.loginConsentRequired) setError(null)
        }}
        required
        disabled={busy}
        aria-describedby={describedBy}
      />
      <span>
        {t.loginConsentBefore}
        <Link to="/terms" target="_blank" rel="noopener noreferrer">{t.loginConsentTerms}</Link>
        {t.loginConsentBetween}
        <Link to="/privacy" target="_blank" rel="noopener noreferrer">{t.loginConsentPrivacy}</Link>
        {t.loginConsentAfter}
      </span>
    </label>
  )
  const label = (method: LoginMethod, text: string): ReactNode => (
    <><span>{text}</span>{!signup && recent === method && <span className="login-recent">{t.loginRecent}</span>}</>
  )

  return (
    <div className="login-page" data-view={view}>
      <LoginMosaic />
      <div className="login-side">
        <main id="main-content" tabIndex={-1} className="login-panel" aria-labelledby="login-title">
          <h1 id="login-title" ref={headingRef} tabIndex={-1}>{signup ? t.loginTabSignup : t.loginHeading}</h1>

          {view === 'ways' ? (
            <div className="login-ways">
              {consentField}
              {errorNotice}
              <Button
                variant="outline"
                onClick={handleGoogleLogin}
                disabled={googlePreparing || busy}
                aria-busy={googlePreparing || googleSubmitting}
                className="login-provider login-provider--google"
              >
                {googlePreparing || googleSubmitting
                  ? <Loader2 className="animate-spin" aria-hidden="true" />
                  : <GoogleIcon />}
                {googlePreparing ? <span>{t.loginGooglePreparing}</span> : googleSubmitting ? <span>{t.loginGoogleProcessing}</span> : label('google', signup ? t.signupWithGoogle : t.loginWithGoogle)}
              </Button>
              <Button variant="outline" onClick={handleNaverLogin} disabled={busy} className="login-provider login-provider--naver">
                <NaverIcon className="" />{label('naver', signup ? t.signupWithNaver : t.loginWithNaver)}
              </Button>
              <Button variant="outline" onClick={handleKakaoLogin} disabled={busy} className="login-provider login-provider--kakao">
                <KakaoIcon className="" />{label('kakao', t.loginWithKakao)}
              </Button>
              <Button variant="outline" onClick={() => switchView('email')} disabled={busy} className="login-provider login-provider--email">
                <Mail aria-hidden="true" />{label('email', signup ? t.signupWithEmail : t.loginWithEmail)}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="login-form" aria-labelledby="login-title" aria-busy={submitting}>
              {signup && (
                <label className="login-field" htmlFor="login-name">
                  <span>{t.loginNameLabel} <small>{t.loginNameOptional}</small></span>
                  <input
                    id="login-name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    placeholder={t.loginNamePlaceholder}
                    maxLength={60}
                    autoComplete="nickname"
                    disabled={busy}
                    className="login-input"
                  />
                </label>
              )}

              <label className="login-field" htmlFor="login-email">
                <span>{t.loginEmailLabel}</span>
                <input
                  id="login-email"
                  ref={emailRef}
                  name="email"
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder={t.loginEmailPlaceholder}
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  inputMode="email"
                  disabled={busy}
                  aria-describedby={describedBy}
                  className="login-input"
                />
              </label>

              <div className="login-field">
                <label htmlFor="login-password">{t.loginPasswordLabel}</label>
                <div className="login-password">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    placeholder={signup ? t.loginPasswordPlaceholder : undefined}
                    required
                    minLength={signup ? 8 : undefined}
                    autoComplete={signup ? 'new-password' : 'current-password'}
                    disabled={busy}
                    aria-describedby={describedBy}
                    className="login-input"
                  />
                  <button
                    type="button"
                    className="login-password-toggle"
                    aria-label={showPassword ? t.loginHidePassword : t.loginShowPassword}
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                    disabled={busy}
                    onClick={() => setShowPassword(value => !value)}
                  >{showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
                </div>
              </div>

              {consentField}
              {errorNotice}

              <Button type="submit" disabled={busy} aria-busy={submitting} className="login-submit">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? (signup ? t.signupSubmitting : t.loginSubmitting) : (signup ? t.loginSubmitSignup : t.loginSubmitLogin)}</span>
              </Button>
              <button type="button" className="login-link login-other" disabled={busy} onClick={() => switchView('ways')}>
                {signup ? t.signupOtherWays : t.loginOtherWays}
              </button>
            </form>
          )}

          <p className="login-switch">
            {signup ? t.loginHasAccount : t.loginNoAccount}
            <button type="button" className="login-link" disabled={busy} onClick={() => switchMode(signup ? 'login' : 'signup')}>
              {signup ? t.loginSubmitLogin : t.loginTabSignup}
            </button>
          </p>
        </main>
        <MiniFooter />
      </div>
    </div>
  )
}
