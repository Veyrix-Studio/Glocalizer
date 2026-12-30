import { ChevronDown, Globe } from 'lucide-react'
import { useSiteLang } from '../i18n/LanguageContext'
import { legalUi } from '../i18n/legalUi'
import { SITE_LANGS, type SiteLang } from '../i18n/translations'

/** 바닥글의 언어 선택. 바닥글은 넘친 부분을 자르므로 목록은 브라우저 기본 창을 쓴다. */
export default function LanguagePicker() {
  const { lang, setLang } = useSiteLang()
  return (
    <label className="language-picker">
      <Globe aria-hidden="true" />
      <span className="sr-only">{legalUi[lang].language}</span>
      <select value={lang} onChange={event => setLang(event.target.value as SiteLang)}>
        {SITE_LANGS.map(item => <option key={item.code} value={item.code} lang={item.code}>{item.label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" />
    </label>
  )
}

/** 메뉴 안의 언어 선택. 네 언어를 한눈에 보여준다. */
export function LanguageChoice() {
  const { lang, setLang } = useSiteLang()
  return (
    <div className="language-choice" role="group" aria-label={legalUi[lang].language}>
      {SITE_LANGS.map(item => (
        <button key={item.code} type="button" lang={item.code} aria-pressed={item.code === lang} onClick={() => setLang(item.code)}>{item.label}</button>
      ))}
    </div>
  )
}
