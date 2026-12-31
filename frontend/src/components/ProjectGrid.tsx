import { organizationCopy } from '../i18n/organization'
import { useOrganization } from '../store/OrganizationContext'
import { RequestError } from '../lib/requestError'
import { ArrowLeft, ArrowRight, GripVertical, Check, Ellipsis, Globe2, Loader2, SmilePlus, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePopover } from '../hooks/usePopover'
import { cloudCopy } from '../i18n/cloud'
import { experienceCopy } from '../i18n/experience'
import { useSiteLang } from '../i18n/LanguageContext'
import { qaCopy } from '../i18n/qa'
import { studioCopy } from '../i18n/studio'
import { deleteCloudProject, renameCloudProject, type CloudProject } from '../lib/api'
import { deleteGenerationProject, renameGenerationProject, thumbnailImage, type GenerationProject } from '../lib/generationApi'
import { generationTotal } from '../lib/projectAlerts'
import type { LibraryProject } from '../lib/projectLibrary'
import { requestErrorMessage } from '../lib/requestError'
import { useAuth } from '../store/AuthContext'
import { useProjects } from '../store/ProjectsContext'
import { LANGUAGES, useUploads } from '../store/uploads'
import Button from './Button'
import Modal from './Modal'
import StickerThumbnail from './StickerThumbnail'
import { useToast } from './Toast'

type Action = 'rename' | 'delete' | 'move'
export interface OrderEditing { keys: string[]; saving: boolean; move: (from: string, to: string) => void; focusKey: string }
interface CardOrder { editing: OrderEditing; index: number }

/** 목록 자리에 들어가는 안내: 작업 없음, 조건에 맞는 것 없음, 불러오기 실패, 로그인 전 */
export function ProjectsMessage({ title, hint, action, role }: { title: string; hint?: string; action?: ReactNode; role?: 'alert' }) {
  return <div className="project-message" role={role}><p><b>{title}</b>{hint}</p>{action}</div>
}

export function ProjectsLoading() {
  const { lang } = useSiteLang()
  return (
    <div role="status" aria-label={cloudCopy(lang).cloudLoading} aria-busy="true" className="project-grid">
      {[0, 1, 2, 3].map(index => <div key={index} aria-hidden="true" className="project-skeleton" />)}
    </div>
  )
}

function CardMenu({ project, disabled, onAction, onReorder }: { project: LibraryProject; disabled: boolean; onAction: (action: Action) => void; onReorder?: (key: string) => void }) {
  const { lang } = useSiteLang()
  const navigate = useNavigate()
  const t = cloudCopy(lang)
  const [open, setOpen] = useState(false)
  const ref = usePopover<HTMLDivElement>(open, () => setOpen(false))
  const trigger = useRef<HTMLButtonElement>(null)
  const choose = (action: Action) => {
    // 창을 닫으면 초점이 이 카드의 메뉴 버튼으로 돌아오도록, 메뉴가 사라지기 전에 옮겨 둔다.
    trigger.current?.focus()
    setOpen(false)
    onAction(action)
  }
  return (
    <div ref={ref} className="project-card-menu">
      <button ref={trigger} type="button" className="site-icon-button" aria-label={`${project.name} ${experienceCopy[lang].details}`} aria-expanded={open} onClick={() => setOpen(!open)}><Ellipsis aria-hidden="true" /></button>
      {open && (
        <div className="site-pop">
          {project.kind === 'localization' && <button type="button" className="site-pop-item" disabled={disabled} onClick={() => navigate(`/qa?projectId=${encodeURIComponent(project.id)}`)}>{qaCopy(lang).qaEntryOpen}</button>}
          {onReorder && <><button type="button" className="site-pop-item" disabled={disabled} onClick={() => choose('move')}>{organizationCopy[lang].move}</button><button type="button" className="site-pop-item" disabled={disabled} onClick={() => { trigger.current?.focus(); setOpen(false); onReorder(project.key) }}>{organizationCopy[lang].order}</button></>}
          <button type="button" className="site-pop-item" disabled={disabled} onClick={() => choose('rename')}>{t.cloudRename}</button>
          <button type="button" className="site-pop-item is-danger" disabled={disabled} onClick={() => choose('delete')}>{t.cloudDelete}</button>
        </div>
      )}
    </div>
  )
}

function Card({ project, busy, opening, onOpen, onAction, onReorder, order }: { project: LibraryProject; busy: boolean; opening: boolean; onOpen: () => void; onAction: (action: Action) => void; onReorder?: (key: string) => void; order?: CardOrder }) {
  const { t, lang } = useSiteLang()
  const copy = experienceCopy[lang]
  const cloud = project.kind === 'localization' ? project.source as CloudProject : null
  const generation = cloud ? null : project.source as GenerationProject
  const drawn = generation ? thumbnailImage(generation) : null
  const comma = lang === 'ja' ? '、' : lang === 'zh' ? '，' : ', '

  const total = generation ? generationTotal(generation) : 0
  const status = [
    generation && project.status === 'running' ? studioCopy[lang].creating : copy[project.status],
    project.needsAttention && project.status !== 'attention' ? copy.attention : '',
    generation && project.status !== 'completed' ? `${project.imageCount}/${total}` : t.hubFiles.replace('{n}', String(project.imageCount)),
  ].filter(Boolean).join(comma)
  const state = project.needsAttention ? 'attention' : project.status
  const languages = cloud ? LANGUAGES.filter(item => cloud.targetLanguages.includes(item.code)).map(item => item.label.replace(' (简体)', '')) : []
  const created = new Date(project.createdAt)
  const sameYear = created.getFullYear() === new Date().getFullYear()

  return (
    <article data-project-key={project.key} className={`project-card${order ? ' is-reordering' : ''}`} aria-busy={opening || undefined}
      onDragOver={event => { if (order && !order.editing.saving) event.preventDefault() }}
      onDrop={event => { if (!order || order.editing.saving) return; event.preventDefault(); order.editing.move(event.dataTransfer.getData('text/plain'), project.key) }}>
      <div className="project-card-mat">
        {cloud?.thumbnailUrl ? <img src={cloud.thumbnailUrl} alt="" loading="lazy" decoding="async" />
          : drawn?.url ? <StickerThumbnail image={drawn} />
            : cloud ? <Globe2 aria-hidden="true" /> : <SmilePlus aria-hidden="true" />}
        {generation && project.status === 'running' && <span className="ui-progress" aria-hidden="true"><i style={{ width: `${Math.min(100, project.imageCount / total * 100)}%` }} /></span>}
        {opening && <span className="project-card-opening"><Loader2 className="animate-spin" aria-hidden="true" /></span>}
      </div>
      <div className="project-card-title">
        {/* 카드 전체가 눌린다. 버튼의 누르는 자리를 카드 크기로 넓혔다. */}
        <h2 title={project.name}><button type="button" disabled={busy || !!order} onClick={onOpen}>{project.name}</button></h2>
        {!order && <CardMenu project={project} disabled={busy} onAction={onAction} onReorder={onReorder} />}
      </div>
      {order && <div className="project-order-controls" aria-label={organizationCopy[lang].position.replace('{name}', project.name).replace('{n}', String(order.index + 1)).replace('{total}', String(order.editing.keys.length))}>
        <button type="button" className="site-icon-button project-drag-handle" data-order-key={project.key} autoFocus={project.key === order.editing.focusKey} draggable={!order.editing.saving} disabled={order.editing.saving} aria-label={`${project.name}: ${organizationCopy[lang].drag}`} onDragStart={event => { event.dataTransfer.setData('text/plain', project.key); event.dataTransfer.effectAllowed = 'move' }}><GripVertical aria-hidden="true" /></button>
        <span aria-hidden="true">{order.index + 1}</span>
        <button type="button" className="site-icon-button" disabled={order.editing.saving || order.index === 0} aria-label={`${project.name}: ${organizationCopy[lang].before}`} onClick={() => order.editing.move(project.key, order.editing.keys[order.index - 1])}><ArrowLeft aria-hidden="true" /></button>
        <button type="button" className="site-icon-button" disabled={order.editing.saving || order.index === order.editing.keys.length - 1} aria-label={`${project.name}: ${organizationCopy[lang].after}`} onClick={() => order.editing.move(project.key, order.editing.keys[order.index + 1])}><ArrowRight aria-hidden="true" /></button>
      </div>}
      <p className="project-card-status" data-state={state}>
        {state === 'completed' && <Check aria-hidden="true" />}
        {state === 'attention' && <TriangleAlert aria-hidden="true" />}
        <span>{status}</span>
      </p>
      <p className="project-card-meta">
        <span>{[copy[project.kind], ...languages].join(comma)}</span>
        <time dateTime={project.createdAt} title={`${copy.latest} ${created.toLocaleDateString(lang)}`}>
          <span className="sr-only">{copy.latest} </span>
          {created.toLocaleDateString(lang, { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' })}
        </time>
      </p>
    </article>
  )
}

/** 작업 카드와 그 카드에서 하는 일(열기, 이름 변경, 삭제). 대시보드와 보관함이 함께 쓴다. */
export default function ProjectGrid({ projects, onReorder, editing }: { projects: LibraryProject[]; onReorder?: (key: string) => void; editing?: OrderEditing }) {
  const { user, token } = useAuth()
  const organization = useOrganization()
  const [folderId, setFolderId] = useState('')
  const { t, lang } = useSiteLang()
  const tCloud = cloudCopy(lang)
  const { flushCloudWork, resetWorkflow, projectStatus } = useUploads()
  const { open, opening, refresh, applyRename, applyDelete } = useProjects()
  const toast = useToast()
  const [target, setTarget] = useState<{ project: LibraryProject; action: Action; version: number } | null>(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const savingLock = useRef(false)
  const tokenRef = useRef(token)
  tokenRef.current = token
  const busy = saving || opening !== null

  useEffect(() => { setTarget(null); setName('') }, [token, user?.id])

  const choose = (project: LibraryProject, action: Action) => {
    setTarget({ project, action, version: organization.data.version })
    setFolderId(organization.data.assignments[project.key] ?? '')
    setName(project.kind === 'generation' ? (project.source as GenerationProject).name ?? '' : project.name)
  }

  const save = async () => {
    if (!target || !token || savingLock.current) return
    savingLock.current = true
    setSaving(true)
    const { project, action } = target
    try {
      await flushCloudWork()
      if (tokenRef.current !== token) return
      if (action === 'move') {
        await organization.change({ action: 'move', key: project.key, folderId: folderId || null }, target.version)
        if (tokenRef.current === token) setTarget(null)
        return
      }
      if (action === 'delete') {
        if (project.kind === 'localization') await deleteCloudProject(project.id)
        else await deleteGenerationProject(token, project.id)
        if (tokenRef.current !== token) return
        applyDelete(project)
        if (project.kind === 'localization' && projectStatus?.projectId === project.id) resetWorkflow()
      } else {
        const nextName = name.trim().slice(0, 60)
        if (project.kind === 'localization') await renameCloudProject(project.id, nextName)
        else await renameGenerationProject(token, project.id, nextName)
        if (tokenRef.current !== token) return
        applyRename(project, nextName)
      }
      setTarget(null)
      refresh()
      toast(action === 'delete' ? tCloud.cloudDeleteSuccess : tCloud.cloudRenameSuccess, 'success')
    } catch (error) {
      if (action === 'move') {
        if (error instanceof RequestError && error.code === 'LIBRARY_CONFLICT') setTarget(null)
        toast(error instanceof RequestError && error.code === 'LIBRARY_CONFLICT' ? organizationCopy[lang].conflict : organizationCopy[lang].saveFailed)
      } else toast(requestErrorMessage(error, lang, action === 'delete' ? tCloud.cloudDeleteFailed : tCloud.cloudRenameFailed))
    }
    finally { savingLock.current = false; setSaving(false) }
  }

  return (
    <>
      <div className="project-grid">
        {projects.map((project, index) => (
          <Card key={project.key} onReorder={onReorder} order={editing ? { editing, index } : undefined} project={project} busy={busy} opening={opening === project.key} onOpen={() => { void open(project) }} onAction={action => choose(project, action)} />
        ))}
      </div>
      {target && (
        <Modal onClose={() => { if (!saving) setTarget(null) }} labelledBy="library-dialog-title" closeLabel={t.commonClose} className="max-w-[420px]">
          <h2 id="library-dialog-title" className="pr-8 text-xl font-bold">{target.action === 'move' ? organizationCopy[lang].move : target.action === 'delete' ? tCloud.cloudDeleteTitle : tCloud.cloudRenameTitle}</h2>
          {target.action === 'move' ? <><label htmlFor="project-folder" className="mt-5 block text-sm font-semibold">{organizationCopy[lang].folders}</label><select id="project-folder" autoFocus disabled={saving} className="ui-input mt-2" value={folderId} onChange={event => setFolderId(event.target.value)}><option value="">{organizationCopy[lang].unfiled}</option>{organization.data.folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></> : target.action === 'delete'
            ? <p className="mt-4 break-keep text-[15px] leading-6 text-sub">{tCloud.cloudDeleteDescription.replace('{name}', target.project.name)}</p>
            : <>
              <label htmlFor="library-name" className="mt-5 block text-sm font-semibold">{tCloud.cloudRenameLabel}</label>
              <input id="library-name" autoFocus maxLength={60} disabled={saving} value={name} onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void save() } }} className="ui-input mt-2" />
              <p className="mt-2 text-sm text-sub">{tCloud.cloudRenameHint}</p>
            </>}
          <div className="mt-6 flex gap-3">
            <Button variant="outline" className="flex-1" disabled={saving} onClick={() => setTarget(null)}>{tCloud.cloudDeleteCancel}</Button>
            <Button variant={target.action === 'delete' ? 'danger' : 'primary'} className="flex-1" disabled={saving || (target.action === 'move' && folderId === (organization.data.assignments[target.project.key] ?? ''))} onClick={() => { void save() }}>{saving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}<span>{target.action === 'move' ? organizationCopy[lang].save : target.action === 'delete' ? tCloud.cloudDeleteConfirm : tCloud.cloudRenameSave}</span></Button>
          </div>
        </Modal>
      )}
    </>
  )
}
