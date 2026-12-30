import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Download, Link as LinkIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import SessionNotice from '../components/SessionNotice'
import { experienceCopy } from '../i18n/experience'
import Modal from '../components/Modal'
import '../editor-fonts.css'
import PngPreview from '../components/PngPreview'
import AILocalizationBadge from '../components/AILocalizationBadge'
import ResultGallery from '../components/ResultGallery'
import UploadSpecBadge from '../components/UploadSpecBadge'
import { useToast } from '../components/Toast'
import { toDemoItems } from '../data/demo'
import { downloadBlob, exportFileName, imageStyleForItem, renderItemToPng, textOverlaysForItem, zipLocalizedItems } from '../lib/exportImage'
import { enableProjectShare } from '../lib/api'
import { useUploads } from '../store/uploads'
import { useAuth } from '../store/AuthContext'
import { useSiteLang } from '../i18n/LanguageContext'
import { cloudCopy } from '../i18n/cloud'
import { reviewCopy } from '../i18n/review'
import { workflowCopy } from '../i18n/workflow'

export default function Result() {
  const navigate = useNavigate()
  const toast = useToast()
  const { t, lang } = useSiteLang()
  const tCloud = cloudCopy(lang)
  const w = workflowCopy[lang]
  const copy = experienceCopy[lang]
  const tResult = reviewCopy(lang)
  const { files, targetLangs, styles, resetWorkflow, projectStatus, resultReady, cloudSaving, flushCloudWork, selectedFileIds, outputPreset, recordDownload, lastDownload } = useUploads()
  const { isAuthenticated } = useAuth()
  const [enlarged, setEnlarged] = useState<number | null>(null)
  const [previewLang, setPreviewLang] = useState('')
  const [busy, setBusy] = useState(false)
  const [sharing, setSharing] = useState(false)
  const exporting = useRef(false)
  const groups = useMemo(() => {
    const languages = targetLangs.length ? targetLangs : [{ code: 'en', flag: '🇺🇸', label: 'English' }]
    return languages.map(language => ({ language, items: toDemoItems(files.filter(file => selectedFileIds.includes(file.id)), language.code) }))
  }, [files, selectedFileIds, targetLangs])
  const entries = useMemo(() => groups.flatMap(group => group.items.map(item => ({ item, language: group.language }))), [groups])
  // 실사용 피드백(W5/W6): 일부 항목이 실패했거나 수동 보정이 필요할 때도 화면 상단은 항상 "준비됐어요"로만
  // 보여 완료 여부를 체감하기 어렵다는 제보가 있었다. 두 신호를 상단 배너에 그대로 드러낸다.
  const failedCount = projectStatus?.assets?.filter(asset => asset.status === 'failed').length ?? 0
  const manualCleanupCount = useMemo(
    () => new Set(entries.filter(({ item }) => item.analysis?.needsManualCleanup).map(({ item }) => item.id)).size,
    [entries],
  )
  const active = enlarged === null ? undefined : entries[enlarged]
  useEffect(() => {
    if (enlarged === null) return
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') setEnlarged(value => Math.max(0, (value ?? 0) - 1))
      if (event.key === 'ArrowRight') setEnlarged(value => Math.min(entries.length - 1, (value ?? 0) + 1))
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [enlarged, entries.length])
  const redownload = async (entry?: typeof entries[number]) => {
    if (exporting.current) return
    exporting.current = true
    setBusy(true)
    try {
      await flushCloudWork()
      if (entry) {
        const { item, language } = entry
        const blob = await renderItemToPng(item, imageStyleForItem(item, language.code, styles), textOverlaysForItem(item, language.code, styles), outputPreset)
        downloadBlob(blob, exportFileName(item.name, language.code, 'png'))
        recordDownload('single', language.code)
      } else {
        const blob = await zipLocalizedItems(groups.map(group => ({ languageCode: group.language.code, items: group.items })), styles, outputPreset)
        downloadBlob(blob, 'glocalizer_export.zip')
        recordDownload('zip')
      }
      toast(w.downloadStarted, 'success')
    } catch (error) { toast(error instanceof Error ? error.message : t.toastDownloadFail) }
    finally { exporting.current = false; setBusy(false) }
  }
  const shareResult = async () => {
    if (!projectStatus) return
    setSharing(true)
    try {
      const { token } = await enableProjectShare(projectStatus.projectId)
      await navigator.clipboard.writeText(`${window.location.origin}/share/${token}`)
      toast(w.shareLinkCopied, 'success')
    } catch (error) { toast(error instanceof Error ? error.message : w.shareLinkFailed) }
    finally { setSharing(false) }
  }
  if (cloudSaving && files.length === 0) return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">{tCloud.cloudLoading}</main>
  if (!files.length || !projectStatus) return <Navigate to="/localize" replace />
  if (!['completed', 'failed'].includes(projectStatus.status) || !resultReady) return <Navigate to="/editor" replace />

  const restart = async () => {
    try { await flushCloudWork(); resetWorkflow(); navigate('/localize') } catch (error) { toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed) }
  }
  const title = lastDownload ? w.downloadStarted : failedCount > 0 ? w.readyWithFailures.replace('{n}', String(failedCount)) : w.ready
  const hint = busy ? w.preparing : lastDownload ? w.downloadHint : manualCleanupCount > 0 ? tResult.resultCleanupHint.replace('{n}', String(manualCleanupCount)) : w.previewHint

  return <div className="min-h-screen bg-card">
    <main id="main-content" tabIndex={-1} className="result-page">
      <SessionNotice />
      <section className="result-head">
        <div>
          <div className="result-title">
            {!lastDownload && (failedCount > 0
              ? <AlertTriangle aria-hidden className="text-warn" />
              : <CheckCircle2 aria-hidden className="text-brand-dark" />)}
            <h1 className="page-title">{title}</h1>
          </div>
          <p role="status" aria-live="polite">{hint}</p>
          <p>{copy.resultCount.replace('{n}', String(entries.length)).replace('{languages}', String(groups.length))}</p>
        </div>
        <div className="result-actions">
          <Button disabled={busy || !entries.length} onClick={() => { void redownload() }}><Download className="h-5 w-5" />{lastDownload ? `${w.downloadAgain} · ZIP` : tResult.resultDownloadAll}</Button>
          {isAuthenticated && <Button variant="secondary" disabled={sharing} onClick={() => { void shareResult() }}><LinkIcon className="h-5 w-5" />{w.shareLink}</Button>}
          <Button variant="secondary" onClick={() => navigate('/editor')}><ArrowLeft className="h-5 w-5" />{t.resultBackEditor}</Button>
        </div>
      </section>
      <ResultGallery
        title={t.resultPreviewTitle}
        languageLabel={tResult.resultLanguage}
        groups={groups.map(({ language, items }) => ({ code: language.code, label: language.label, items }))}
        code={previewLang}
        onLanguage={setPreviewLang}
        styles={styles}
        preset={outputPreset}
        onEnlarge={(item, code) => setEnlarged(entries.findIndex(entry => entry.item.id === item.id && entry.language.code === code))}
        fix={{ label: w.cleanupAction, run: item => navigate(`/editor?cleanup=${encodeURIComponent(item.id)}`) }}
      >
        <div className="result-notes"><AILocalizationBadge /><UploadSpecBadge /></div>
      </ResultGallery>
      <div className="result-next">
        <p>{tResult.resultReviewHint}</p>
        <Button variant="secondary" onClick={() => navigate('/review')}>{t.hubReview}</Button>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>{t.hubDashboard}</Button>
        <Button variant="secondary" onClick={() => { void restart() }}>{t.resultRestart}</Button>
      </div>
    </main>
    {active && enlarged !== null && <Modal onClose={() => { setPreviewLang(active.language.code); setEnlarged(null) }} closeLabel={w.close} labelledBy="result-preview-title" className="max-w-4xl">
      <h2 id="result-preview-title" className="break-words pr-8 font-bold">{active.language.label} · {active.item.name} · {enlarged + 1}/{entries.length}</h2>
      <div className="result-compare">
        <div><p>{t.stepUpload}</p><div className="result-mat result-large"><div className="flex items-center justify-center"><img src={active.item.analysis?.originalUrl ?? active.item.url} alt={active.item.name} /></div></div></div>
        <div><p>{w.preview}</p><div className="result-mat result-large"><PngPreview large background="transparent" item={active.item} overlays={textOverlaysForItem(active.item, active.language.code, styles)} baseStyle={imageStyleForItem(active.item, active.language.code, styles)} preset={outputPreset} /></div></div>
      </div>
      <div className="result-pager">
        <Button variant="outline" aria-label={w.previous} disabled={enlarged === 0} onClick={() => setEnlarged(enlarged - 1)}><ChevronLeft className="h-5 w-5" />{w.previous}</Button>
        <Button disabled={busy} onClick={() => { void redownload(active) }}><Download className="h-5 w-5" />PNG</Button>
        <Button variant="outline" aria-label={w.next} disabled={enlarged === entries.length - 1} onClick={() => setEnlarged(enlarged + 1)}>{w.next}<ChevronRight className="h-5 w-5" /></Button>
      </div>
    </Modal>}
  </div>
}
