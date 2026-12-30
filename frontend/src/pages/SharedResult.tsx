import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import '../editor-fonts.css'
import Modal from '../components/Modal'
import PngPreview from '../components/PngPreview'
import ResultGallery from '../components/ResultGallery'
import { toDemoItems } from '../data/demo'
import { getSharedResult, type SharedResult as SharedResultData } from '../lib/api'
import { imageStyleForItem, textOverlaysForItem } from '../lib/exportImage'
import { restoreFile, restoreStyles } from '../lib/workspaceRestore'
import type { UploadFile } from '../store/uploads'
import { useSiteLang } from '../i18n/LanguageContext'
import { experienceCopy } from '../i18n/experience'
import { workflowCopy } from '../i18n/workflow'
import { SITE_LANGS } from '../i18n/translations'
import { reviewCopy } from '../i18n/review'
import Button from '../components/Button'
import { buttonClass } from '../components/buttonClass'

/** 로그인 없이 보는 읽기전용 결과 화면. 편집·다운로드 없이 완성본만 보여준다. */
export default function SharedResult() {
  const { token } = useParams<{ token: string }>()
  const { t, lang } = useSiteLang()
  const w = workflowCopy[lang]
  const copy = experienceCopy[lang]
  const tShared = reviewCopy(lang)
  const [data, setData] = useState<SharedResultData | null>(null)
  const [failed, setFailed] = useState(false)
  const [previewLang, setPreviewLang] = useState('')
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
  const groups = useMemo(() => languageCodes.map(code => ({ code, label: SITE_LANGS.find(option => option.code === code)?.label ?? code, items: toDemoItems(files, code) })), [files, languageCodes])
  const entries = useMemo(() => groups.flatMap(group => group.items.map(item => ({ item, code: group.code }))), [groups])
  const active = enlarged === null ? undefined : entries[enlarged]

  if (failed) {
    return <main id="main-content" tabIndex={-1} className="ui-recovery-page">
      <section role="alert">
        <h1 className="page-title">{tShared.sharedMissingTitle}</h1>
        <p className="mt-2 text-sub">{tShared.sharedMissingDesc}</p>
        <Link to="/service" className={buttonClass('primary', 'md', 'mt-6')}>{tShared.sharedAbout}</Link>
      </section>
    </main>
  }
  if (!data) {
    return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page gap-4 text-sub">
      <LoaderCircle aria-hidden className="h-6 w-6 animate-spin motion-reduce:animate-none" />{w.sharedLoading}
    </main>
  }

  return <main id="main-content" tabIndex={-1} className="result-page">
    <section className="result-head"><div>
      <h1 className="page-title">{data.name || w.sharedUntitled}</h1>
      <p>{tShared.sharedIntro}</p>
      <p>{copy.resultCount.replace('{n}', String(entries.length)).replace('{languages}', String(groups.length))}</p>
    </div></section>
    <ResultGallery
      title={tShared.sharedImages}
      languageLabel={tShared.resultLanguage}
      groups={groups}
      code={previewLang}
      onLanguage={setPreviewLang}
      styles={styles}
      preset="default"
      onEnlarge={(item, code) => setEnlarged(entries.findIndex(entry => entry.item.id === item.id && entry.code === code))}
    />
    <div className="result-next">
      <p>{tShared.sharedAboutHint}</p>
      <Link to="/service" className={buttonClass('secondary')}>{t.navService}</Link>
    </div>
    {active && enlarged !== null && <Modal onClose={() => { setPreviewLang(active.code); setEnlarged(null) }} closeLabel={w.close} labelledBy="shared-result-preview-title" className="max-w-4xl">
      <h2 id="shared-result-preview-title" className="break-words pr-8 font-bold">{active.item.name} · {enlarged + 1}/{entries.length}</h2>
      <div className="result-mat result-large mt-4"><PngPreview large background="transparent" item={active.item} overlays={textOverlaysForItem(active.item, active.code, styles)} baseStyle={imageStyleForItem(active.item, active.code, styles)} preset="default" /></div>
      <div className="result-pager">
        <Button type="button" aria-label={w.previous} disabled={enlarged === 0} variant="outline" onClick={() => setEnlarged(enlarged - 1)}><ChevronLeft className="h-5 w-5" />{w.previous}</Button>
        <Button type="button" aria-label={w.next} disabled={enlarged === entries.length - 1} variant="outline" onClick={() => setEnlarged(enlarged + 1)}>{w.next}<ChevronRight className="h-5 w-5" /></Button>
      </div>
    </Modal>}
  </main>
}
