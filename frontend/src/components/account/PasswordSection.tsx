import { Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import type { VerificationProof } from '../../lib/authApi'
import { useAuth } from '../../store/AuthContext'
import { AccountCard } from '../AccountCard'
import Button from '../Button'
import { useToast } from '../Toast'
import VerificationCodeField from '../VerificationCodeField'
import { verificationErrorMessage } from './verificationError'

/** 비밀번호 변경. 비밀번호가 있는 계정에만 보인다. */
export default function PasswordSection({ hasEmail }: { hasEmail: boolean }) {
  const { changePassword } = useAuth()
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  // 현재 비밀번호가 기억나지 않으면 메일 인증코드로 대신 확인한다.
  const [mode, setMode] = useState<'current' | 'code'>('current')
  const [proof, setProof] = useState<VerificationProof | null>(null)

  const start = () => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setMode('current')
    setOpen(true)
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (mode === 'current' && !currentPassword) {
      toast(t.accountPasswordCurrentRequired)
      return
    }
    if (mode === 'code' && !proof) {
      toast(t.accountCodeRequired)
      return
    }
    if (newPassword.length < 8) {
      toast(t.accountPasswordTooShort)
      return
    }
    if (newPassword !== confirmPassword) {
      toast(t.accountPasswordMismatch)
      return
    }
    setSaving(true)
    try {
      await changePassword(mode === 'code' && proof ? proof : { currentPassword }, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setOpen(false)
      toast(t.accountPasswordSuccess, 'success')
    } catch (error) {
      toast(verificationErrorMessage(error, lang, t, t.accountPasswordFailed))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AccountCard
      title={t.accountPasswordTitle}
      description={t.accountSecurityDesc}
      action={!open && <Button onClick={start} variant="outline" size="sm">{t.accountPasswordChangeCta}</Button>}
    >
      {open && (
        <form onSubmit={onSubmit} className="account-form">
          {mode === 'current' ? (
            <>
              <label htmlFor="current-password">{t.accountPasswordCurrentLabel}</label>
              <input id="current-password" type="password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} maxLength={72} autoFocus autoComplete="current-password" className="ui-input" />
              {hasEmail && <button type="button" onClick={() => { setProof(null); setMode('code') }} className="account-text-button">{t.accountPasswordUseCode}</button>}
            </>
          ) : (
            <>
              <VerificationCodeField purpose="change-password" onProofChange={setProof} />
              <button type="button" onClick={() => setMode('current')} className="account-text-button">{t.accountPasswordUseCurrent}</button>
            </>
          )}
          <label htmlFor="new-password">{t.accountPasswordNewLabel}</label>
          <input id="new-password" type="password" value={newPassword} onChange={event => setNewPassword(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" className="ui-input" />
          <label htmlFor="confirm-password">{t.accountPasswordConfirmLabel}</label>
          <input id="confirm-password" type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" className="ui-input" />
          <div className="account-actions is-end">
            <Button onClick={() => setOpen(false)} disabled={saving} variant="outline">{t.accountCancel}</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              <span>{t.accountPasswordSubmit}</span>
            </Button>
          </div>
        </form>
      )}
    </AccountCard>
  )
}
