import { useNavigate } from 'react-router-dom'
import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import { AccountCard } from '../AccountCard'
import Button from '../Button'
import PaymentHistoryCard from '../PaymentHistoryCard'

/** 이용 중인 플랜과 결제 내역. */
export default function PlanPanel() {
  const navigate = useNavigate()
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  return (
    <>
      <AccountCard title={t.accountPlanStatus} description={t.accountPlanDesc}>
        <div className="account-actions">
          <Button onClick={() => navigate('/pricing')}>{t.accountPlanPricing}</Button>
          <Button disabled variant="outline">{t.accountPlanManage}, {t.accountPlanComingSoon}</Button>
        </div>
      </AccountCard>
      <PaymentHistoryCard />
    </>
  )
}
