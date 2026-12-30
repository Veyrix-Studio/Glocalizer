import { Bell, Globe2, Loader2, Megaphone, SmilePlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { usePopover } from '../hooks/usePopover'
import { alertsCopy } from '../i18n/alerts'
import { experienceCopy } from '../i18n/experience'
import { useSiteLang } from '../i18n/LanguageContext'
import { NOTICE_CATEGORY_LABELS } from '../i18n/noticeCategory'
import type { CloudProject } from '../lib/api'
import { thumbnailImage, type GenerationProject } from '../lib/generationApi'
import { loadDismissedNotice, saveDismissedNotice } from '../lib/noticeDismissed'
import { failedImageCount, generationTotal, isUnread, listedAlerts, type ProjectAlert } from '../lib/projectAlerts'
import type { LibraryProject } from '../lib/projectLibrary'
import { useProjects } from '../store/ProjectsContext'
import { useSiteStatus } from '../store/SiteStatusContext'
import Button from './Button'

const count = (text: string, n: number) => text.replace('{n}', String(n)).replace(/\b1 images\b/, '1 image')

function Picture({ project }: { project: LibraryProject }) {
  const cloud = project.kind === 'localization'
  const url = cloud ? (project.source as CloudProject).thumbnailUrl : thumbnailImage(project.source as GenerationProject)?.url
  const Icon = cloud ? Globe2 : SmilePlus
  return <span className="site-alert-picture">{url ? <img src={url} alt="" loading="lazy" decoding="async" /> : <Icon aria-hidden="true" />}</span>
}

/** 헤더의 종. 진행 중인 작업, 끝난 작업, 확인이 필요한 작업과 서비스 공지를 보여준다. */
export default function Notifications() {
  const { lang } = useSiteLang()
  const copy = alertsCopy[lang]
  const { notice } = useSiteStatus()
  const { alerts, read, unread, markAllRead, open: openProject, opening, failed, loading, refresh } = useProjects()
  const { key } = useLocation()
  const [open, setOpen] = useState(false)
  const [dismissed, setDismissed] = useState(loadDismissedNotice)
  const ref = usePopover<HTMLDivElement>(open, () => setOpen(false))
  useEffect(() => setOpen(false), [key])

  const noticeUnread = notice !== null && String(notice.version) !== dismissed
  const total = unread + (noticeUnread ? 1 : 0)
  const listed = listedAlerts(alerts, read)

  const readNotice = () => {
    if (!notice) return
    setDismissed(String(notice.version))
    saveDismissedNotice(notice.version)
  }
  const text = ({ kind, project }: ProjectAlert) => {
    const generation = project.kind === 'generation'
    switch (kind) {
      case 'running': return generation
        ? copy.runningGeneration.replace('{n}', String(project.imageCount)).replace('{total}', String(generationTotal(project.source as GenerationProject)))
        : count(copy.runningLocalization, project.imageCount)
      case 'ready': return generation ? count(copy.readyGeneration, project.imageCount) : copy.readyLocalization
      case 'attention': return generation ? count(copy.attentionGeneration, failedImageCount(project)) : copy.attentionLocalization
      case 'completed': return count(copy.completed, project.imageCount)
    }
  }

  return (
    <div ref={ref} className="site-pop-anchor">
      <button
        type="button"
        className="site-icon-button site-bell"
        aria-label={total ? `${copy.title}, ${copy.unread.replace('{n}', String(total))}` : copy.title}
        aria-expanded={open}
        aria-controls="site-alerts"
        onClick={() => {
          // 다른 기기에서 끝난 작업도 보이도록 열 때 한 번 새로 받는다.
          if (!open && !loading) refresh()
          setOpen(!open)
        }}
      >
        <Bell aria-hidden="true" />
        {total > 0 && <i className="site-dot" />}
      </button>
      {open && (
        <section id="site-alerts" className="site-pop site-alerts" aria-label={copy.title}>
          <header>
            <h2>{copy.title}</h2>
            {total > 0 && <button type="button" onClick={() => { markAllRead(); readNotice() }}>{copy.readAll}</button>}
          </header>
          <div className="site-alerts-list">
            {failed.length > 0 && !loading && (
              <div className="site-alerts-state" role="alert"><p>{copy.failed}</p><Button variant="outline" size="sm" onClick={refresh}>{experienceCopy[lang].retry}</Button></div>
            )}
            {notice && (
              <button type="button" className="site-alert" data-unread={noticeUnread || undefined} onClick={readNotice}>
                <span className="site-alert-picture"><Megaphone aria-hidden="true" /></span>
                <span className="site-alert-text" lang="ko"><b>{notice.text}</b><small>{NOTICE_CATEGORY_LABELS[notice.category]}</small></span>
                {noticeUnread && <i className="site-dot"><span className="sr-only">{copy.unreadOne}</span></i>}
              </button>
            )}
            {listed.map(alert => {
              const { project, kind, id } = alert
              const total = project.kind === 'generation' ? generationTotal(project.source as GenerationProject) : 0
              return (
                <button key={id} type="button" className="site-alert" data-kind={kind} data-unread={isUnread(alert, read) || undefined} disabled={opening !== null} onClick={() => { void openProject(project) }}>
                  <Picture project={project} />
                  <span className="site-alert-text">
                    <b>{project.name}</b>
                    <small>{text(alert)}</small>
                    {kind === 'running' && total > 0 && <span className="ui-progress" aria-hidden="true"><i style={{ width: `${Math.min(100, project.imageCount / total * 100)}%` }} /></span>}
                  </span>
                  {opening === project.key ? <Loader2 className="site-alert-spinner animate-spin" aria-hidden="true" /> : isUnread(alert, read) && <i className="site-dot"><span className="sr-only">{copy.unreadOne}</span></i>}
                </button>
              )
            })}
            {!notice && !listed.length && !failed.length && (
              loading
                ? <div className="site-alerts-state" role="status"><Loader2 className="animate-spin" aria-hidden="true" /><span className="sr-only">{experienceCopy[lang].loading}</span></div>
                : <div className="site-alerts-state"><p><b>{copy.empty}</b><br />{copy.emptyHint}</p></div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
