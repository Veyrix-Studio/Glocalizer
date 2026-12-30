import { useEffect, useMemo, useRef, useState } from 'react'
import { useLottie } from 'lottie-react'
import { Check, Loader2 } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import StatusPage from '../components/StatusPage'
import { buttonClass } from '../components/buttonClass'
import paymentSuccessAnimation from '../assets/icons/payment-success.json'
import Footer from '../components/Footer'
import { useSiteLang } from '../i18n/LanguageContext'
import { confirmPayment } from '../lib/api'
import { requestErrorMessage, RequestError } from '../lib/requestError'
import '../payment.css'

const labels = {
  ko: {
    confirming: '테스트 결제를 확인하고 있어요…',
    doneTitle: '크리에이터 멤버십 결제가 완료됐어요', doneDesc: '실제 청구 없이 크리에이터 멤버십이 활성화됐어요.',
    receipt: '결제 내역', amount: '결제 금액', period: '이용 기간', periodValue: '승인일로부터 30일',
    order: '주문번호', status: '처리 상태', done: '완료', testNote: '테스트 결제이며 실제 청구가 발생하지 않습니다.',
    goDashboard: '워크스페이스로 이동', goPricing: '요금제로 돌아가기', retry: '승인 확인 다시 시도',
    failTitle: '결제 확인을 마치지 못했어요', failDesc: '결제 상태를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.',
  },
  en: {
    confirming: 'Confirming your test payment…',
    doneTitle: 'Creator membership payment complete', doneDesc: 'Your creator membership is active. No real charge was made.',
    receipt: 'Payment details', amount: 'Amount', period: 'Access period', periodValue: '30 days from approval',
    order: 'Order number', status: 'Status', done: 'Complete', testNote: 'This is a test payment. No real charge will occur.',
    goDashboard: 'Go to workspace', goPricing: 'Back to plans', retry: 'Retry approval check',
    failTitle: 'We couldn’t finish confirming the payment', failDesc: 'We could not verify the payment status. Please try again shortly.',
  },
  ja: {
    confirming: 'テスト決済を確認しています…',
    doneTitle: 'クリエイターメンバーシップの決済が完了しました', doneDesc: '実際の請求なしでクリエイターメンバーシップが有効になりました。',
    receipt: '決済内容', amount: '決済金額', period: '利用期間', periodValue: '承認日から30日間',
    order: '注文番号', status: '処理状態', done: '完了', testNote: 'テスト決済です。実際の請求は発生しません。',
    goDashboard: 'ワークスペースへ', goPricing: 'プランに戻る', retry: '承認確認を再試行',
    failTitle: '決済確認を完了できませんでした', failDesc: '決済状態を確認できませんでした。しばらくしてから再試行してください。',
  },
  zh: {
    confirming: '正在确认测试付款…',
    doneTitle: '创作者会员付款已完成', doneDesc: '创作者会员已启用，不会产生真实扣款。',
    receipt: '付款详情', amount: '付款金额', period: '使用期限', periodValue: '付款批准后30天',
    order: '订单号', status: '处理状态', done: '已完成', testNote: '这是测试付款，不会产生真实扣款。',
    goDashboard: '前往工作空间', goPricing: '返回方案', retry: '重试付款确认',
    failTitle: '未能完成付款确认', failDesc: '无法确认付款状态。请稍后重试。',
  },
}

function PaymentSuccessAnimation({ prefersReducedMotion }: { prefersReducedMotion: boolean }) {
  const { View } = useLottie({ animationData: paymentSuccessAnimation, autoplay: !prefersReducedMotion, loop: true }, { width: '100%', height: '100%' })

  return prefersReducedMotion
    ? <span className="payment-success-static-mark" aria-hidden="true"><Check size={40} strokeWidth={2.4} /></span>
    : <>{View}</>
}

type PaymentConfirmationRequest = { key: string; promise: Promise<void> }

export default function PaymentSuccess() {
  const { lang } = useSiteLang()
  const t = labels[lang]
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState<'confirming' | 'done' | 'error'>('confirming')
  const [attempt, setAttempt] = useState(0)
  const [canRetry, setCanRetry] = useState(false)
  const resultRef = useRef<HTMLHeadingElement>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const confirmationRequest = useRef<PaymentConfirmationRequest | null>(null)
  const paymentKey = searchParams.get('paymentKey')
  const orderId = searchParams.get('orderId') ?? ''
  const amount = Number(searchParams.get('amount'))
  const hasPaymentDetails = Boolean(orderId && Number.isSafeInteger(amount) && amount > 0)
  const formattedAmount = useMemo(() => {
    if (!hasPaymentDetails) return '-'
    const locale = lang === 'ko' ? 'ko-KR' : lang === 'ja' ? 'ja-JP' : lang === 'zh' ? 'zh-CN' : 'en-US'
    return `${new Intl.NumberFormat(locale).format(amount)}${lang === 'ko' ? '원' : ' KRW'}`
  }, [amount, hasPaymentDetails, lang])
  const displayOrderId = orderId.length > 24 ? `${orderId.slice(0, 20)}…` : orderId

  useEffect(() => { if (status !== 'confirming') resultRef.current?.focus() }, [status])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = () => setPrefersReducedMotion(mediaQuery.matches)
    updateMotionPreference()
    mediaQuery.addEventListener?.('change', updateMotionPreference)
    return () => mediaQuery.removeEventListener?.('change', updateMotionPreference)
  }, [])

  useEffect(() => {
    if (!paymentKey || !orderId || !Number.isSafeInteger(amount) || amount <= 0) {
      setStatus('error')
      return
    }
    let active = true
    const requestKey = `${paymentKey}:${orderId}:${amount}`
    const existingRequest = confirmationRequest.current
    const request = existingRequest?.key === requestKey
      ? existingRequest.promise
      : confirmPayment({ paymentKey, orderId, amount })
    if (!existingRequest || existingRequest.key !== requestKey) {
      confirmationRequest.current = { key: requestKey, promise: request }
    }
    request
      .then(() => { if (active) setStatus('done') })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(requestErrorMessage(error, lang, t.failTitle))
        setCanRetry(!(error instanceof RequestError) || error.code === 'PAYMENT_CONFIRM_IN_PROGRESS' || error.status === 0 || error.status >= 500)
        setStatus('error')
      })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  const backLink = <Link to="/pricing" className="ui-link">{t.goPricing}</Link>

  return (
    <div className="flex flex-col">
      {/* 상태가 바뀌면 새로 그려, 옮겨 간 초점이 새 제목을 읽게 한다. */}
      {status === 'confirming' && <StatusPage
        key="confirming"
        role="status"
        icon={<Loader2 className="status-page-spinner" aria-hidden="true" />}
        titleRef={resultRef}
        title={t.confirming}
        links={backLink}
        note={t.testNote}
      />}
      {status === 'done' && <StatusPage
        key="done"
        icon={<div className="payment-success-mark" aria-hidden="true"><PaymentSuccessAnimation prefersReducedMotion={prefersReducedMotion} /></div>}
        titleRef={resultRef}
        title={t.doneTitle}
        description={t.doneDesc}
        actions={<Button onClick={() => navigate('/dashboard')}>{t.goDashboard}</Button>}
        links={backLink}
        note={t.testNote}
      >
        <div className="payment-receipt">
          <h2>{t.receipt}</h2>
          <dl>
            <div><dt>{t.amount}</dt><dd className="payment-receipt-amount">{formattedAmount}</dd></div>
            <div><dt>{t.period}</dt><dd>{t.periodValue}</dd></div>
            <div><dt>{t.order}</dt><dd title={orderId}>{displayOrderId || '-'}</dd></div>
            <div><dt>{t.status}</dt><dd className="payment-receipt-status"><Check size={16} strokeWidth={2.6} aria-hidden="true" />{t.done}</dd></div>
          </dl>
        </div>
      </StatusPage>}
      {status === 'error' && <StatusPage
        key="error"
        role="alert"
        titleRef={resultRef}
        title={t.failTitle}
        description={errorMessage || t.failDesc}
        actions={<>
          <Link to="/pricing" className={canRetry ? buttonClass('outline', 'md', 'hover:bg-hover') : buttonClass('primary', 'md', 'hover:opacity-85')}>{t.goPricing}</Link>
          {canRetry && <Button onClick={() => { confirmationRequest.current = null; setStatus('confirming'); setCanRetry(false); setAttempt(value => value + 1) }}>{t.retry}</Button>}
        </>}
        note={t.testNote}
      />}
      <Footer showPaymentAttribution />
    </div>
  )
}
