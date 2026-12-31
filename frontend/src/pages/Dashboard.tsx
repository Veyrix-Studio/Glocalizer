import ProjectFolders from '../components/ProjectFolders'
import { organizationCopy } from '../i18n/organization'
import { customOrder, inFolder, moveProject, type ProjectSort } from '../lib/projectOrganization'
import { RequestError } from '../lib/requestError'
import { useOrganization } from '../store/OrganizationContext'
import { Archive, Check, CircleDashed, Globe2, LayoutGrid, Loader2, MessageSquareText, ShieldCheck, SmilePlus, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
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
  const { isAuthenticated, user } = useAuth()
  const [newTaskOpen, setNewTaskOpen] = useState(false)
  const [startingNew, setStartingNew] = useState(false)
  const { files, projectStatus, resultReady, resetWorkflow, flushCloudWork, cloudSaving } = useUploads()
  const { projects, loading, failed, refresh } = useProjects()
  const filters = useProjectFilters()
  const { q, kind, status, folder: scope } = filters
  const organization = useOrganization()
  const folderCopy = organizationCopy[lang]
  const [editing, setEditing] = useState<{ keys: string[]; projects: LibraryProject[]; version: number; focusKey: string; previous: { q: string; kind: string; status: string; sort: string } } | null>(null)
  const [orderSaving, setOrderSaving] = useState(false)
  const editLock = useRef(false)
  const view = organization.data.views[scope]
  const sort = filters.requestedSort ? filters.sort : view?.sort ?? 'newest'
  const scoped = projects.filter(project => inFolder(project, scope, organization.data.assignments))
  const sorted = filterProjects(scoped, { q, kind, status, sort }, lang)
  const visible = editing ? editing.keys.map(key => editing.projects.find(project => project.key === key)!).filter(Boolean) : sort === 'custom' ? customOrder(sorted, view?.keys) : sorted
  const selectScope = (folder: string) => filters.set({ folder, q: '', kind: '', status: '', sort: '' })
  const restoreFocus = (key: string) => requestAnimationFrame(() => {
    const card = [...document.querySelectorAll<HTMLElement>('[data-project-key]')].find(item => item.dataset.projectKey === key)
    card?.querySelector<HTMLButtonElement>('.project-card-menu > button')?.focus()
  })
  const cancelOrder = () => {
    if (!editing || orderSaving) return
    filters.set(editing.previous)
    setEditing(null)
    restoreFocus(editing.focusKey)
  }
  const startOrder = (key: string) => {
    if (!organization.ready || organization.saving || loading || failed.length) return
    const all = filterProjects(scoped, { q: '', kind: 'all', status: 'all', sort }, lang)
    const ordered = sort === 'custom' ? customOrder(all, view?.keys) : all
    setEditing({ keys: ordered.map(project => project.key), projects: ordered, version: organization.data.version, focusKey: key, previous: { q, kind, status, sort: filters.requestedSort ?? '' } })
    filters.set({ q: '', kind: '', status: '' })
  }
  const saveOrder = async () => {
    if (!editing || editLock.current) return
    editLock.current = true
    setOrderSaving(true)
    try {
      await organization.change({ action: 'view', scope, sort: 'custom', keys: editing.keys }, editing.version)
      filters.set({ sort: 'custom' })
      setEditing(null)
      restoreFocus(editing.focusKey)
    } catch (error) {
      if (error instanceof RequestError && error.code === 'LIBRARY_CONFLICT') {
        filters.set(editing.previous)
        setEditing(null)
        restoreFocus(editing.focusKey)
        toast(folderCopy.conflict)
      } else toast(folderCopy.saveFailed)
    } finally { editLock.current = false; setOrderSaving(false) }
  }
  const selectSort = async (next: ProjectSort) => {
    try {
      await organization.change({ action: 'view', scope, sort: next, ...(next === 'custom' ? { keys: view?.keys ?? [] } : {}) })
      filters.set({ sort: next })
    } catch (error) { toast(error instanceof RequestError && error.code === 'LIBRARY_CONFLICT' ? folderCopy.conflict : folderCopy.saveFailed) }
  }
  useEffect(() => {
    if (!organization.ready || scope === 'all' || scope === 'unfiled' || organization.data.folders.some(folder => folder.id === scope)) return
    setEditing(null)
    filters.set({ folder: '', sort: '' })
    toast(folderCopy.folderGone)
  }, [organization.ready, organization.data.folders, scope, filters, toast, folderCopy.folderGone])
  useEffect(() => { setEditing(null) }, [isAuthenticated, user?.id])
  const running = projects.filter(project => project.status === 'running').length
  // 아직 받지 못했거나 실패했을 때 0이라고 하면 작업이 사라진 것처럼 보인다.
  const count = (match: (project: LibraryProject) => boolean, all = false) => !projects.length && (loading || failed.length) ? null : <em>{(all ? projects : scoped).filter(match).length}</em>
  // 예전 주소에 남은 '처리 중' 같은 세부 상태도 '작업 중' 묶음으로 표시한다.
  const statusView = ['draft', 'running', 'editing'].includes(status) ? 'active' : status
  const scopeName = scope === 'unfiled' ? folderCopy.unfiled : organization.data.folders.find(folder => folder.id === scope)?.name
  const heading = scopeName || [status, kind].filter(value => value !== 'all').map(value => words[value]).join(lang === 'ja' ? '、' : lang === 'zh' ? '，' : ', ') || copy.projects

  const hasWork = files.length > 0
  const current = projects.find(project => project.kind === 'localization' && project.id === projectStatus?.projectId)
  // 목록을 받기 전에는 올린 원본을 보여준다.
  const resumeImage = (current?.source as CloudProject | undefined)?.thumbnailUrl ?? files[0]?.url
  const paused = cloudSaving || startingNew || !!editing || (scope !== 'all' && !organization.ready)
  const folderQuery = scope !== 'all' && scope !== 'unfiled' ? `?folder=${encodeURIComponent(scope)}` : ''

  const startNew = async () => {
    setStartingNew(true)
    try {
      await flushCloudWork()
      resetWorkflow()
      setNewTaskOpen(false)
      navigate(`/localize${folderQuery}`)
    } catch (error) {
      toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)
    } finally {
      setStartingNew(false)
    }
  }
  const requestNewTask = () => { if (hasWork) setNewTaskOpen(true); else void startNew() }
  const starts = [
    { title: t.hubGenerate, icon: SmilePlus, run: () => navigate(scope === 'all' ? '/generate' : `/generate?new=1${folderQuery ? `&${folderQuery.slice(1)}` : ''}`) },
    { title: t.hubLocalize, icon: Globe2, run: requestNewTask },
    { title: t.hubReview, icon: ShieldCheck, run: () => navigate('/review') },
    { title: t.hubCaption, icon: MessageSquareText, run: requestNewTask },
  ]

  const list = !isAuthenticated ? <ProjectsMessage title={copy.loginTitle} hint={copy.loginHint} action={<Link className={buttonClass('outline')} to="/login?next=/dashboard">{t.navLogin}</Link>} />
    : scope !== 'all' && !organization.ready ? organization.failed ? <ProjectsMessage role="alert" title={folderCopy.failed} action={<Button variant="outline" onClick={() => { void organization.refresh() }}>{folderCopy.retry}</Button>} /> : <ProjectsLoading />
    : loading && !projects.length ? <ProjectsLoading />
      : failed.length === 2 && !projects.length ? <ProjectsMessage role="alert" title={tCloud.cloudListFailed} hint={copy.failedHint} action={<Button variant="outline" disabled={loading} onClick={refresh}>{words.retry}</Button>} />
        : visible.length ? <ProjectGrid projects={visible} onReorder={organization.ready && !organization.saving && !loading && !failed.length ? startOrder : undefined} editing={editing ? { keys: editing.keys, focusKey: editing.focusKey, saving: orderSaving, move: (from, to) => setEditing(current => current ? { ...current, keys: moveProject(current.keys, from, to) } : null) } : undefined} />
          : (q || kind !== 'all' || status !== 'all') ? <ProjectsMessage title={words.noMatches} action={<Button variant="outline" onClick={filters.clear}>{words.reset}</Button>} />
            : failed.length ? null : <ProjectsMessage title={scope === 'all' ? copy.emptyTitle : folderCopy.empty} hint={scope === 'all' ? copy.emptyHint : folderCopy.emptyHint} />

  return (
    <div className="dashboard" data-guest={!isAuthenticated || undefined}>
      {isAuthenticated && (
        <nav className="dashboard-nav" aria-label={copy.views}>
          <div>
            {STATUS_VIEWS.map(([value, Icon]) => (
              <button
                key={value}
                type="button"
                disabled={!!editing}
                aria-pressed={statusView === value && (value !== 'all' || (kind === 'all' && scope === 'all'))}
                onClick={() => filters.set(value === 'all' ? { status: '', kind: '', folder: '', sort: '' } : { status: statusView === value ? '' : value })}
              ><Icon aria-hidden="true" /><span>{words[value]}</span>{count(project => inStatus(project, value), value === 'all')}</button>
            ))}
          </div>
          <div>
            {KIND_VIEWS.map(([value, Icon]) => (
              <button key={value} type="button" disabled={!!editing} aria-pressed={kind === value} onClick={() => filters.set({ kind: kind === value ? '' : value })}>
                <Icon aria-hidden="true" /><span>{words[value]}</span>{count(project => project.kind === value)}
              </button>
            ))}
          </div>
          <ProjectFolders key={user?.id} scope={scope} disabled={!!editing} onSelect={selectScope} />
          <div><Link to="/archive" aria-disabled={!!editing} onClick={event => { if (editing) event.preventDefault() }}><Archive aria-hidden="true" /><span>{tCloud.cloudArchive}</span></Link></div>
        </nav>
      )}

      <main id="main-content" tabIndex={-1} className="dashboard-main">
        <SessionNotice />
        <div className="dashboard-heading">
          <h1 className="page-title">{heading}</h1>
          {isAuthenticated && <ProjectTools filters={filters} sort={sort} onSort={next => { void selectSort(next) }} disabled={!!editing || !organization.ready || organization.saving} />}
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
          {editing && <div className="project-order-bar" role="region" aria-label={folderCopy.editing}>
            <p><b>{folderCopy.editing}</b><span>{folderCopy.hint}</span></p>
            <Button variant="outline" disabled={orderSaving} onClick={cancelOrder}>{folderCopy.cancel}</Button>
            <Button disabled={orderSaving} onClick={() => { void saveOrder() }}>{orderSaving && <Loader2 className="animate-spin" size={16} aria-hidden="true" />}{folderCopy.done}</Button>
          </div>}
          {editing && <p className="sr-only" role="status">{editing.keys.map(key => editing.projects.find(project => project.key === key)?.name).join(', ')}</p>}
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
