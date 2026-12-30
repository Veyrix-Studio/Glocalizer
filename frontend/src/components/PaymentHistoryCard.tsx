import { accountCopy } from '../i18n/account'
import { useSiteLang } from '../i18n/LanguageContext'
import { getPayments, type PaymentRecord } from '../lib/authApi'
import { AccountCard, CardLoadFailed, CardSkeleton } from './AccountCard'
import { useAccountResource } from './useAccountResource'
import { useInViewOnce } from './useInView'

const STATUS_STYLE: Record<PaymentRecord['status'], string> = {
  done: 'is-done',
  processing: '',
  failed: 'is-failed',
  canceled: '',
}

/** 최근 결제 내역. 결제 키·승인 원문은 서버가 내려주지 않는다. */
export default function PaymentHistoryCard() {
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  // 플랜 묶음을 열 때 불러온다. 설정 페이지를 열 때 동시에 나가는 요청을 줄인다.
  const [cardRef, inView] = useInViewOnce<HTMLElement>()
  const { data, failed, reload } = useAccountResource(getPayments, inView)
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' })
  const won = new Intl.NumberFormat(lang, { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 })
  const statusLabel: Record<PaymentRecord['status'], string> = {
    done: t.accountPaymentDone,
    processing: t.accountPaymentProcessing,
    failed: t.accountPaymentFailed,
    canceled: t.accountPaymentCanceled,
  }

  return (
    <AccountCard sectionRef={cardRef} title={t.accountPaymentsTitle} description={t.accountPaymentsTestNote}>
      {failed && <CardLoadFailed onRetry={() => void reload()} />}
      {!data && !failed && <CardSkeleton label={t.accountSessionsLoading} />}
      {data && (data.length === 0 ? (
        <p className="account-empty">{t.accountPaymentsEmpty}</p>
      ) : (
        <ul className="account-list">
          {data.map(payment => (
            <li key={payment.orderId}>
              <p>
                <b>{payment.planName}</b>
                <small>{date.format(new Date(payment.approvedAt ?? payment.createdAt))}{payment.method ? ` · ${payment.method}` : ''}</small>
              </p>
              <p className="account-amount">
                <b>{won.format(payment.amount)}</b>
                <small className={STATUS_STYLE[payment.status]}>{statusLabel[payment.status]}</small>
              </p>
            </li>
          ))}
        </ul>
      ))}
    </AccountCard>
  )
}
