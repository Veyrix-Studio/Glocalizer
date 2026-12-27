import { useEffect, useState } from 'react'
import { Info, PartyPopper, Sparkles, TriangleAlert, X } from 'lucide-react'
import { useSiteLang } from '../i18n/LanguageContext'
import { maintenanceCopy } from '../i18n/maintenance'
import { NOTICE_CATEGORY_LABELS } from '../i18n/noticeCategory'
import { useSiteStatus, type NoticeCategory } from '../store/SiteStatusContext'

// 닫은 공지의 번호. 예전 고정 공지를 닫으면 '1'이 저장됐고 그 공지가 1번이라 키를 그대로 쓴다. index.html도 같은 키를 읽는다.
const DISMISSED_KEY = 'glocalizer:notice:dev-period'

const ICONS: Record<NoticeCategory, typeof Info> = { info: Info, update: Sparkles, event: PartyPopper, caution: TriangleAlert }

function loadDismissed(): string | null {
  try { return localStorage.getItem(DISMISSED_KEY) } catch { return null }
}

/**
 * 헤더 맨 위의 공지. 문구는 관리자 화면에서 정하고 번역하지 않는다.
 * 표시 여부는 <html data-notice>와 CSS가 정하고, 헤더 높이 변수도 함께 늘어난다.
 * 점검 중에는 같은 자리에 점검 안내를 보여주고 닫을 수 없게 한다.
 */
export default function NoticeBanner() {
  const { t, lang } = useSiteLang()
  const { status, notice } = useSiteStatus()
  const [dismissed, setDismissed] = useState(loadDismissed)
  const maintenance = status?.maintenance ?? false
  const visible = maintenance || (notice !== null && String(notice.version) !== dismissed)

  useEffect(() => {
    // 랜딩의 iframe 목업에는 띄우지 않는다(index.html과 같은 규칙).
    document.documentElement.toggleAttribute('data-notice', visible && window.self === window.top)
  }, [visible])

  const Icon = ICONS[notice?.category ?? 'caution']

  const dismiss = () => {
    if (!notice) return
    setDismissed(String(notice.version))
    try { localStorage.setItem(DISMISSED_KEY, String(notice.version)) } catch { /* 저장이 막혀 있어도 이번 방문에서는 닫힌다 */ }
  }

  return (
    <div className="site-notice" data-category={maintenance ? 'caution' : notice?.category} role="region" aria-label={t.noticeLabel}>
      {maintenance ? (
        <p className="site-notice-message" data-maintenance>
          <TriangleAlert aria-hidden="true" />
          <span>{maintenanceCopy[lang][status?.isAdmin ? 'adminBanner' : 'banner']}</span>
        </p>
      ) : notice && (
        <>
          <p className="site-notice-message">
            <Icon aria-hidden="true" />
            <span lang="ko"><strong className="site-notice-category">{NOTICE_CATEGORY_LABELS[notice.category]}</strong>{notice.text}</span>
          </p>
          <button type="button" className="site-notice-close" aria-label={t.noticeClose} onClick={dismiss}>
            <X aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  )
}
