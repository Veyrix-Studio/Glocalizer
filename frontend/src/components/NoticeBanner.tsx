import { useEffect } from 'react'
import { TriangleAlert, X } from 'lucide-react'
import { useSiteLang } from '../i18n/LanguageContext'
import { maintenanceCopy } from '../i18n/maintenance'
import { useSiteStatus } from '../store/SiteStatusContext'

// index.html의 인라인 스크립트와 같은 키. 공지 내용이 바뀌면 둘 다 새 키로 바꾼다.
const STORAGE_KEY = 'glocalizer:notice:dev-period'

function wasDismissed(): boolean {
  try { return Boolean(localStorage.getItem(STORAGE_KEY)) } catch { return false }
}

/**
 * 헤더 맨 위의 공지. 표시 여부는 <html data-notice>와 CSS가 정하고, 헤더 높이 변수도 함께 늘어난다.
 * 점검 중에는 같은 자리에 점검 안내를 보여주고 닫을 수 없게 한다.
 */
export default function NoticeBanner() {
  const { t, lang } = useSiteLang()
  const { status } = useSiteStatus()
  const maintenance = status?.maintenance ?? false

  useEffect(() => {
    // 랜딩의 iframe 목업에는 띄우지 않는다(index.html과 같은 규칙).
    if (!maintenance || window.self !== window.top) return
    document.documentElement.setAttribute('data-notice', '')
    return () => { if (wasDismissed()) document.documentElement.removeAttribute('data-notice') }
  }, [maintenance])

  const dismiss = () => {
    document.documentElement.removeAttribute('data-notice')
    try { localStorage.setItem(STORAGE_KEY, '1') } catch { /* 저장이 막혀 있어도 이번 방문에서는 닫힌다 */ }
  }

  return (
    <div className="site-notice" role="region" aria-label={t.noticeLabel}>
      <p className="site-notice-message" data-maintenance={maintenance || undefined}>
        <TriangleAlert aria-hidden="true" />
        <span>{maintenance ? maintenanceCopy[lang][status?.isAdmin ? 'adminBanner' : 'banner'] : t.noticeDevPeriod}</span>
      </p>
      {!maintenance && (
        <button type="button" className="site-notice-close" aria-label={t.noticeClose} onClick={dismiss}>
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
