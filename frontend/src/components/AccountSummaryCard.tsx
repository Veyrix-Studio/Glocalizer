import { accountCopy } from '../i18n/account'
import { useSiteLang } from '../i18n/LanguageContext'
import { getAccountSummary } from '../lib/authApi'
import { AccountCard, CardLoadFailed, CardSkeleton } from './AccountCard'
import { useAccountResource } from './useAccountResource'

/** 지금까지 만든 프로젝트 수와 마지막 작업 시각. */
export default function AccountSummaryCard() {
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  const { data, failed, reload } = useAccountResource(getAccountSummary)
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' })
  const rows: [string, string | number][] = data ? [
    [t.accountSummaryProjects, data.projectCount],
    [t.accountSummaryCompleted, data.completedProjectCount],
    [t.accountSummaryImages, data.totalImagesLocalized],
    [t.accountSummaryDownloads, data.totalDownloads],
    [t.accountSummaryLastActivity, data.lastActivityAt ? date.format(new Date(data.lastActivityAt)) : t.accountSummaryNone],
  ] : []

  return (
    <AccountCard title={t.accountSummaryTitle}>
      {failed && <CardLoadFailed onRetry={() => void reload()} />}
      {!data && !failed && <CardSkeleton label={t.accountSessionsLoading} />}
      {data && <dl className="account-facts">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    </AccountCard>
  )
}
