import { AlertTriangle, Check, CircleHelp, Loader2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import SessionNotice from '../components/SessionNotice'
import { useToast } from '../components/Toast'
import WorkflowSteps from '../components/WorkflowSteps'
import { useAuth } from '../store/AuthContext'
import { useSiteLang } from '../i18n/LanguageContext'
import { workflowCopy } from '../i18n/workflow'
import { captionSuggestCopy } from '../i18n/captionSuggest'
import { useUploads, type UploadFile } from '../store/uploads'
import type { ApiCaptionSuggestion } from '../lib/api'
import { RequestError } from '../lib/requestError'
import { CaptionApplicationError, waitForCaptionApplication } from '../lib/captionApplication'
import type { NormalizedRect } from '../lib/style'

type Anchor = 'top' | 'bottom'
type Choice = { text: string; anchor: Anchor }
type Step = 'detect' | 'analyze' | 'review'

const TOP_BOX: NormalizedRect = { x: 0.1, y: 0.04, width: 0.8, height: 0.22 }
const BOTTOM_BOX: NormalizedRect = { x: 0.1, y: 0.74, width: 0.8, height: 0.22 }
const defaultBoxFor = (anchor: Anchor): NormalizedRect => (anchor === 'top' ? TOP_BOX : BOTTOM_BOX)
const TEXTLESS_ERROR_CODES = new Set(['OCR_TEXT_NOT_FOUND', 'OCR_KOREAN_NOT_FOUND'])
const truncate12 = (value: string) => Array.from(value).slice(0, 12).join('')

export default function CaptionSuggest() {
  const { token, user, checkingSession } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const { lang } = useSiteLang()
  const t = captionSuggestCopy(lang)
  const w = workflowCopy[lang]
  const { files, selectedFileIds, projectStatus, refreshProject, getLatestProjectResults, addOcrRegion, suggestCaption } = useUploads()

  const [pipelineLoading, setPipelineLoading] = useState(true)
  const [step, setStep] = useState<Step>('detect')
  const [activeFileId, setActiveFileId] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<Record<string, ApiCaptionSuggestion>>({})
  const [analyzing, setAnalyzing] = useState<Record<string, boolean>>({})
  const [analyzeErrors, setAnalyzeErrors] = useState<Record<string, boolean>>({})
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [reviewFiles, setReviewFiles] = useState<UploadFile[] | null>(null)
  const [applyResults, setApplyResults] = useState<Record<string, 'applied' | 'failed' | 'pending'>>({})
  const submitted = useRef(new Set<string>())
  const applyLock = useRef(false)
  const [applying, setApplying] = useState(false)
  const [applyProgress, setApplyProgress] = useState({ done: 0, total: 0 })

  const selectedFiles = useMemo(() => files.filter(file => selectedFileIds.includes(file.id)), [files, selectedFileIds])
  const textless = useMemo(() => selectedFiles.filter(file => file.analysis && file.analysis.regions.length === 0), [selectedFiles])
  // projectStatus flips to completed/failed slightly before the matching getProjectResults() call
  // (triggered inside that same refreshProject()) lands analysis data onto `files` — wait for both.
  const resultsReady = selectedFiles.length > 0 && selectedFiles.every(file => Boolean(file.analysis))

  useEffect(() => {
    if (step === 'review' || !projectStatus || projectStatus.status === 'completed') { setPipelineLoading(false); return }
    if (projectStatus.status === 'failed') {
      setPipelineLoading(false)
      // 전부 문구 없는 이미지라 실패한 경우는 이 화면이 바로 다루는 정상 흐름이라 경고하지 않는다.
      const onlyTextless = projectStatus.assets.length > 0 && projectStatus.assets.every(asset => asset.status !== 'failed' || TEXTLESS_ERROR_CODES.has(asset.errorCode ?? ''))
      if (!onlyTextless) toast(projectStatus.message || t.loading)
      return
    }
    setPipelineLoading(true)
    const timer = window.setInterval(() => {
      refreshProject().catch(error => { setPipelineLoading(false); toast(error instanceof Error ? error.message : t.loading) })
    }, 1500)
    return () => window.clearInterval(timer)
  }, [projectStatus, refreshProject, t.loading, toast, step])

  useEffect(() => {
    if (pipelineLoading || !resultsReady || step !== 'detect') return
    if (textless.length === 0) navigate('/editor', { replace: true })
  }, [pipelineLoading, resultsReady, textless.length, navigate, step])

  const fetchSuggestion = async (file: UploadFile) => {
    setAnalyzing(prev => ({ ...prev, [file.id]: true }))
    setAnalyzeErrors(prev => ({ ...prev, [file.id]: false }))
    try {
      const result = await suggestCaption(file.id)
      setSuggestions(prev => ({ ...prev, [file.id]: result }))
      const best = result.candidates.find(candidate => candidate.best) ?? result.candidates[0]
      if (best) setChoices(prev => (prev[file.id] ? prev : { ...prev, [file.id]: { text: best.text, anchor: 'top' } }))
    } catch {
      setAnalyzeErrors(prev => ({ ...prev, [file.id]: true }))
    } finally {
      setAnalyzing(prev => ({ ...prev, [file.id]: false }))
    }
  }

  // 단계가 바뀌면 새 제목부터 보이게 한다.
  const goTo = (next: Step) => { setStep(next); window.scrollTo(0, 0) }

  const startAnalysis = () => {
    goTo('analyze')
    setActiveFileId(textless[0]?.id ?? null)
    for (const file of textless) {
      if (!suggestions[file.id] && !analyzing[file.id]) void fetchSuggestion(file)
    }
  }

  const setChoiceText = (fileId: string, text: string) => {
    setChoices(prev => ({ ...prev, [fileId]: { text: truncate12(text), anchor: prev[fileId]?.anchor ?? 'top' } }))
  }
  const setChoiceAnchor = (fileId: string, anchor: Anchor) => {
    setChoices(prev => ({ ...prev, [fileId]: { text: prev[fileId]?.text ?? '', anchor } }))
  }

  const reviewPool = reviewFiles ?? textless
  const reviewItems = reviewPool.filter(file => !removed.has(file.id) && choices[file.id]?.text.trim() && applyResults[file.id] !== 'applied')
  const canReview = textless.some(file => choices[file.id]?.text.trim())

  const handleApply = async () => {
    if (applyLock.current) return
    const chosen = reviewItems
    if (chosen.length === 0) { navigate('/editor'); return }
    applyLock.current = true
    setApplying(true)
    setApplyProgress({ done: 0, total: chosen.length })
    let hadFailure = false
    try {
      for (const file of chosen) {
        const choice = choices[file.id]
        let accepted = submitted.current.has(file.id)
        try {
          if (!accepted) {
            await addOcrRegion(file.id, choice.text, defaultBoxFor(choice.anchor), 'caption')
            submitted.current.add(file.id)
            accepted = true
          }
          await waitForCaptionApplication(refreshProject, file.assetId ?? '')
          const results = await getLatestProjectResults()
          const asset = results.assets.find(asset => asset.id === file.assetId)
          const box = defaultBoxFor(choice.anchor)
          // Reconcile a lost POST response before allowing another submission.
          const applied = asset?.ocr.regions.some(region => region.text === choice.text && region.normalizedBox &&
            ['x', 'y', 'width', 'height'].every(key => Math.abs(region.normalizedBox![key as keyof NormalizedRect] - box[key as keyof NormalizedRect]) < 0.01))
          if (!applied) throw new CaptionApplicationError('failed')
          setApplyResults(previous => ({ ...previous, [file.id]: 'applied' }))
        } catch (error) {
          hadFailure = true
          const uncertain = accepted || (error instanceof RequestError && error.status === 0)
          if (uncertain) submitted.current.add(file.id)
          setApplyResults(previous => ({ ...previous, [file.id]: uncertain && !(error instanceof CaptionApplicationError && error.reason === 'failed') ? 'pending' : 'failed' }))
        }
        setApplyProgress(progress => ({ ...progress, done: progress.done + 1 }))
      }
    } finally {
      applyLock.current = false
      setApplying(false)
    }
    if (hadFailure) toast(t.applyFailed)
    else navigate('/editor')
  }

  if (checkingSession && !user) return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">{w.checkingSession}</main>
  if (!token) return <Navigate to="/login" replace />
  if (!files.length || !projectStatus) return <Navigate to="/localize" replace />
  if (step !== 'review' && (pipelineLoading || !resultsReady)) return <main id="main-content" tabIndex={-1} role="status" aria-busy="true" className="ui-recovery-page">
    <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-dark" aria-hidden="true" />
    <span className="mt-5 block">{t.loading}</span>
  </main>
  if (textless.length === 0 && step !== 'review') return null

  const activeFile = activeFileId ? textless.find(file => file.id === activeFileId) : undefined
  const activeSuggestion = activeFile ? suggestions[activeFile.id] : undefined
  const activeChoice = activeFile ? choices[activeFile.id] : undefined

  const chosenCount = textless.filter(file => choices[file.id]?.text.trim()).length
  const anyAnalyzing = textless.some(file => analyzing[file.id])
  const isCustom = Boolean(activeChoice && !activeSuggestion?.candidates.some(candidate => candidate.text === activeChoice.text))
  const hasResults = Object.keys(applyResults).length > 0
  const [title, description] = {
    detect: [t.bannerTitle.replace('{n}', String(textless.length)), t.bannerDesc],
    analyze: [t.analyzeTitle, t.analyzeSubtitle],
    review: [t.reviewTitle, t.reviewSubtitle.replace('{n}', String(reviewItems.length))],
  }[step]

  return <main id="main-content" tabIndex={-1} className="make-page caption-page">
    <SessionNotice />
    <div className="make-head">
      <h1 className="page-title">{title}</h1>
      <p className="make-desc">{description}</p>
    </div>
    <WorkflowSteps steps={[t.stepDetect, t.stepChoose, t.stepApply]} current={['detect', 'analyze', 'review'].indexOf(step)} />

    {step === 'detect' && <>
      <ul className="caption-files">
        {selectedFiles.map(file => {
          const hasCaption = (file.analysis?.regions.length ?? 0) > 0
          return <li key={file.id}>
            <span className="make-mat"><img src={file.url} loading="lazy" decoding="async" alt="" /></span>
            <span className="localize-name" title={file.name}>{file.name}</span>
            <span className="caption-status" data-tone={hasCaption ? 'done' : 'warn'}>{hasCaption ? <Check aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<span>{hasCaption ? t.hasCaption : t.noCaption}</span></span>
          </li>
        })}
      </ul>
      <div className="make-actions">
        <p>{t.skipHint}</p>
        <div>
          <Button size="lg" variant="outline" onClick={() => navigate('/editor')}>{t.skip}</Button>
          <Button size="lg" onClick={startAnalysis}>{t.getSuggestions}</Button>
        </div>
      </div>
    </>}

    {step === 'analyze' && <>
      <div className="caption-work">
        <ul className="caption-picker" data-scroll>
          {textless.map(file => {
            const chosen = choices[file.id]?.text.trim()
            return <li key={file.id}>
              <button type="button" aria-pressed={activeFileId === file.id} onClick={() => setActiveFileId(file.id)}>
                <span className="make-mat"><img src={file.url} loading="lazy" decoding="async" alt="" /></span>
                <span>
                  <b title={file.name}>{file.name}</b>
                  <small data-tone={!analyzing[file.id] && chosen ? 'done' : undefined}>{analyzing[file.id] ? t.analyzingShort : chosen ? <><Check aria-hidden="true" /><span>{chosen}</span></> : analyzeErrors[file.id] ? t.notChosen : t.waiting}</small>
                </span>
              </button>
            </li>
          })}
        </ul>
        {activeFile && <div className="caption-preview make-mat">
          <img src={activeFile.url} alt={activeFile.name} />
          {activeChoice?.text && <span data-anchor={activeChoice.anchor}>{activeChoice.text}</span>}
        </div>}
        {activeFile && <div className="caption-choose">
          {analyzing[activeFile.id] ? <p role="status" className="make-status"><Loader2 className="animate-spin" aria-hidden="true" />{t.analyzing}</p>
            : analyzeErrors[activeFile.id] ? <div role="alert" className="caption-failed"><p>{t.analyzeFailed}</p><Button variant="outline" onClick={() => void fetchSuggestion(activeFile)}>{t.retry}</Button></div>
              : activeSuggestion ? <>
                <section>
                  <h2>{t.suggestedCaptions}</h2>
                  <div className="caption-candidates">
                    {activeSuggestion.candidates.map((candidate, index) => <button key={index} type="button" className="make-option" aria-pressed={activeChoice?.text === candidate.text} onClick={() => setChoiceText(activeFile.id, candidate.text)}>
                      <span>{candidate.text}</span>
                      {candidate.best && <span className="make-badge">{t.recommended}</span>}
                      <Check aria-hidden="true" />
                    </button>)}
                  </div>
                </section>
                <section>
                  <label className="make-label" htmlFor="caption-custom">{t.customInput}</label>
                  <input id="caption-custom" type="text" className="ui-input" maxLength={12} placeholder={t.customPlaceholder} value={isCustom ? activeChoice!.text : ''} onChange={event => setChoiceText(activeFile.id, event.target.value)} />
                </section>
                <section role="group" aria-labelledby="caption-position" className="caption-position">
                  <p id="caption-position" className="make-label">{t.position}</p>
                  <div className="make-segment">
                    {(['top', 'bottom'] as const).map(anchor => <button key={anchor} type="button" aria-pressed={(activeChoice?.anchor ?? 'top') === anchor} onClick={() => setChoiceAnchor(activeFile.id, anchor)}>{anchor === 'top' ? t.positionTop : t.positionBottom}</button>)}
                  </div>
                </section>
                <section className="caption-analysis">
                  <h2>{t.aiAnalysis}</h2>
                  <dl>
                    <div><dt>{t.emotionLabel}</dt><dd>{activeSuggestion.emotion}</dd></div>
                    <div><dt>{t.actionLabel}</dt><dd>{activeSuggestion.action}</dd></div>
                    <div><dt>{t.situationLabel}</dt><dd>{activeSuggestion.situations.join(', ')}</dd></div>
                  </dl>
                </section>
              </> : null}
        </div>}
      </div>
      <div className="make-actions">
        <p role="status">{canReview ? t.chosenCount.replace('{done}', String(chosenCount)).replace('{total}', String(textless.length)) : anyAnalyzing ? t.analyzing : t.needChoice}</p>
        <div>
          <Button size="lg" variant="outline" onClick={() => goTo('detect')}>{t.backToDetect}</Button>
          <Button size="lg" disabled={!canReview} onClick={() => { setReviewFiles([...textless]); goTo('review') }}>{t.reviewAllAtOnce}</Button>
        </div>
      </div>
    </>}

    {step === 'review' && <>
      <ul className="caption-review">
        {reviewPool.map(file => {
          const isRemoved = removed.has(file.id)
          const choice = choices[file.id]
          const result = applyResults[file.id]
          if (!choice?.text.trim() && !isRemoved) return null
          return <li key={file.id}>
            <span className="make-mat"><img src={file.url} loading="lazy" decoding="async" alt="" /></span>
            <div>
              {isRemoved ? <p className="make-hint">{t.removedNotice}</p> : <b>{choice?.text}</b>}
              <small title={file.name}>{file.name}</small>
              {result && <p role="status" className="caption-status" data-tone={result === 'applied' ? 'done' : result === 'pending' ? 'warn' : 'danger'}>{result === 'applied' ? <Check aria-hidden="true" /> : result === 'pending' ? <CircleHelp aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<span>{result === 'applied' ? t.applySuccess : result === 'pending' ? t.applyPending : t.applyError}</span></p>}
            </div>
            <div>
              {isRemoved
                ? <Button variant="outline" size="sm" disabled={applying} onClick={() => setRemoved(prev => { const next = new Set(prev); next.delete(file.id); return next })}>{t.undoRemove}</Button>
                : <>
                  <Button variant="outline" size="sm" disabled={applying || submitted.current.has(file.id)} onClick={() => { goTo('analyze'); setActiveFileId(file.id) }}>{t.changeCaption}</Button>
                  <Button variant="outline" size="sm" disabled={applying || submitted.current.has(file.id)} onClick={() => setRemoved(prev => new Set(prev).add(file.id))}>{t.removeCaption}</Button>
                </>}
            </div>
          </li>
        })}
      </ul>
      <div className="make-actions">
        {applying && <span className="ui-progress" aria-hidden="true"><i style={{ width: `${applyProgress.done / Math.max(1, applyProgress.total) * 100}%` }} /></span>}
        <p role="status">{applying ? t.applyingHint : hasResults ? t.resultHint : t.applyHint}</p>
        <div>
          {hasResults
            ? <Button size="lg" variant="outline" disabled={applying} onClick={() => navigate('/editor')}>{t.openEditor}</Button>
            : <Button size="lg" variant="outline" disabled={applying || submitted.current.size > 0} onClick={() => goTo('analyze')}>{t.backToAnalyze}</Button>}
          <Button size="lg" disabled={applying} onClick={() => void handleApply()}>
            {applying ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t.applying.replace('{done}', String(applyProgress.done)).replace('{total}', String(applyProgress.total))}</> : submitted.current.size > 0 ? t.checkStatus : t.applyAndContinue.replace('{n}', String(reviewItems.length))}
          </Button>
        </div>
      </div>
    </>}
  </main>
}
