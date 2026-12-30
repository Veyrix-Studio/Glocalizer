import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Footer from '../components/Footer'
import StatusPage from '../components/StatusPage'
import { buttonClass } from '../components/buttonClass'
import { useSiteLang } from '../i18n/LanguageContext'

const labels = {
  ko: { title: '테스트 결제가 완료되지 않았어요', desc: '결제가 취소되었거나 승인되지 않았어요.', goPricing: '요금제로 돌아가기', test: 'TossPayments 테스트 모드 · 실제 결제나 청구는 발생하지 않습니다.' },
  en: { title: 'Your test payment wasn’t completed', desc: 'The payment was canceled or not approved.', goPricing: 'Back to plans', test: 'TossPayments test mode · No real payment or charge occurs.' },
  ja: { title: 'テスト決済が完了しませんでした', desc: '決済がキャンセルされたか、承認されませんでした。', goPricing: 'プランに戻る', test: 'TossPaymentsテストモード · 実際の決済・請求は発生しません。' },
  zh: { title: '测试付款未完成', desc: '付款已取消或未获批准。', goPricing: '返回方案', test: 'TossPayments 测试模式 · 不会产生真实付款或扣款。' },
}

export default function PaymentFail() {
  const { lang } = useSiteLang()
  const t = labels[lang]
  const [searchParams] = useSearchParams()
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { titleRef.current?.focus() }, [])
  const code = searchParams.get('code')

  return (
    <div className="flex flex-col">
      <StatusPage
        titleRef={titleRef}
        title={t.title}
        description={searchParams.get('message') || t.desc}
        actions={<Link to="/pricing" className={buttonClass('primary', 'md', 'hover:opacity-85')}>{t.goPricing}</Link>}
        note={t.test}
      >
        {code && <p className="mt-2 text-xs break-all text-sub">{code}</p>}
      </StatusPage>
      <Footer />
    </div>
  )
}
