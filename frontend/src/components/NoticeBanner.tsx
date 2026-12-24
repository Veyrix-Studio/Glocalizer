import { TriangleAlert, X } from 'lucide-react'
import { useSiteLang } from '../i18n/LanguageContext'

// index.html의 인라인 스크립트와 같은 키. 공지 내용이 바뀌면 둘 다 새 키로 바꾼다.
const STORAGE_KEY = 'glocalizer:notice:dev-period'

/** 헤더 맨 위의 공지. 표시 여부는 <html data-notice>와 CSS가 정하고, 헤더 높이 변수도 함께 늘어난다. */
export default function NoticeBanner() {
  const { t } = useSiteLang()

  const dismiss = () => {
    document.documentElement.removeAttribute('data-notice')
    try { localStorage.setItem(STORAGE_KEY, '1') } catch { /* 저장이 막혀 있어도 이번 방문에서는 닫힌다 */ }
  }

  return (
    <div className="site-notice" role="region" aria-label={t.noticeLabel}>
      <p className="site-notice-message">
        <TriangleAlert aria-hidden="true" />
        <span>{t.noticeDevPeriod}</span>
      </p>
      <button type="button" className="site-notice-close" aria-label={t.noticeClose} onClick={dismiss}>
        <X aria-hidden="true" />
      </button>
    </div>
  )
}
