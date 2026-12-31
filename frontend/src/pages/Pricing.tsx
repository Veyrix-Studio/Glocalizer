import { Check, ChevronDown, Info } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import PaymentPreview from './PaymentPreview'
import MaintenanceGate from '../components/MaintenanceGate'
import Footer from '../components/Footer'
import { buttonClass } from '../components/buttonClass'
import { useSiteLang } from '../i18n/LanguageContext'
import { pricingCopy } from '../i18n/pricing'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import '../pricing.css'

export default function Pricing() {
  const [searchParams] = useSearchParams()
  const { lang } = useSiteLang()
  const copy = pricingCopy[lang]
  useDocumentMeta({ ko: '멤버십 가격', en: 'Membership pricing', ja: 'メンバーシップ料金', zh: '会员价格' }[lang], copy.intro)

  if (searchParams.get('checkout') === 'creator') return <MaintenanceGate><PaymentPreview /></MaintenanceGate>

  return (
    <div className="pricing-page flex min-h-svh flex-col bg-card">
      <main id="main-content" tabIndex={-1} className="pricing-main">
        <section className="pricing-intro" aria-labelledby="pricing-title">
          <h1 id="pricing-title">{copy.title.split('\n').map((line, i) => <span key={line}>{i > 0 && <br />}<span>{line}</span></span>)}</h1>
          <p className="pricing-lead">{copy.intro}</p>
          <p className="pricing-notice" id="pricing-notice"><Info size={20} strokeWidth={1.8} aria-hidden="true" /><span>{copy.notice}</span></p>
        </section>

        <section className="pricing-plans" aria-labelledby="pricing-title" aria-describedby="pricing-notice">
          {copy.plans.map((plan, i) => (
            <article className={`pricing-card ${i === 1 ? 'pricing-card-featured' : ''}`} key={plan.name}>
              <div className="pricing-card-tag">{i === 1 ? <span className="pricing-recommended">{copy.recommended}</span> : <span>{copy.pending}</span>}</div>
              <h2>{plan.name}</h2>
              <p className="pricing-description">{plan.description}</p>
              <div className={`pricing-amount ${i === 2 ? 'pricing-amount-custom' : ''}`}><strong>{plan.price}</strong><span>{plan.unit}</span></div>
              <ul>{plan.features.map(feature => <li key={feature}><Check size={16} strokeWidth={2.6} aria-hidden="true" /><span>{feature}</span></li>)}</ul>
              <Link to={i === 1 ? '/pricing?checkout=creator' : plan.to} className={i === 1 ? buttonClass('primary', 'md', 'hover:opacity-85') : buttonClass('outline', 'md', 'hover:bg-hover')}>{i === 1 ? { ko: '테스트 결제 시작', en: 'Start test payment', ja: 'テスト決済を開始', zh: '开始测试付款' }[lang] : plan.cta}</Link>
            </article>
          ))}
        </section>

        <aside className="pricing-help">
          <div><h2>{copy.helpTitle}</h2><p>{copy.helpText}</p></div>
          <Link to="/support" className="ui-link">{copy.helpLink}</Link>
        </aside>

        <section className="pricing-faq" aria-labelledby="pricing-faq-title">
          <h2 id="pricing-faq-title">{copy.faqTitle}</h2>
          <div className="pricing-faq-list">{copy.faqs.map(({ q, a }) => <details key={q}><summary>{q}<ChevronDown size={20} strokeWidth={1.8} aria-hidden="true" /></summary><p>{a}</p></details>)}</div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
