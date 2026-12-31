import { Archive, Check, CircleDashed, Globe2, LayoutGrid, Loader2, MessageSquareText, ShieldCheck, SmilePlus, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { buttonClass } from '../components/buttonClass'
import Modal from '../components/Modal'
import { PartialFailure, ProjectSummary, ProjectTools } from '../components/ProjectControls'
import ProjectGrid, { ProjectsLoading, ProjectsMessage } from '../components/ProjectGrid'
import SessionNotice from '../components/SessionNotice'
import { useToast } from '../components/Toast'
import { useProjectFilters } from '../hooks/useProjectFilters'
import { cloudCopy } from '../i18n/cloud'
import { experienceCopy } from '../i18n/experience'
import { useSiteLang } from '../i18n/LanguageContext'
import { studioCopy } from '../i18n/studio'
import type { CloudProject } from '../lib/api'
import { filterProjects, inStatus, type LibraryProject } from '../lib/projectLibrary'
import { workspaceResumePath } from '../lib/workspaceResume'
import { useAuth } from '../store/AuthContext'
import { useProjects } from '../store/ProjectsContext'
import { useUploads } from '../store/uploads'

const STATUS_VIEWS = [['all', LayoutGrid], ['active', CircleDashed], ['attention', TriangleAlert], ['completed', Check]] as const
const KIND_VIEWS = [['localization', Globe2], ['generation', SmilePlus]] as const

export default function Dashboard() {
  const navigate = useNavigate()
  const toast = useToast()
  const { t, lang } = useSiteLang()
  const tCloud = cloudCopy(lang)
  const copy = studioCopy[lang]
  const words = { ...experienceCopy[lang], active: copy.active }
  const { isAuthenticated } = useAuth()
  const [newTaskOpen, setNewTaskOpen] = useState(false)
  const [startingNew, setStartingNew] = useState(false)
  const { files, projectStatus, resultReady, resetWorkflow, flushCloudWork, cloudSaving } = useUploads()
  const { projects, loading, failed, refresh } = useProjects()
  const filters = useProjectFilters()
  const { q, kind, status, sort } = filters

  const visible = filterProjects(projects, { q, kind, status, sort }, lang)
  const running = projects.filter(project => project.status === 'running').length
  // 아직 받지 못했거나 실패했을 때 0이라고 하면 작업이 사라진 것처럼 보인다.
  const count = (match: (project: LibraryProject) => boolean) => !projects.length && (loading || failed.length) ? null : <em>{projects.filter(match).length}</em>
  // 예전 주소에 남은 '처리 중' 같은 세부 상태도 '작업 중' 묶음으로 표시한다.
  const statusView = ['draft', 'running', 'editing'].includes(status) ? 'active' : status
  const heading = [status, kind].filter(value => value !== 'all').map(value => words[value]).join(lang === 'ja' ? '、' : lang === 'zh' ? '，' : ', ') || copy.projects

  const hasWork = files.length > 0
  const current = projects.find(project => project.kind === 'localization' && project.id === projectStatus?.projectId)
  // 목록을 받기 전에는 올린 원본을 보여준다.
  const resumeImage = (current?.source as CloudProject | undefined)?.thumbnailUrl ?? files[0]?.url
  const paused = cloudSaving || startingNew

  const startNew = async () => {
    setStartingNew(true)
    try {
      await flushCloudWork()
      resetWorkflow()
      setNewTaskOpen(false)
      navigate('/localize')
    } catch (error) {
      toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)
    } finally {
      setStartingNew(false)
    }
  }
  const requestNewTask = () => { if (hasWork) setNewTaskOpen(true); else void startNew() }
  const starts = [
    { title: t.hubGenerate, icon: SmilePlus, run: () => navigate('/generate') },
    { title: t.hubLocalize, icon: Globe2, run: requestNewTask },
    { title: t.hubReview, icon: ShieldCheck, run: () => navigate('/review') },
    { title: t.hubCaption, icon: MessageSquareText, run: requestNewTask },
  ]

  const list = !isAuthenticated ? <ProjectsMessage title={copy.loginTitle} hint={copy.loginHint} action={<Link className={buttonClass('outline')} to="/login?next=/dashboard">{t.navLogin}</Link>} />
    : loading && !projects.length ? <ProjectsLoading />
      : failed.length === 2 && !projects.length ? <ProjectsMessage role="alert" title={tCloud.cloudListFailed} hint={copy.failedHint} action={<Button variant="outline" disabled={loading} onClick={refresh}>{words.retry}</Button>} />
        : visible.length ? <ProjectGrid projects={visible} />
          : filters.filtered ? <ProjectsMessage title={words.noMatches} action={<Button variant="outline" onClick={filters.clear}>{words.reset}</Button>} />
            : failed.length ? null : <ProjectsMessage title={copy.emptyTitle} hint={copy.emptyHint} />

  return (
    <div className="dashboard" data-guest={!isAuthenticated || undefined}>
      {isAuthenticated && (
        <nav className="dashboard-nav" aria-label={copy.views}>
          <div>
            {STATUS_VIEWS.map(([value, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={statusView === value && (value !== 'all' || kind === 'all')}
                onClick={() => filters.set(value === 'all' ? { status: '', kind: '' } : { status: statusView === value ? '' : value })}
              ><Icon aria-hidden="true" /><span>{words[value]}</span>{count(project => inStatus(project, value))}</button>
            ))}
          </div>
          <div>
            {KIND_VIEWS.map(([value, Icon]) => (
              <button key={value} type="button" aria-pressed={kind === value} onClick={() => filters.set({ kind: kind === value ? '' : value })}>
                <Icon aria-hidden="true" /><span>{words[value]}</span>{count(project => project.kind === value)}
              </button>
            ))}
          </div>
          <div><Link to="/archive"><Archive aria-hidden="true" /><span>{tCloud.cloudArchive}</span></Link></div>
        </nav>
      )}

      <main id="main-content" tabIndex={-1} className="dashboard-main">
        <SessionNotice />
        <div className="dashboard-heading">
          <h1 className="page-title">{heading}</h1>
          {isAuthenticated && <ProjectTools filters={filters} />}
        </div>

        <div className="dashboard-starts">
          {starts.map(({ title, icon: Icon, run }, index) => (
            <Button key={title} variant={index === 0 ? 'primary' : 'outline'} size="lg" disabled={paused} onClick={run}><Icon aria-hidden="true" />{title}</Button>
          ))}
        </div>

        {hasWork && (
          <section className="dashboard-resume" aria-label={copy.lastWork}>
            {resumeImage && <img src={resumeImage} alt="" className="studio-resume-art is-project" />}
            <p><b>{current?.name ?? files[0].name}</b><small>{copy.lastWork}</small></p>
            <Button variant="outline" size="sm" disabled={paused} onClick={() => navigate(workspaceResumePath(projectStatus?.status, resultReady))}>{t.hubContinue}</Button>
          </section>
        )}

        <section className="project-library" aria-label={copy.projects}>
          {isAuthenticated && <><PartialFailure /><ProjectSummary filters={filters} count={visible.length} running={running} /></>}
          {list}
        </section>
      </main>

      {newTaskOpen && (
        <Modal onClose={() => { if (!startingNew) setNewTaskOpen(false) }} labelledBy="new-task-title" closeLabel={t.commonClose} className="max-w-[420px]">
          <h2 id="new-task-title" className="pr-8 text-xl font-bold text-ink">{tCloud.cloudNewTitle}</h2>
          <p className="mt-3 break-keep text-[15px] leading-6 text-sub">{tCloud.cloudNewConfirm}</p>
          <div className="mt-7 flex gap-3">
            <Button variant="outline" disabled={startingNew} onClick={() => setNewTaskOpen(false)} className="flex-1">{tCloud.cloudDeleteCancel}</Button>
            <Button disabled={startingNew} onClick={() => { void startNew() }} className="flex-1">
              {startingNew && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}<span>{tCloud.cloudNewProceed}</span>
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
