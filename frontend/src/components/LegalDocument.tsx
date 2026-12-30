import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSiteLang } from '../i18n/LanguageContext'
import { LEGAL_CONTACT, type LegalCopy } from '../i18n/legal'
import { legalUi } from '../i18n/legalUi'
import { NavLink } from 'react-router-dom'
import Footer from './Footer'

export default function LegalDocument({ document: { title, description, sections }, effective }: { document: LegalCopy; effective: string }) {
  useDocumentMeta(title, description)
  const { lang } = useSiteLang()
  const copy = legalUi[lang]
  const effectiveDate = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(effective))
  return (
    <div className="flex min-h-svh flex-col">
      {/* 본문은 한 줄 65~75자가 되는 600px. 넓은 화면에서는 목차가 오른쪽에 따라다닌다. */}
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[648px] flex-1 px-4 pt-6 pb-18 sm:px-6 sm:pt-12 sm:pb-30 lg:max-w-[968px]">
        <article className="lg:grid lg:grid-cols-[minmax(0,600px)_240px] lg:justify-between">
          <div>
            <nav aria-label={copy.policies} className="flex flex-wrap gap-x-6 border-b border-line">
              {[['/privacy', copy.privacy], ['/terms', copy.terms]].map(([to, label]) => (
                <NavLink key={to} to={to} className={({ isActive }) => `-mb-px inline-flex min-h-12 items-center border-b-2 text-[15px] ${isActive ? 'border-ink font-bold text-ink' : 'border-transparent text-sub hover:text-ink'}`}>{label}</NavLink>
              ))}
            </nav>
            <h1 className="page-title mt-8">{title}</h1>
            <p className="mt-2 text-sub">{description}</p>
            <p className="mt-3 text-sm text-sub">{copy.effective}: <time dateTime={effective}>{effectiveDate}</time></p>
          </div>

          <nav aria-label={copy.contents} className="mt-8 rounded-panel bg-surface px-5 pt-5 pb-3 lg:sticky lg:top-[calc(var(--site-header-height)+32px)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-start lg:bg-transparent lg:p-0">
            <h2 className="text-[15px] font-bold">{copy.contents}</h2>
            <ol className="mt-1">
              {sections.map((section, index) => <li key={section.title}><a href={`#legal-section-${index}`} className="flex min-h-11 items-center gap-2 py-1.5 text-sm text-sub hover:text-ink"><span className="tabular-nums">{index + 1}.</span>{section.title}</a></li>)}
            </ol>
          </nav>

          <div className="lg:col-start-1">
            {sections.map((section, index) => (
              <section key={section.title} aria-labelledby={`legal-section-${index}`} className="mt-12">
                <h2 id={`legal-section-${index}`} className="scroll-mt-[calc(var(--site-header-height)+24px)] text-xl font-bold tracking-tight">
                  {index + 1}. {section.title}
                </h2>
                <div className="mt-3 space-y-3 leading-7 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2">
                  {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </section>
            ))}
            <p className="mt-12 border-t border-line pt-5 text-sm break-words text-sub">
              {copy.contact}: <a className="ui-link" href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  )
}
