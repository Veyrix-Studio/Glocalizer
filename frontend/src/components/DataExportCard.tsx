import { Download, Loader2, Mail } from 'lucide-react'
import { accountCopy } from '../i18n/account'
import { useSiteLang } from '../i18n/LanguageContext'
import { useAuth } from '../store/AuthContext'
import { AccountCard } from './AccountCard'
import { maskEmail, useAccountExport } from './useAccountExport'
import Button from './Button'

/** 내 데이터 ZIP 받기: 내 컴퓨터로(완성 이미지 포함) 또는 이메일 링크로(24시간, 완성 이미지 제외). */
export default function DataExportCard() {
  const { user } = useAuth()
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  const { busy, progressLabel, downloadToComputer, emailing, emailLink } = useAccountExport()
  const email = user?.email ?? null

  return (
    <AccountCard title={t.accountDataTitle} description={t.accountDataDesc}>
      <div className="account-actions">
        <Button type="button" onClick={() => void downloadToComputer()} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          <span>{t.accountDataLocal}</span>
        </Button>
        <Button type="button" onClick={() => void emailLink()} disabled={!email || emailing} variant="outline">
          {emailing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          <span>{t.accountDataEmail}</span>
        </Button>
      </div>
      <p className={busy ? 'account-hint is-now' : 'account-hint'} role={busy ? 'status' : undefined} aria-live="polite">
        {progressLabel ?? t.accountDataTimeNote}
      </p>
      {busy && <p className="account-hint">{t.accountDataTimeNote}</p>}
      <p className="account-hint">{email ? t.accountDataEmailHint.replace('{email}', maskEmail(email)) : t.accountDataNoEmail}</p>
    </AccountCard>
  )
}
