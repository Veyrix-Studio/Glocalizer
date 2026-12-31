import { Check, Download, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import type { VerificationProof } from '../../lib/authApi'
import { useAuth } from '../../store/AuthContext'
import Button from '../Button'
import Modal from '../Modal'
import { useToast } from '../Toast'
import { useAccountExport } from '../useAccountExport'
import VerificationCodeField from '../VerificationCodeField'
import { verificationErrorMessage } from './verificationError'

/** 탈퇴는 "데이터 받기" → "확인 체크" 두 단계. 받기는 권하지만 건너뛸 수 있다(백업 오류로 탈퇴가 막히면 안 된다). */
export default function DeleteAccountModal({ hasEmail, onClose }: { hasEmail: boolean; onClose: () => void }) {
  const { deleteAccount } = useAuth()
  const { lang, t: common } = useSiteLang()
  const t = accountCopy(lang)
  const toast = useToast()
  const navigate = useNavigate()
  const backup = useAccountExport()
  const [step, setStep] = useState<'backup' | 'confirm'>('backup')
  const [ackDataLoss, setAckDataLoss] = useState(false)
  const [ackResignup, setAckResignup] = useState(false)
  const [proof, setProof] = useState<VerificationProof | null>(null)
  const [deleting, setDeleting] = useState(false)

  const onConfirm = async () => {
    setDeleting(true)
    try {
      await deleteAccount(proof ?? undefined)
      onClose()
      toast(t.accountDeleteSuccess, 'success')
      navigate('/')
    } catch (error) {
      toast(verificationErrorMessage(error, lang, t, t.accountDeleteFailed))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal onClose={() => { if (!deleting && !backup.busy) onClose() }} labelledBy="delete-account-title" closeLabel={common.commonClose}>
      {deleting ? (
        <div role="status" className="account-dialog is-center">
          <Loader2 aria-hidden="true" className="h-8 w-8 animate-spin" />
          <h2 id="delete-account-title">{t.accountDeleteProcessingTitle}</h2>
          <p>{t.accountDeleteProcessingDesc}</p>
        </div>
      ) : step === 'backup' ? (
        <div className="account-dialog">
          <h2 id="delete-account-title">{t.accountDeleteBackupTitle}</h2>
          <p>{t.accountDeleteBackupDesc}</p>
          <Button onClick={() => { void backup.downloadToComputer() }} disabled={backup.busy} variant="outline">
            {backup.busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : backup.downloaded ? <Check aria-hidden="true" className="h-4 w-4" /> : <Download aria-hidden="true" className="h-4 w-4" />}
            <span>{backup.downloaded ? t.accountDeleteBackupDone : t.accountDataLocal}</span>
          </Button>
          <p className="account-hint" role={backup.busy ? 'status' : undefined} aria-live="polite">{backup.progressLabel ?? t.accountDataTimeNote}</p>
          {backup.busy && <p className="account-hint">{t.accountDataTimeNote}</p>}
          <p className="account-hint">{t.accountDeleteBackupEmailNote}</p>
          <div className="account-actions is-end">
            {!backup.downloaded && <button type="button" disabled={backup.busy} onClick={() => setStep('confirm')} className="account-text-button">{t.accountDeleteBackupSkip}</button>}
            <Button disabled={backup.busy} onClick={onClose} variant="outline">{t.accountCancel}</Button>
            <Button disabled={!backup.downloaded} onClick={() => setStep('confirm')}>{t.accountDeleteBackupNext}</Button>
          </div>
        </div>
      ) : (
        <div className="account-dialog">
          <h2 id="delete-account-title">{t.accountDeleteModalTitle}</h2>
          <p>{t.accountDeleteConfirm}</p>
          <label className="account-check">
            <input type="checkbox" checked={ackDataLoss} onChange={event => setAckDataLoss(event.target.checked)} />
            {t.accountDeleteAckData}
          </label>
          <label className="account-check">
            <input type="checkbox" checked={ackResignup} onChange={event => setAckResignup(event.target.checked)} />
            {t.accountDeleteAckResignup}
          </label>
          {hasEmail && (
            <>
              <p>{t.accountDeleteCodeDesc}</p>
              <VerificationCodeField purpose="delete-account" onProofChange={setProof} />
            </>
          )}
          <div className="account-actions is-end">
            <button type="button" onClick={() => setStep('backup')} className="account-text-button">{t.accountDeleteBack}</button>
            <Button onClick={onClose} variant="outline">{t.accountCancel}</Button>
            <Button disabled={!ackDataLoss || !ackResignup || (hasEmail && !proof)} onClick={() => { void onConfirm() }} variant="danger">{t.accountDeleteConfirmCta}</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
