import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import { useTheme } from '../../store/ThemeContext'
import { AccountCard } from '../AccountCard'
import DefaultTargetLanguages from '../DefaultTargetLanguages'
import LanguagePicker from '../LanguagePicker'

/** 사이트 언어, 화면 테마, 기본 번역 언어. */
export default function PreferencesPanel() {
  const { theme, toggleTheme } = useTheme()
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  return (
    <>
      <AccountCard title={t.accountLanguageTitle} description={t.accountLanguageDesc} action={<div className="account-language"><LanguagePicker /></div>} />
      <AccountCard
        title={t.accountThemeTitle}
        description={t.accountThemeDesc}
        action={(
          <div role="group" aria-label={t.accountThemeTitle} className="account-segment">
            {([['light', t.accountThemeLight], ['dark', t.accountThemeDark]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={theme === value} onClick={() => { if (theme !== value) toggleTheme() }}>{label}</button>
            ))}
          </div>
        )}
      />
      <DefaultTargetLanguages />
    </>
  )
}
