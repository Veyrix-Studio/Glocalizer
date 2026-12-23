import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import '../editor-fonts.css'
import Modal from '../components/Modal'
import PngPreview from '../components/PngPreview'
import { toDemoItems } from '../data/demo'
import { getSharedResult, type SharedResult as SharedResultData } from '../lib/api'
import { imageStyleForItem, textOverlaysForItem } from '../lib/exportImage'
import { restoreFile, restoreStyles } from '../lib/workspaceRestore'
import type { UploadFile } from '../store/uploads'
import { useSiteLang } from '../i18n/LanguageContext'
import { workflowCopy } from '../i18n/workflow'
import { SITE_LANGS } from '../i18n/translations'

/** 로그인 없이 보는 읽기전용 결과 화면. 편집·다운로드 없이 완성본만 보여준다. */
export default function SharedResult() {
  const { token } = useParams<{ token: string }>()
  const { lang } = useSiteLang()
  const w = workflowCopy[lang]
  const [data, setData] = useState<SharedResultData | null>(null)
  const [failed, setFailed] = useState(false)
  const [enlarged, setEnlarged] = useState<number | null>(null)

  useEffect(() => {
    if (!token) { setFailed(true); return }
    setData(null)
    setFailed(false)
    getSharedResult(token).then(setData).catch(() => setFailed(true))
  }, [token])

  const languageCodes = useMemo(() => data?.targetLanguages ?? [], [data])
  const files: UploadFile[] = useMemo(() => {
    if (!data) return []
    return data.assets.map(asset => restoreFile({ id: asset.id, name: asset.name, assetId: asset.id }, data, languageCodes))
  }, [data, languageCodes])
  const styles = useMemo(() => (data ? restoreStyles(files, data, languageCodes) : {}), [data, files, languageCodes])
  const groups = useMemo(() => languageCodes.map(code => ({ code, items: toDemoItems(files, code) })), [files, languageCodes])
  const entries = useMemo(() => groups.flatMap(group => group.items.map(item => ({ item, code: group.code }))), [groups])
  const active = enlarged === null ? undefined : entries[enlarged]

  if (failed) {
    return <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-lg font-bold">{w.sharedNotFound}</p>
    </main>
  }
  if (!data) {
    return <main id="main-content" tabIndex={-1} role="status" className="flex min-h-[60dvh] items-center justify-center gap-2 text-sub">
      <LoaderCircle aria-hidden className="h-5 w-5 animate-spin motion-reduce:animate-none" />{w.sharedLoading}
    </main>
  }

  return <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
    <h1 className="text-2xl font-extrabold sm:text-3xl">{data.name || w.sharedUntitled}</h1>
    <div className="mt-8 space-y-8">{groups.map(group => <section key={group.code}>
      <h2 className="font-bold">{SITE_LANGS.find(option => option.code === group.code)?.label ?? group.code}</h2>
      <div className="studio-result-gallery mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">{group.items.map(item => <article key={item.id} className="min-w-0 rounded-panel border border-gray-200 bg-white p-3">
        <PngPreview item={item} overlays={textOverlaysForItem(item, group.code, styles)} baseStyle={imageStyleForItem(item, group.code, styles)} preset="default" onEnlarge={() => setEnlarged(entries.findIndex(entry => entry.item.id === item.id && entry.code === group.code))} />
        <p className="mt-2 truncate text-xs text-sub" title={item.name}>{item.name}</p>
      </article>)}</div>
    </section>)}</div>
    {active && enlarged !== null && <Modal onClose={() => setEnlarged(null)} closeLabel={w.close} labelledBy="shared-result-preview-title" className="max-w-4xl">
      <h2 id="shared-result-preview-title" className="break-words pr-8 font-bold">{active.item.name} · {enlarged + 1}/{entries.length}</h2>
      <div className="mt-4"><PngPreview large item={active.item} overlays={textOverlaysForItem(active.item, active.code, styles)} baseStyle={imageStyleForItem(active.item, active.code, styles)} preset="default" /></div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" aria-label={w.previous} disabled={enlarged === 0} className="flex items-center gap-1 rounded-control border border-gray-300 px-3 py-2 text-sm font-bold disabled:opacity-40" onClick={() => setEnlarged(enlarged - 1)}><ChevronLeft className="h-4 w-4" />{w.previous}</button>
        <button type="button" aria-label={w.next} disabled={enlarged === entries.length - 1} className="flex items-center gap-1 rounded-control border border-gray-300 px-3 py-2 text-sm font-bold disabled:opacity-40" onClick={() => setEnlarged(enlarged + 1)}>{w.next}<ChevronRight className="h-4 w-4" /></button>
      </div>
    </Modal>}
  </main>
}
