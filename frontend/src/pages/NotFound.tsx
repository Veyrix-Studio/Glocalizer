import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Footer from '../components/Footer'
import StatusPage from '../components/StatusPage'
import { useSiteLang } from '../i18n/LanguageContext'

const bubble = { ko: '여긴 어디?', en: 'Where am I?', ja: 'ここはどこ？', zh: '这是哪儿？' }

export default function NotFound() {
  const navigate = useNavigate()
  const { t, lang } = useSiteLang()

  return (
    <div className="flex flex-col">
      <StatusPage
        bubble={bubble[lang]}
        title={t.nfTitle}
        description={t.nfDesc}
        actions={<Button onClick={() => navigate('/')}>{t.nfHome}</Button>}
      />
      <Footer />
    </div>
  )
}
