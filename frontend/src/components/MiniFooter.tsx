import { Link } from 'react-router-dom'
import { useSiteLang } from '../i18n/LanguageContext'
import { legalUi } from '../i18n/legalUi'
import LanguagePicker from './LanguagePicker'

/** 큰 바닥글이 없는 화면의 작은 바닥글. 로그인 전에는 여기서 언어를 바꾼다. */
export default function MiniFooter() {
  const { lang } = useSiteLang()
  const copy = legalUi[lang]
  return (
    <footer className="mini-footer">
      <nav aria-label={copy.footerLinks}>
        <Link to="/privacy">{copy.privacy}</Link>
        <Link to="/terms">{copy.terms}</Link>
      </nav>
      <LanguagePicker />
    </footer>
  )
}
