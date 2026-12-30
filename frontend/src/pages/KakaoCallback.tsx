import { requestErrorMessage } from '../lib/requestError'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import { useToast } from '../components/Toast'
import { useSiteLang } from '../i18n/LanguageContext'
import { loginCopy } from '../i18n/login'
import { consumeLoginReturn } from '../lib/loginReturn'
import { consumeKakaoState, kakaoRedirectUri } from '../lib/kakaoAuth'
import { useAuth } from '../store/AuthContext'

export default function KakaoCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { lang } = useSiteLang()
  const t = loginCopy(lang)
  const { completeKakaoLogin } = useAuth()
  const toast = useToast()
  const [error, setError] = useState<string | null>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const deniedByUser = searchParams.get('error')

    if (deniedByUser || !code || !state || !consumeKakaoState(state)) {
      setError(t.loginKakaoFailed)
      return
    }

    completeKakaoLogin(code, kakaoRedirectUri())
      .then(() => {
        toast(t.loginSuccessToast, 'success')
        navigate(consumeLoginReturn(), { replace: true })
      })
      .catch((err: unknown) => {
        setError(requestErrorMessage(err, lang, t.loginKakaoFailed))
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main id="main-content" tabIndex={-1} className="ui-recovery-page">
      <div className="w-full max-w-[360px] text-center">
        {error ? (
          <>
            <AlertTriangle className="mx-auto h-8 w-8 text-danger" />
            <h1 role="alert" className="mt-4 text-base font-bold text-ink">{error}</h1>
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="mt-6 w-full"
              onClick={() => navigate('/login', { replace: true })}
            >
              {t.loginKakaoBack}
            </Button>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-dark" />
            <h1 role="status" className="mt-4 text-base font-bold text-sub">{t.loginKakaoProcessing}</h1>
          </>
        )}
      </div>
    </main>
  )
}
