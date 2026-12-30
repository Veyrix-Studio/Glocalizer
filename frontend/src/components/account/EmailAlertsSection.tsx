import { useState } from 'react'
import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import type { AuthUser, SecurityEmailTypes } from '../../lib/authApi'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { AccountCard } from '../AccountCard'
import { useToast } from '../Toast'

function Switch({ label, on, busy, onToggle }: { label: string; on: boolean; busy: boolean; onToggle: () => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} aria-busy={busy} disabled={busy} onClick={onToggle} className="account-switch"><i /></button>
}

/** 보안 이메일 전체 켜기와 종류별 켜기. */
export default function EmailAlertsSection({ user }: { user: AuthUser }) {
  const { updateEmailPreferences } = useAuth()
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const allOn = user.securityEmailNotifications ?? true

  const save = async (update: Parameters<typeof updateEmailPreferences>[0], message: string) => {
    setSaving(true)
    try {
      await updateEmailPreferences(update)
      toast(message, 'success')
    } catch (error) {
      toast(requestErrorMessage(error, lang, t.accountEmailAlertsFailed))
    } finally {
      setSaving(false)
    }
  }

  const types: [keyof SecurityEmailTypes, string][] = [
    ['newDeviceLogin', t.accountEmailTypeNewDevice],
    ['passwordChanged', t.accountEmailTypePassword],
    ['otherSessionsSignedOut', t.accountEmailTypeSessions],
  ]

  return (
    <AccountCard
      title={t.accountEmailAlertsTitle}
      description={t.accountEmailAlertsDesc}
      action={<Switch label={t.accountEmailAlertsTitle} on={allOn} busy={saving} onToggle={() => void save({ securityEmailNotifications: !allOn }, allOn ? t.accountEmailAlertsSavedOff : t.accountEmailAlertsOn)} />}
    >
      {allOn ? (
        <ul className="account-list">
          {types.map(([key, label]) => {
            const on = user.securityEmailTypes?.[key] ?? true
            return <li key={key}><p>{label}</p><Switch label={label} on={on} busy={saving} onToggle={() => void save({ [key]: !on }, t.accountEmailTypeSaved)} /></li>
          })}
        </ul>
      ) : <p className="account-hint is-warn">{t.accountEmailAlertsOff}</p>}
    </AccountCard>
  )
}
