import { Laptop, Loader2, Smartphone, Tablet } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { useSiteLang } from '../i18n/LanguageContext'
import { accountCopy } from '../i18n/account'
import type { AuthSession } from '../lib/authApi'
import { requestErrorMessage } from '../lib/requestError'
import { useAuth } from '../store/AuthContext'
import { AccountCard, CardLoadFailed, CardSkeleton } from './AccountCard'
import Modal from './Modal'
import { useToast } from './Toast'
import Button from './Button'

function DeviceIcon({ label }: { label: string | null }) {
  if (label?.endsWith('iPadOS')) return <Tablet aria-hidden="true" />
  if (label?.endsWith('iOS') || label?.endsWith('Android')) return <Smartphone aria-hidden="true" />
  return <Laptop aria-hidden="true" />
}

function formatLastActive(iso: string, locale: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.trunc(seconds / size), unit)
  }
  return rtf.format(0, 'second')
}

/** 페이지를 다시 열 때 직전 목록을 먼저 보여 주기 위한 메모리 캐시. 계정이 바뀌면 쓰지 않고, 새로고침하면 사라진다. */
let cachedSessions: { userId: string; sessions: AuthSession[] } | null = null

/** 이 계정으로 로그인된 기기 목록과 기기별 로그아웃. 로그인 방식과 관계없이 모든 계정에 보인다. */
export default function DeviceSessions() {
  const { user, listSessions, revokeSession, revokeOtherSessions } = useAuth()
  const { lang, t: common } = useSiteLang()
  const t = accountCopy(lang)
  const toast = useToast()
  const nameId = useId()
  const [sessions, setSessions] = useState<AuthSession[] | null>(() => (cachedSessions && cachedSessions.userId === user?.id ? cachedSessions.sessions : null))
  const [loadFailed, setLoadFailed] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmingOthers, setConfirmingOthers] = useState(false)
  const [confirmingSession, setConfirmingSession] = useState<AuthSession | null>(null)

  const load = useCallback(async () => {
    setLoadFailed(false)
    try {
      setSessions(await listSessions())
    } catch {
      setLoadFailed(true)
    }
  }, [listSessions])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (sessions && user) cachedSessions = { userId: user.id, sessions }
  }, [sessions, user])

  const signOut = async (session: AuthSession) => {
    setBusyId(session.id)
    try {
      await revokeSession(session.id)
      setSessions(current => current?.filter(item => item.id !== session.id) ?? null)
      toast(t.accountSessionsRevoked, 'success')
    } catch (error) {
      toast(requestErrorMessage(error, lang, t.accountSessionsFailed))
      void load()
    } finally {
      setBusyId(null)
      setConfirmingSession(null)
    }
  }

  const signOutOthers = async () => {
    setBusyId('others')
    try {
      await revokeOtherSessions()
      setConfirmingOthers(false)
      toast(t.accountSessionsOthersRevoked, 'success')
      await load()
    } catch (error) {
      toast(requestErrorMessage(error, lang, t.accountSessionsFailed))
    } finally {
      setBusyId(null)
    }
  }

  const hasOthers = sessions?.some(session => !session.current) ?? false
  const hasLegacy = sessions?.some(session => session.legacy) ?? false

  return (
    <AccountCard title={t.accountSessionsTitle} description={t.accountSessionsDesc}>
      {sessions === null && !loadFailed && <CardSkeleton label={t.accountSessionsLoading} />}
      {loadFailed && <CardLoadFailed message={t.accountSessionsLoadFailed} onRetry={() => void load()} />}

      {sessions && (
        <div>
          <p className="account-count">{t.accountSessionsSummary.replace('{count}', String(sessions.length))}</p>
          <ul className="account-list">
            {sessions.map(session => (
              <li key={session.id}>
                <DeviceIcon label={session.deviceLabel} />
                <p>
                  <b>
                    <span id={`${nameId}-${session.id}`}>{session.legacy ? t.accountSessionsLegacy : session.deviceLabel ?? t.accountSessionsUnknownDevice}</span>
                    {session.current && <span className="account-here">{t.accountSessionsCurrent}</span>}
                  </b>
                  {!session.legacy && (
                    <small>
                      {t.accountSessionsLastActive.replace('{time}', formatLastActive(session.lastSeenAt, lang))}
                      {session.ipMasked ? ` · ${session.ipMasked}` : ''}
                    </small>
                  )}
                </p>
                {!session.current && (
                  <Button onClick={() => setConfirmingSession(session)} disabled={busyId !== null} aria-describedby={`${nameId}-${session.id}`} variant="outline" size="sm" className="shrink-0">{t.accountSessionsSignOut}</Button>
                )}
              </li>
            ))}
          </ul>
          {hasLegacy && <p className="account-hint">{t.accountSessionsLegacyNote}</p>}
          {(hasOthers || hasLegacy) && (
            <div className="account-actions mt-4">
              <Button onClick={() => setConfirmingOthers(true)} variant="outline" size="sm">{t.accountSessionsSignOutOthers}</Button>
            </div>
          )}
        </div>
      )}

      {confirmingSession && (
        <Modal
          onClose={() => { if (busyId === null) setConfirmingSession(null) }}
          labelledBy="sign-out-device-title"
          closeLabel={common.commonClose}
        >
          <h2 id="sign-out-device-title" className="pr-8 text-lg font-bold text-ink">{t.accountSessionsSignOut}</h2>
          <p className="mt-2 text-sm font-bold text-ink">{confirmingSession.legacy ? t.accountSessionsLegacy : confirmingSession.deviceLabel ?? t.accountSessionsUnknownDevice}</p>
          <p className="mt-1 text-sm text-sub">{t.accountSessionsSignOutOneAsk}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" onClick={() => setConfirmingSession(null)} disabled={busyId !== null} variant="outline">{t.accountCancel}</Button>
            <Button type="button" onClick={() => void signOut(confirmingSession)} disabled={busyId !== null}>
              {busyId === confirmingSession.id && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t.accountSessionsConfirm}</span>
            </Button>
          </div>
        </Modal>
      )}

      {confirmingOthers && (
        <Modal
          onClose={() => { if (busyId === null) setConfirmingOthers(false) }}
          labelledBy="sign-out-other-devices-title"
          closeLabel={common.commonClose}
        >
          <h2 id="sign-out-other-devices-title" className="pr-8 text-lg font-bold text-ink">{t.accountSessionsSignOutOthers}</h2>
          <p className="mt-2 text-sm text-sub">{t.accountSessionsSignOutOthersAsk}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" onClick={() => setConfirmingOthers(false)} disabled={busyId !== null} variant="outline">{t.accountCancel}</Button>
            <Button type="button" onClick={() => void signOutOthers()} disabled={busyId !== null}>
              {busyId === 'others' && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t.accountSessionsConfirm}</span>
            </Button>
          </div>
        </Modal>
      )}
    </AccountCard>
  )
}
