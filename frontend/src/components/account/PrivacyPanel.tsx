import { ChevronRight, FileText, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import type { AuthUser } from '../../lib/authApi'
import { AccountCard } from '../AccountCard'
import Button from '../Button'
import DataExportCard from '../DataExportCard'
import DeleteAccountModal from './DeleteAccountModal'

/** 데이터 받기, 약관, 계정 탈퇴. */
export default function PrivacyPanel({ user }: { user: AuthUser }) {
  const { lang, t: common } = useSiteLang()
  const t = accountCopy(lang)
  const [deleteOpen, setDeleteOpen] = useState(false)
  return (
    <>
      <DataExportCard />
      <AccountCard title={t.accountPolicyTitle}>
        <ul className="account-list account-links">
          <li><Link to="/privacy"><ShieldCheck aria-hidden="true" /><span>{common.privacyPolicy}</span><ChevronRight aria-hidden="true" /></Link></li>
          <li><Link to="/terms"><FileText aria-hidden="true" /><span>{common.termsOfService}</span><ChevronRight aria-hidden="true" /></Link></li>
        </ul>
      </AccountCard>
      <AccountCard title={t.accountDeleteModalTitle} description={t.accountDangerZoneDesc}>
        <Button onClick={() => setDeleteOpen(true)} variant="outline" className="account-delete">{t.accountDeleteButton}</Button>
      </AccountCard>
      {deleteOpen && <DeleteAccountModal hasEmail={Boolean(user.email)} onClose={() => setDeleteOpen(false)} />}
    </>
  )
}
