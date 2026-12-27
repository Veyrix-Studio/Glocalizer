import { useCallback, useEffect, useState } from 'react'
import { useSiteLang } from '../../i18n/LanguageContext'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'

type Load<T> = (key: number, token: string, signal: AbortSignal) => Promise<T>

/** key(쪽 번호·기간)가 바뀌면 다시 읽는다. 읽는 동안에는 이전 내용을 남겨 화면이 흔들리지 않게 한다. */
export function useAdminData<T>(load: Load<T>, key: number) {
  const { token } = useAuth()
  const { lang } = useSiteLang()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    load(key, token, controller.signal)
      .then(next => { if (!controller.signal.aborted) setData(next) })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(requestErrorMessage(cause, lang, '불러오지 못했어요.')) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [load, key, token, lang, attempt])

  const reload = useCallback(() => setAttempt(value => value + 1), [])
  return { data, error, loading, reload }
}
