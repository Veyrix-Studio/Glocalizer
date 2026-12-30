import { useEffect, useState } from 'react'
import { Info, Megaphone, PartyPopper, TriangleAlert, X } from 'lucide-react'
import { useSiteLang } from '../i18n/LanguageContext'
import { maintenanceCopy } from '../i18n/maintenance'
import { NOTICE_CATEGORY_LABELS } from '../i18n/noticeCategory'
import { loadDismissedNotice, saveDismissedNotice } from '../lib/noticeDismissed'
import { useAuth } from '../store/AuthContext'
import { useSiteStatus, type NoticeCategory } from '../store/SiteStatusContext'

const ICONS: Record<NoticeCategory, typeof Info> = { info: Info, update: Megaphone, event: PartyPopper, caution: TriangleAlert }

/**
 * 헤더 맨 위의 공지. 문구는 관리자 화면에서 정하고 번역하지 않는다.
 * 표시 여부는 <html data-notice>와 CSS가 정하고, 헤더 높이 변수도 함께 늘어난다.
 * 로그인하면 공지는 헤더의 알림 창으로 옮겨 가고 여기에는 뜨지 않는다.
 * 점검 중에는 로그인과 상관없이 같은 자리에 점검 안내를 보여주고 닫을 수 없게 한다.
 */
export default function NoticeBanner() {
  const { t, lang } = useSiteLang()
  const { status, notice } = useSiteStatus()
  const { isAuthenticated } = useAuth()
  const [dismissed, setDismissed] = useState(loadDismissedNotice)
  const maintenance = status?.maintenance ?? false
  const visible = maintenance || (!isAuthenticated && notice !== null && String(notice.version) !== dismissed)

  // 로그인한 동안 알림 창에서 읽은 공지를 로그아웃한 뒤 다시 띄우지 않는다.
  useEffect(() => setDismissed(loadDismissedNotice()), [isAuthenticated])

  useEffect(() => {
    // 랜딩의 iframe 목업에는 띄우지 않는다(index.html과 같은 규칙).
    document.documentElement.toggleAttribute('data-notice', visible && window.self === window.top)
  }, [visible])

  const Icon = ICONS[notice?.category ?? 'caution']

  const dismiss = () => {
    if (!notice) return
    setDismissed(String(notice.version))
    saveDismissedNotice(notice.version)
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
