import { Ellipsis, Folder, FolderPlus, Inbox, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { usePopover } from '../hooks/usePopover'
import { organizationCopy } from '../i18n/organization'
import { useSiteLang } from '../i18n/LanguageContext'
import { RequestError } from '../lib/requestError'
import type { ProjectFolder } from '../lib/projectOrganization'
import { useOrganization } from '../store/OrganizationContext'
import Button from './Button'
import Modal from './Modal'
import { useToast } from './Toast'

function FolderRow({ folder, selected, disabled, onSelect, onEdit }: { folder: ProjectFolder; selected: boolean; disabled: boolean; onSelect: () => void; onEdit: (action: 'rename' | 'delete') => void }) {
  const { lang } = useSiteLang()
  const copy = organizationCopy[lang]
  const [open, setOpen] = useState(false)
  const ref = usePopover<HTMLDivElement>(open, () => setOpen(false))
  const trigger = useRef<HTMLButtonElement>(null)
  return <div className="folder-row">
    <button type="button" disabled={disabled} aria-pressed={selected} onClick={onSelect} title={folder.name}><Folder aria-hidden="true" /><span>{folder.name}</span></button>
    <div ref={ref} className="folder-menu">
      <button ref={trigger} type="button" className="site-icon-button" disabled={disabled} aria-label={`${folder.name}: ${copy.menu}`} aria-expanded={open} onClick={() => setOpen(!open)}><Ellipsis aria-hidden="true" /></button>
      {open && <div className="site-pop">{(['rename', 'delete'] as const).map(action => <button key={action} type="button" className={`site-pop-item${action === 'delete' ? ' is-danger' : ''}`} onClick={() => { trigger.current?.focus(); setOpen(false); onEdit(action) }}>{action === 'rename' ? copy.rename : copy.remove}</button>)}</div>}
    </div>
  </div>
}

export default function ProjectFolders({ scope, disabled, onSelect }: { scope: string; disabled: boolean; onSelect: (scope: string) => void }) {
  const { lang, t } = useSiteLang()
  const copy = organizationCopy[lang]
  const { data, ready, failed, saving, change, refresh } = useOrganization()
  const toast = useToast()
  const [dialog, setDialog] = useState<{ action: 'create' | 'rename' | 'delete'; folder?: ProjectFolder; version: number } | null>(null)
  const [name, setName] = useState('')
  const [expanded, setExpanded] = useState(() => typeof window === 'undefined' || window.matchMedia('(min-width: 901px)').matches)
  const blocked = disabled || !ready || saving
  const edit = (action: 'create' | 'rename' | 'delete', folder?: ProjectFolder) => { setName(folder?.name ?? ''); setDialog({ action, folder, version: data.version }) }
  const save = async () => {
    if (!dialog || saving) return
    try {
      await change(dialog.action === 'create' ? { action: 'create', name: name.trim() } : dialog.action === 'rename' ? { action: 'rename', folderId: dialog.folder!.id, name: name.trim() } : { action: 'delete', folderId: dialog.folder!.id }, dialog.version)
      setDialog(null)
    } catch (error) {
      if (error instanceof RequestError && error.code === 'LIBRARY_CONFLICT') { setDialog(null); toast(copy.conflict) }
      else toast(copy.saveFailed)
    }
  }
  return <div className="project-folders">
    <button type="button" disabled={blocked} aria-pressed={scope === 'unfiled'} onClick={() => onSelect('unfiled')}><Inbox aria-hidden="true" /><span>{copy.unfiled}</span></button>
    <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>{copy.folders}<span className="folder-current">{data.folders.find(folder => folder.id === scope)?.name}</span></summary>
      <button type="button" disabled={blocked} onClick={() => edit('create')}><FolderPlus aria-hidden="true" /><span>{copy.add}</span><Plus className="folder-add-icon" aria-hidden="true" /></button>
      {data.folders.map(folder => <FolderRow key={folder.id} folder={folder} disabled={blocked} selected={scope === folder.id} onSelect={() => onSelect(folder.id)} onEdit={action => edit(action, folder)} />)}
    </details>
    {failed && <p className="folder-error" role="alert">{copy.failed} <button type="button" onClick={() => { void refresh() }}>{copy.retry}</button></p>}
    {dialog && <Modal onClose={() => { if (!saving) setDialog(null) }} labelledBy="folder-dialog-title" closeLabel={t.commonClose} className="max-w-[420px]">
      <form onSubmit={event => { event.preventDefault(); void save() }}>
        <h2 id="folder-dialog-title" className="pr-8 text-xl font-bold">{dialog.action === 'create' ? copy.add : dialog.action === 'rename' ? copy.rename : copy.remove}</h2>
        {dialog.action === 'delete' ? <p className="mt-4 text-sub">{dialog.folder?.name}<br />{copy.deleteHint}</p> : <><label htmlFor="folder-name" className="mt-5 block text-sm font-semibold">{copy.name}</label><input id="folder-name" autoFocus required maxLength={60} disabled={saving} value={name} onChange={event => setName(event.target.value)} className="ui-input mt-2" /></>}
        <div className="mt-6 flex gap-3"><Button type="button" variant="outline" disabled={saving} onClick={() => setDialog(null)}>{copy.cancel}</Button><Button type="submit" variant={dialog.action === 'delete' ? 'danger' : 'primary'} disabled={saving || (dialog.action !== 'delete' && !name.trim())}>{dialog.action === 'delete' ? copy.remove : copy.save}</Button></div>
      </form>
    </Modal>}
  </div>
}
