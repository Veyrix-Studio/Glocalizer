import { Check, CheckCircle2, ImageIcon, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import StateNotice from '../components/StateNotice'
import SessionNotice from '../components/SessionNotice'
import { experienceCopy } from '../i18n/experience'
import { useUploads } from '../store/uploads'
import { useToast } from '../components/Toast'
import OgqSpecChecker, { type OgqProjectImage } from '../components/OgqSpecChecker'
import { useSiteLang } from '../i18n/LanguageContext'
import { reviewCopy } from '../i18n/review'
import { qaCopy } from '../i18n/qa'
import { cloudCopy } from '../i18n/cloud'
import {
  fetchOgqStickers,
  listCloudProjects,
  requestDeepReview,
  restoreCloudProject,
  type CloudProject,
  type DeepReviewFeedback,
  type OgqSticker,
} from '../lib/api'
import StickerThumbnail from '../components/StickerThumbnail'
import { displayPrompt, generationRequest, latestCompletedImages, projectDisplayName, type GenerationImage, type GenerationProject } from '../lib/generationApi'
import { useAuth } from '../store/AuthContext'
import { buttonClass } from '../components/buttonClass'

// 프로젝트 하나에 캡션이 아무리 많아도, 검색 요청 수를 합리적인 범위로 제한한다.
const MAX_KEYWORDS = 5
const STICKERS_PER_KEYWORD = 6
const MAX_DEEP_REVIEW_PROJECTS = 3

interface KeywordResult {
  keyword: string
  stickers: OgqSticker[]
  failed: boolean
}

type ReviewProject =
  | { key: string; kind: 'localization'; project: CloudProject }
  | { key: string; kind: 'generation'; project: GenerationProject; completedImages: GenerationProject['images'] }

function Skeleton({ label, count, className }: { label: string; count: number; className: string }) {
  return <div role="status" aria-label={label} aria-busy="true" className={className}>
    <span className="sr-only">{label}</span>
    {Array.from({ length: count }, (_, index) => <div key={index} aria-hidden="true" className="review-skeleton" />)}
  </div>
}

export default function Review() {
  const navigate = useNavigate()
  const { isAuthenticated, token } = useAuth()
  const { t, lang } = useSiteLang()
  const tReview = reviewCopy(lang)
  const tQa = qaCopy(lang)
  const tCloud = cloudCopy(lang)
  const copy = experienceCopy[lang]
  const { flushCloudWork, openCloudProject } = useUploads()
  const toast = useToast()
  const [retry, setRetry] = useState(0)
  const [partialFailure, setPartialFailure] = useState(false)
  const [opening, setOpening] = useState(false)
  const openingRef = useRef(false)
  const deepRequest = useRef(0)

  const [projects, setProjects] = useState<ReviewProject[] | null>(null)
  const [projectsFailed, setProjectsFailed] = useState(false)
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [projectImages, setProjectImages] = useState<OgqProjectImage[]>([])
  const [loadingWorkspace, setLoadingWorkspace] = useState(false)
  const [workspaceFailed, setWorkspaceFailed] = useState(false)
  const [keywordResults, setKeywordResults] = useState<KeywordResult[] | null>(null)
  const [deepFeedback, setDeepFeedback] = useState<DeepReviewFeedback | null>(null)
  const [loadingDeepFeedback, setLoadingDeepFeedback] = useState(false)
  const [deepFeedbackFailed, setDeepFeedbackFailed] = useState(false)

  useEffect(() => { setProjects(null); setSelectedKeys([]) }, [token])

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    setProjectsFailed(false)
    setPartialFailure(false)
    const loadLocalization = listCloudProjects().then(result => result.projects
      .filter(project => project.resultReady)
      .map((project): ReviewProject => ({ key: `localization:${project.id}`, kind: 'localization', project })))
    const loadGeneration = token
      ? generationRequest<{ projects: GenerationProject[] }>(token, '/projects').then(result => result.projects.flatMap(project => {
          const completedImages = latestCompletedImages(project).filter(image => image.url)
          return project.status === 'completed' && completedImages.length === 24
            ? [{ key: `generation:${project.id}`, kind: 'generation' as const, project, completedImages }]
            : []
        }))
      : Promise.resolve<ReviewProject[]>([])

    Promise.allSettled([loadLocalization, loadGeneration]).then(results => {
      if (!active) return
      const loaded = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
      setProjects(loaded)
      setSelectedKeys(previous => previous.every(key => loaded.some(project => project.key === key)) ? previous : previous.filter(key => loaded.some(project => project.key === key)))
      setProjectsFailed(results.every(result => result.status === 'rejected'))
      setPartialFailure(results.some(result => result.status === 'rejected') && results.some(result => result.status === 'fulfilled'))
    })
    return () => { active = false }
  }, [isAuthenticated, token, retry])

  useEffect(() => {
    if (!projects || selectedKeys.length === 0) {
      setKeywordResults(null)
      setProjectImages([])
      return
    }
    let active = true
    const selected = projects.filter(project => selectedKeys.includes(project.key))
    setLoadingWorkspace(true)
    setWorkspaceFailed(false)
    setKeywordResults(null)
    Promise.all(selected.map(async selectedProject => {
      if (selectedProject.kind === 'generation') {
        return {
          keywords: [displayPrompt(selectedProject.project.prompt), ...selectedProject.completedImages.map(image => image.caption)].filter(Boolean),
          images: selectedProject.completedImages.flatMap(image => image.url ? [{
            id: `generation:${image.id}`,
            name: `${projectDisplayName(selectedProject.project)}-${image.slot}.png`,
            url: image.url,
          }] : []),
        }
      }
      const workspace = await restoreCloudProject(selectedProject.project.id)
      return {
        keywords: workspace.results.assets.flatMap(asset => asset.ocr.regions.map(region => region.text.trim())).filter(Boolean),
        images: workspace.results.assets.flatMap(asset => {
          const url = asset.cleanedUrl ?? asset.originalUrl
          return url ? [{ id: `localization:${asset.id}`, name: asset.name, url }] : []
        }),
      }
    }))
      .then(async loaded => {
        if (!active) return
        setProjectImages(Array.from(new Map(loaded.flatMap(result => result.images).map(image => [image.id, image])).values()))
        const keywords = Array.from(new Set(loaded.flatMap(result => result.keywords))).slice(0, MAX_KEYWORDS)
        if (keywords.length === 0) {
          setKeywordResults([])
          return
        }
        const results = await Promise.all(keywords.map(async (keyword): Promise<KeywordResult> => {
          try {
            const stickers = await fetchOgqStickers(STICKERS_PER_KEYWORD, keyword)
            return { keyword, stickers, failed: false }
          } catch {
            return { keyword, stickers: [], failed: true }
          }
        }))
        if (active) setKeywordResults(results)
      })
      .catch(() => { if (active) setWorkspaceFailed(true) })
      .finally(() => { if (active) setLoadingWorkspace(false) })
    return () => { active = false }
  }, [projects, selectedKeys, retry])

  useEffect(() => {
    deepRequest.current++
    setLoadingDeepFeedback(false)
    setDeepFeedback(null)
    setDeepFeedbackFailed(false)
  }, [lang, token, selectedKeys])

  useEffect(() => () => { deepRequest.current++ }, [])

  const toggleProject = (key: string) => {
    setSelectedKeys(previous => previous.includes(key) ? previous.filter(value => value !== key) : [...previous, key])
    setDeepFeedback(null)
    setDeepFeedbackFailed(false)
  }

  const runDeepReview = async () => {
    if (!projects || loadingDeepFeedback || selectedKeys.length === 0 || selectedKeys.length > MAX_DEEP_REVIEW_PROJECTS) return
    const requestId = ++deepRequest.current
    const selected = projects.filter(project => selectedKeys.includes(project.key)).map(project => ({
      kind: project.kind,
      id: project.project.id,
    }))
    setLoadingDeepFeedback(true)
    setDeepFeedbackFailed(false)
    try {
      const feedback = await requestDeepReview(selected, lang)
      if (requestId === deepRequest.current) setDeepFeedback(feedback)
    } catch {
      if (requestId === deepRequest.current) setDeepFeedbackFailed(true)
    } finally {
      if (requestId === deepRequest.current) setLoadingDeepFeedback(false)
    }
  }

  const editProject = async (selected: ReviewProject) => {
    if (openingRef.current) return
    openingRef.current = true
    setOpening(true)
    try {
      await flushCloudWork()
      navigate(selected.kind === 'localization' ? await openCloudProject(selected.project.id) : `/generate?project=${encodeURIComponent(selected.project.id)}`)
    } catch (error) { toast(error instanceof Error ? error.message : copy.requestFailed) }
    finally { openingRef.current = false; setOpening(false) }
  }

  const selectedProjects = (projects ?? []).filter(project => selectedKeys.includes(project.key))
  const projectName = (item: ReviewProject) => item.kind === 'generation' ? projectDisplayName(item.project) : item.project.name || item.project.id.slice(0, 8)

  return (
    <div className="min-h-screen bg-card">
      <main id="main-content" tabIndex={-1} className="review-page">
        <SessionNotice />
        <h1 className="page-title">{t.hubReview}</h1>
        <p className="review-desc">{t.hubReviewDesc}</p>

        {!isAuthenticated && (
          <div className="review-empty">
            <p>{tCloud.cloudLogin}</p>
            <Button onClick={() => navigate('/login?next=/review')}>{t.navLogin}</Button>
          </div>
        )}

        {isAuthenticated && (
          <>
            <section className="review-section is-first">
              <h2>{tReview.reviewPickProjectTitle}</h2>
              <p className="review-desc">{tReview.reviewPickProjectDesc}</p>

              {projects === null && !projectsFailed && <Skeleton label={tReview.reviewProjectsLoading} count={3} className="review-projects" />}
              {(projectsFailed || partialFailure) && <StateNotice error className="mt-5" action={<Button variant="outline" onClick={() => setRetry(value => value + 1)}>{copy.retry}</Button>}>{projectsFailed ? tReview.reviewProjectsFailed : copy.partialFailure}</StateNotice>}
              {projects !== null && !projectsFailed && projects.length === 0 && (
                <div className="review-empty">
                  <p>{tReview.reviewProjectsEmpty}</p>
                  <Button variant="outline" onClick={() => navigate('/localize')}>{tReview.reviewProjectsEmptyCta}</Button>
                </div>
              )}
              {projects !== null && projects.length > 0 && (
                <div className="review-projects">
                  {projects.map(item => {
                    const imageCount = item.kind === 'localization' ? item.project.imageCount : item.completedImages.length
                    const thumbnailUrl = item.kind === 'localization' ? item.project.thumbnailUrl : null
                    const sticker: GenerationImage | undefined = item.kind === 'generation'
                      ? item.completedImages.find(image => image.caption) ?? item.completedImages[0]
                      : undefined
                    return (
                      <button key={item.key} type="button" onClick={() => toggleProject(item.key)} aria-pressed={selectedKeys.includes(item.key)} className="review-project">
                        <span className="review-thumb">
                          {sticker?.url ? <StickerThumbnail image={sticker} /> : thumbnailUrl ? <img src={thumbnailUrl} loading="lazy" decoding="async" alt="" /> : <ImageIcon aria-hidden />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <b>{projectName(item)}</b>
                          <small>{item.kind === 'localization' ? copy.localization : copy.generation} · {t.hubFiles.replace('{n}', String(imageCount))}</small>
                        </span>
                        <Check aria-hidden className="review-check" />
                      </button>
                    )
                  })}
                </div>
              )}
            </section>

            {selectedKeys.length > 0 && <nav aria-label={t.hubReview} className="review-nav"><a className="ui-link" href="#review-specs">{copy.reviewTypes[0]}</a><a className="ui-link" href="#review-ai">{copy.reviewTypes[2]}</a><a className="ui-link" href="#review-similar">{copy.reviewTypes[1]}</a></nav>}
            {workspaceFailed && selectedKeys.length > 0 && <StateNotice error className="mt-5" action={<Button variant="outline" onClick={() => setRetry(value => value + 1)}>{copy.retry}</Button>}>{tReview.reviewWorkspaceFailed}</StateNotice>}

            <OgqSpecChecker projectImages={projectImages} uploadPrimary={selectedKeys.length === 0} />

            {/* 선택한 작업을 고치러 가는 곳. 현지화 작업은 QA 검사 결과도 볼 수 있다. */}
            {selectedProjects.length > 0 && (
              <section id="review-qa" className="review-section">
                <h2>{copy.reviewAction}</h2>
                <p className="review-desc">{selectedProjects.some(item => item.kind === 'localization') ? tQa.qaEntryDesc : tReview.reviewEditDesc}</p>
                <ul className="review-edit">
                  {selectedProjects.map(item => (
                    <li key={item.key}>
                      <b>{projectName(item)}</b>
                      {item.kind === 'localization' && <Link to={`/qa?projectId=${encodeURIComponent(item.project.id)}`} className={buttonClass('outline', 'sm')}>{tQa.qaEntryOpen}</Link>}
                      <Button variant="outline" size="sm" disabled={opening} onClick={() => { void editProject(item) }}>{tReview.reviewEdit}</Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {selectedKeys.length > 0 && (
              <section id="review-ai" className="review-section">
                <div className="review-ai-head">
                  <div>
                    <h2>{tReview.reviewAiTitle}</h2>
                    <p className="review-desc">{tReview.reviewAiDesc}</p>
                  </div>
                  <Button onClick={() => { void runDeepReview() }} disabled={loadingDeepFeedback || loadingWorkspace || selectedKeys.length > MAX_DEEP_REVIEW_PROJECTS} className="shrink-0">
                    {loadingDeepFeedback ? <><Loader2 aria-hidden className="h-5 w-5 animate-spin motion-reduce:animate-none" />{tReview.reviewAiLoading}</> : tReview.reviewAiCta}
                  </Button>
                </div>
                {selectedKeys.length > MAX_DEEP_REVIEW_PROJECTS && <p role="alert" className="mt-4 text-sm font-semibold text-warn">{tReview.reviewAiLimit}</p>}
                {deepFeedbackFailed && <StateNotice error className="mt-5">{tReview.reviewAiFailed}</StateNotice>}

                {deepFeedback && (
                  <div className="review-feedback">
                    <div>
                      <h3>{tReview.reviewAiScore} <span className="tabular-nums">{deepFeedback.readinessScore} / 100</span></h3>
                      <span aria-hidden className="ui-progress mt-3"><i style={{ width: `${deepFeedback.readinessScore}%` }} /></span>
                      <p className="mt-3">{deepFeedback.summary}</p>
                    </div>
                    <div><h3>{tReview.reviewAiFixes}</h3><ol className="review-fixes">{deepFeedback.priorityFixes.map(item => <li key={item.title}><b>{item.title}</b><p>{item.reason}</p><p className="font-semibold text-ink">{item.action}</p></li>)}</ol></div>
                    {deepFeedback.imageFeedback.length > 0 && <div><h3>{tReview.reviewAiImages}</h3><ul className="review-comments">{deepFeedback.imageFeedback.map(item => <li key={item.imageName}><b>{item.imageName}</b><p>{item.feedback}</p></li>)}</ul></div>}
                    {deepFeedback.localizationFeedback.length > 0 && <div><h3>{tReview.reviewAiLocalization}</h3><ul className="review-comments">{deepFeedback.localizationFeedback.map(item => <li key={item.language}><b>{item.language}</b><p>{item.feedback}</p></li>)}</ul></div>}
                    <div><h3>{tReview.reviewAiStrengths}</h3><ul className="review-strengths">{deepFeedback.strengths.map(item => <li key={item}><CheckCircle2 aria-hidden />{item}</li>)}</ul></div>
                    <p className="review-note">{deepFeedback.disclaimer}</p>
                  </div>
                )}
              </section>
            )}

            {selectedKeys.length > 0 && (
              <section id="review-similar" className="review-section">
                <h2>{tReview.reviewSimilarTitle}</h2>
                <p className="review-desc">{tReview.reviewSimilarDesc}</p>
                {loadingWorkspace && <Skeleton label={tReview.reviewLoadingWorkspace} count={6} className="review-stickers" />}
                {keywordResults !== null && keywordResults.length === 0 && <p className="review-desc mt-5">{tReview.reviewNoKeywords}</p>}

                {keywordResults?.map(result => (
                  <div key={result.keyword} className="mt-7">
                    <h3>&ldquo;{result.keyword}&rdquo;</h3>
                    {result.failed && <p className="review-desc">{tReview.reviewKeywordFailed}</p>}
                    {!result.failed && result.stickers.length === 0 && <p className="review-desc">{tReview.reviewKeywordEmpty}</p>}
                    {!result.failed && result.stickers.length > 0 && (
                      <ul className="review-stickers">
                        {result.stickers.map(sticker => {
                          const category = sticker.categories[0]
                          const categoryLabel = category ? (lang === 'ko' ? category.krName : category.enName) : null
                          return (
                            <li key={sticker.assetId}>
                              <div>
                                <img src={sticker.thumbnailUrl} alt={sticker.title ?? ''} loading="lazy" />
                                {sticker.animated && <span>{tReview.reviewAnimatedBadge}</span>}
                              </div>
                              {sticker.title && <p title={sticker.title}>{sticker.title}</p>}
                              {categoryLabel && <small>{categoryLabel}</small>}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                ))}
              </section>
            )}

            <section className="review-section">
              <h2>{tReview.reviewChecklistTitle}</h2>
              <ul className="review-checklist">{tReview.reviewChecklistItems.map(item => <li key={item}>{item}</li>)}</ul>
              <p className="review-note">{tReview.reviewChecklistDisclaimer}</p>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
