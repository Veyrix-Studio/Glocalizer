import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSiteLang } from '../i18n/LanguageContext'
import { legalUi } from '../i18n/legalUi'
import { LEGAL_CONTACT } from '../i18n/legal'
import Footer from '../components/Footer'
import { buttonClass } from '../components/buttonClass'

export default function Support() {
  const { lang } = useSiteLang()
  const copy = legalUi[lang]
  useDocumentMeta(copy.supportTitle, copy.supportDescription)

  return (
    <div className="flex min-h-svh flex-col">
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[648px] flex-1 px-4 pt-8 pb-18 sm:px-6 sm:pt-16 sm:pb-30">
        <h1 className="page-title">{copy.supportTitle}</h1>
        <p className="mt-2 text-sub">{copy.supportDescription}</p>
        <section className="mt-10 border-t border-line pt-7">
          <h2 className="text-lg font-bold">{copy.supportEmail}</h2>
          <p className="mt-1 text-sub">{copy.supportEmailHint}</p>
          <a href={`mailto:${LEGAL_CONTACT}`} className={buttonClass('primary', 'md', 'mt-5 hover:opacity-85')}>{LEGAL_CONTACT}</a>
        </section>
      </main>
      <Footer />
    </div>
  )
}
