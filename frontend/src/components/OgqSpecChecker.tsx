import { AlertTriangle, CheckCircle2, ChevronDown, ImageUp, Loader2, X, XCircle } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useSiteLang } from '../i18n/LanguageContext'
import { reviewCopy, type ReviewCopy } from '../i18n/review'
import { checkOgqSpec, type OgqSpecCheckItem, type OgqSpecCheckResult } from '../lib/ogqSpecCheck'
import Button from './Button'
import StateNotice from './StateNotice'
import { experienceCopy } from '../i18n/experience'
import { useToast } from './Toast'

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)}KB` : `${(bytes / (1024 * 1024)).toFixed(2)}MB`
}

function categoryLabel(t: ReviewCopy, category: OgqSpecCheckResult['category']): string {
  if (category === 'main') return t.reviewCategoryMain
  if (category === 'sticker') return t.reviewCategorySticker
  if (category === 'tab') return t.reviewCategoryTab
  return ''
}

// 검사 항목 하나를 사람이 읽는 라벨·메시지·통과 여부로 바꾼다.
function describeItem(t: ReviewCopy, result: OgqSpecCheckResult, item: OgqSpecCheckItem): { label: string; message: string } {
  switch (item.key) {
    case 'format':
      return {
        label: t.reviewCheckFormatLabel,
        message: item.status === 'pass' ? t.reviewCheckFormatPass : t.reviewCheckFormatFail.replace('{type}', result.fileType || '?'),
      }
    case 'size': {
      const size = formatBytes(result.fileSizeBytes)
      return {
        label: t.reviewCheckSizeLabel,
        message: (item.status === 'pass' ? t.reviewCheckSizePass : t.reviewCheckSizeFail).replace('{size}', size),
      }
    }
    case 'dimensions':
      return {
        label: t.reviewCheckDimensionsLabel,
        message:
          item.status === 'pass'
            ? t.reviewCheckDimensionsPass
                .replace('{w}', String(result.width))
                .replace('{h}', String(result.height))
                .replace('{category}', categoryLabel(t, result.category))
            : t.reviewCheckDimensionsFail.replace('{w}', String(result.width)).replace('{h}', String(result.height)),
      }
    case 'transparency':
      return {
        label: t.reviewCheckTransparencyLabel,
        message: item.status === 'pass' ? t.reviewCheckTransparencyPass : t.reviewCheckTransparencyFail,
      }
    case 'margin':
      return {
        label: t.reviewCheckMarginLabel,
        message:
          result.marginRatio === null ? t.reviewCheckMarginUnknown : item.status === 'pass' ? t.reviewCheckMarginPass : t.reviewCheckMarginWarn,
      }
  }
}

type Status = OgqSpecCheckItem['status']
/** 고칠 것부터 보여준다. */
const STATUS_ORDER: Status[] = ['fail', 'warn', 'pass']
const STATUS_ICON = { fail: XCircle, warn: AlertTriangle, pass: CheckCircle2 }

function overallStatus(result: OgqSpecCheckResult): Status {
  return STATUS_ORDER.find(status => result.items.some(item => item.status === status)) ?? 'pass'
}

function StatusLabel({ status, count }: { status: Status; count?: number }) {
  const { lang } = useSiteLang()
  const t = reviewCopy(lang)
  const Icon = STATUS_ICON[status]
  const label = { fail: t.reviewStatusFail, warn: t.reviewStatusWarn, pass: t.reviewStatusPass }[status]
  return <span className="review-status" data-status={status}><Icon aria-hidden />{label}{count !== undefined && <b>{count}</b>}</span>
}

function CheckRows({ result, items }: { result: OgqSpecCheckResult; items: OgqSpecCheckItem[] }) {
  const { lang } = useSiteLang()
  const t = reviewCopy(lang)
  return <ul className="review-checks">
    {items.map(item => {
      const { label, message } = describeItem(t, result, item)
      return <li key={item.key}><StatusLabel status={item.status} /><p><b>{label}</b> {message}</p></li>
    })}
  </ul>
}

function ResultRow({ result, onRemove }: { result: OgqSpecCheckResult; onRemove?: () => void }) {
  const { lang } = useSiteLang()
  const t = reviewCopy(lang)
  const issues = STATUS_ORDER.slice(0, 2).flatMap(status => result.items.filter(item => item.status === status))
  const passed = result.items.filter(item => item.status === 'pass')

  return (
    <li className="review-result">
      <img src={result.previewUrl} alt="" />
      <div className="min-w-0">
        <div className="review-result-title">
          <h4 title={result.fileName}>{result.fileName}</h4>
          <StatusLabel status={overallStatus(result)} />
        </div>
        <p className="text-sm text-sub">{issues.length === 0 ? t.reviewCheckAllPass : t.reviewCheckIssues.replace('{n}', String(issues.length))}</p>
        {issues.length > 0 && <CheckRows result={result} items={issues} />}
        {passed.length > 0 && <details className="review-passed">
          <summary>{t.reviewPassedItems.replace('{n}', String(passed.length))}<ChevronDown aria-hidden /></summary>
          <CheckRows result={result} items={passed} />
        </details>}
      </div>
      {onRemove && <button type="button" onClick={onRemove} aria-label={`${t.reviewUploadRemove}: ${result.fileName}`} title={t.reviewUploadRemove} className="site-icon-button"><X className="h-5 w-5" /></button>}
    </li>
  )
}

function ResultList({ results, onRemove }: { results: OgqSpecCheckResult[]; onRemove?: (index: number) => void }) {
  const sorted = results.map((result, index) => ({ result, index, status: overallStatus(result) }))
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
  return <>
    <p className="review-summary">{STATUS_ORDER.map(status => <StatusLabel key={status} status={status} count={sorted.filter(entry => entry.status === status).length} />)}</p>
    <ul className="review-results">
      {sorted.map(({ result, index }) => <ResultRow key={result.previewUrl} result={result} onRemove={onRemove && (() => onRemove(index))} />)}
    </ul>
  </>
}

export interface OgqProjectImage {
  id: string
  name: string
  url: string
}

export default function OgqSpecChecker({ projectImages = [], uploadPrimary = false }: { projectImages?: OgqProjectImage[]; uploadPrimary?: boolean }) {
  const { t, lang } = useSiteLang()
  const tReview = reviewCopy(lang)
  const copy = experienceCopy[lang]
  const toast = useToast()
  const [results, setResults] = useState<OgqSpecCheckResult[]>([])
  const [projectResults, setProjectResults] = useState<OgqSpecCheckResult[]>([])
  const [checking, setChecking] = useState(false)
  const [checkingProjects, setCheckingProjects] = useState(false)
  const [projectCheckFailed, setProjectCheckFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [uploadFailed, setUploadFailed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    setProjectCheckFailed(false)
    setCheckingProjects(projectImages.length > 0)
    Promise.allSettled(projectImages.map(async image => {
      const response = await fetch(image.url)
      if (!response.ok) throw new Error(`Image fetch failed (${response.status})`)
      const blob = await response.blob()
      const type = blob.type || (image.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg')
      return checkOgqSpec(new File([blob], image.name, { type }))
    }))
      .then(outcomes => {
        const checked = outcomes.flatMap(outcome => outcome.status === 'fulfilled' ? [outcome.value] : [])
        if (!active) {
          checked.forEach(result => URL.revokeObjectURL(result.previewUrl))
          return
        }
        setProjectCheckFailed(outcomes.some(outcome => outcome.status === 'rejected'))
        setProjectResults(previous => {
          previous.forEach(result => URL.revokeObjectURL(result.previewUrl))
          return checked
        })
      })
      .finally(() => { if (active) setCheckingProjects(false) })
    return () => { active = false }
  }, [projectImages, retry])

  const handleFiles = async (incoming: File[]) => {
    const images = incoming.filter(f => f.type === 'image/png' || f.type === 'image/jpeg')
    if (images.length < incoming.length) toast(t.dashToastFormat)
    if (images.length === 0) return
    setChecking(true)
    setUploadFailed(false)
    try {
      const outcomes = await Promise.allSettled(images.map(file => checkOgqSpec(file)))
      const checked = outcomes.flatMap(outcome => outcome.status === 'fulfilled' ? [outcome.value] : [])
      setUploadFailed(outcomes.some(outcome => outcome.status === 'rejected'))
      setResults(prev => [...prev, ...checked])
    } finally {
      setChecking(false)
    }
  }

  const removeResult = (index: number) => {
    setResults(prev => {
      URL.revokeObjectURL(prev[index].previewUrl)
      return prev.filter((_, i) => i !== index)
    })
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    void handleFiles(Array.from(e.dataTransfer.files))
  }

  return (
    <section id="review-specs" className="review-section" aria-labelledby="review-specs-title">
      <h2 id="review-specs-title">{copy.reviewTypes[0]}</h2>
      {projectImages.length > 0 && (
        <div className="review-block">
          <h3>{tReview.reviewProjectCheckTitle}</h3>
          <p className="review-desc">{tReview.reviewProjectCheckDesc.replace('{n}', String(projectImages.length))}</p>
          {checkingProjects && <p role="status" className="review-busy"><Loader2 aria-hidden />{tReview.reviewProjectCheckLoading}</p>}
          {projectCheckFailed && <StateNotice error className="mt-4" action={<Button variant="outline" onClick={() => setRetry(value => value + 1)}>{copy.retry}</Button>}>{tReview.reviewProjectCheckFailed}</StateNotice>}
          {projectResults.length > 0 && <ResultList results={projectResults} />}
        </div>
      )}

      <div className="review-block">
        <h3>{projectImages.length > 0 ? tReview.reviewUploadTitle : tReview.reviewUploadOnlyTitle}</h3>
        <p className="review-desc">{tReview.reviewUploadDesc}</p>
        {uploadFailed && <StateNotice error className="mt-4">{tReview.reviewUploadFailed}</StateNotice>}
        <div
          data-dragging={dragging}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className="review-drop"
        >
          {checking ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden /> : <ImageUp aria-hidden />}
          <p>{tReview.reviewUploadDrop}</p>
          <Button variant={uploadPrimary ? 'primary' : 'outline'} disabled={checking} onClick={() => inputRef.current?.click()}>
            {tReview.reviewUploadSelectFile}
          </Button>
          <small>{tReview.reviewUploadHint}</small>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg"
            multiple
            aria-label={tReview.reviewUploadSelectFile}
            className="hidden"
            onChange={e => {
              void handleFiles(Array.from(e.target.files ?? []))
              e.target.value = ''
            }}
          />
        </div>
        {results.length > 0 && <ResultList results={results} onRemove={removeResult} />}
        <p className="review-note">{tReview.reviewUploadDisclaimer}</p>
      </div>
    </section>
  )
}
