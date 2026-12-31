import { Check } from 'lucide-react'
import { useState } from 'react'
import { accountCopy } from '../i18n/account'
import { useSiteLang } from '../i18n/LanguageContext'
import { loadDefaultTargetLangCodes, saveDefaultTargetLangCodes } from '../lib/defaultLanguages'
import { LANGUAGES } from '../store/uploads'
import { AccountCard } from './AccountCard'

/** 새 작업에서 미리 선택해 둘 번역 언어. 이 브라우저에만 저장한다. */
export default function DefaultTargetLanguages() {
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  const [codes, setCodes] = useState(loadDefaultTargetLangCodes)

  const toggle = (code: string) => {
    const next = codes.includes(code) ? codes.filter(item => item !== code) : [...codes, code]
    setCodes(next)
    saveDefaultTargetLangCodes(next)
  }

  return (
    <AccountCard title={t.accountDefaultLangsTitle} description={t.accountDefaultLangsDesc}>
      <div className="account-chips">
        {LANGUAGES.map(language => {
          const selected = codes.includes(language.code)
          return (
            <button key={language.code} type="button" aria-pressed={selected} onClick={() => toggle(language.code)}>
              {selected && <Check aria-hidden="true" />}
              <span>{language.label}</span>
            </button>
          )
        })}
      </div>
    </AccountCard>
  )
}
