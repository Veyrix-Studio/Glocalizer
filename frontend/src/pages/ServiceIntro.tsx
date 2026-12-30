import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'
import Footer from '../components/Footer'
import ShareSection from '../components/ShareSection'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSiteLang } from '../i18n/LanguageContext'
import { serviceDict } from '../i18n/service'

/** service.ts의 features와 같은 순서 */
const FEATURE_PATHS = ['/generate', '/localize', '/caption-suggest', '/review', '/archive'] as const

export default function ServiceIntro() {
  const { lang } = useSiteLang()
  const { hash, key } = useLocation()
  const s = serviceDict[lang]
  useDocumentMeta(s.title, s.intro)

  useEffect(() => {
    if (hash !== '#service-workflow') return
    const frame = requestAnimationFrame(() => {
      document.getElementById('service-workflow')?.scrollIntoView({ block: 'start', behavior: 'auto' })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, key])

  return (
    <div className="service-page" data-lang={lang}>
      <main id="main-content" tabIndex={-1}>
        <div className="service-hero">
          <h1>{s.title}</h1>
          <p>{s.intro}</p>
          <Link to="/dashboard" className={buttonClass('primary', 'lg', 'hover:opacity-85')}>{s.start}</Link>
          <small>{s.account}</small>
        </div>

        <section aria-labelledby="service-features">
          <h2 id="service-features">{s.heading}</h2>
          {s.features.map((feature, index) => (
            <article key={feature.title} className="service-row">
              <div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <Link to={FEATURE_PATHS[index]} className="ui-link">{feature.action}</Link>
              </div>
              <ul>{feature.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
            </article>
          ))}
        </section>

        <section aria-labelledby="service-workflow">
          <h2 id="service-workflow">{s.workflow}</h2>
          <ol className="service-steps">
            {s.steps.map((step, index) => <li key={step.title}><h3><span aria-hidden="true">{index + 1}</span>{step.title}</h3><p>{step.description}</p></li>)}
          </ol>
        </section>

        <section className="service-row" aria-labelledby="service-faq">
          <h2 id="service-faq">{s.faqTitle}</h2>
          <div className="service-faq">
            {s.faq.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
          </div>
        </section>

        <section className="service-row" aria-labelledby="service-notes">
          <h2 id="service-notes">{s.notesTitle}</h2>
          <div>
            <ul>{s.notes.map(note => <li key={note}>{note}</li>)}</ul>
            <Link to="/dashboard" className={buttonClass('secondary', 'md', 'mt-7 hover:bg-hover')}>{s.start}</Link>
          </div>
        </section>

        <ShareSection />
      </main>
      <Footer />
    </div>
  )
}
