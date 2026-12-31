import { requestErrorMessage } from '../lib/requestError'
import { enqueueRemainingGeneration } from '../lib/generationApi'
import { workflowCopy } from '../i18n/workflow'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronDown, Download, Globe2, Loader2, ShieldCheck } from 'lucide-react'
import AILocalizationBadge from '../components/AILocalizationBadge'
import Button from '../components/Button'
import { BatchForm, CaptionPanel, ChipGroup, GenerationCanvas, GenerationHistory, GenerationSkeleton, PlanEditor, ReferenceDrop, SlotGrid, StageActions } from '../components/GenerateParts'
import StateNotice from '../components/StateNotice'
import SessionNotice from '../components/SessionNotice'
import WorkflowSteps from '../components/WorkflowSteps'
import { experienceCopy } from '../i18n/experience'
import Modal from '../components/Modal'
import { projectAlerts } from '../lib/projectAlerts'
import { libraryProjects } from '../lib/projectLibrary'
import { useAuth } from '../store/AuthContext'
import { useProjects } from '../store/ProjectsContext'
import { useSiteLang } from '../i18n/LanguageContext'
import { generationCopy } from '../i18n/generation'
import { DEFAULT_CAPTION_STYLE, displayPrompt, downloadGeneration, downloadGenerationSet, downloadGenerationSets, fetchGenerationFile, generationRequest, latestCompletedImages, prepareReference, type CaptionStyle, type GenerationProject, type StickerPlanItem } from '../lib/generationApi'
import { useUploads } from '../store/uploads'
import { isProcessedProject } from '../lib/workspaceResume'

const categories = ['animal', 'pet', 'person', 'baby', 'couple', 'food', 'drink', 'object', 'plant', 'fantasy', 'robot', 'monster'] as const
// 그림체와 성격은 고르는 결이 달라 묶음을 나눈다. 선택 상태는 하나로 합쳐 프롬프트에 붙인다.
const styleTags = ['simple', 'bold', 'pastel', 'vivid', 'monotone', 'watercolor', 'crayon', 'lineart', 'retro', 'glossy'] as const
const moodTags = ['cute', 'chubby', 'fluffy', 'playful', 'funny', 'chic', 'warm', 'cool', 'emotional', 'energetic'] as const
const tagGroups = [{ key: 'styleTags', values: styleTags }, { key: 'moodTags', values: moodTags }] as const
type CaptionSaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error'
type BatchDraftItem = { prompt: string; reference?: string }
type BatchDoneItem = { projectId: string; prompt: string }
const BATCH_STORAGE_KEY = 'glocalizer:generateBatch:v1'

function sameCaptionStyle(left: CaptionStyle, right: CaptionStyle): boolean {
  return left.anchor === right.anchor && left.size === right.size && left.color === right.color && left.stroke === right.stroke
}

const conditions = {
  animal: 'animal character', pet: 'pet dog or cat character', person: 'human character', baby: 'baby character',
  couple: 'couple of two characters', food: 'food character', drink: 'drink character', object: 'everyday object character',
  plant: 'plant or flower character', fantasy: 'fantasy creature character', robot: 'robot character', monster: 'friendly monster character',
  simple: 'simple minimal design', bold: 'bold thick outlines', pastel: 'soft pastel colors', vivid: 'vivid saturated colors',
  monotone: 'monotone limited palette', watercolor: 'watercolour painted texture', crayon: 'crayon hand-drawn texture',
  lineart: 'clean line art with flat fills', retro: 'retro 90s cartoon style', glossy: 'glossy shiny shading',
  cute: 'cute', chubby: 'chubby round body', fluffy: 'fluffy furry texture', playful: 'playful personality',
  funny: 'humorous and expressive', chic: 'chic personality', warm: 'warm and friendly', cool: 'cool and confident',
  emotional: 'soft emotional mood', energetic: 'energetic and lively',
}

export default function Generate() {
  const { token, user, checkingSession } = useAuth(); const navigate = useNavigate(); const { addFiles, projectStatus: workspaceStatus, flushCloudWork, resetWorkflow } = useUploads(); const { lang } = useSiteLang(); const t = generationCopy(lang); const w = workflowCopy[lang]; const copy = experienceCopy[lang]
  const [params, setParams] = useSearchParams(); const [projects, setProjects] = useState<GenerationProject[]>([]); const [enabled, setEnabled] = useState(false); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false)
  const [prompt, setPrompt] = useState(''); const [reference, setReference] = useState<string>(); const [category, setCategory] = useState<typeof categories[number]>(); const [selectedTags, setSelectedTags] = useState<(typeof styleTags[number] | typeof moodTags[number])[]>([]); const [uploading, setUploading] = useState(false)
  const [chosenSlot, setSlot] = useState(0); const [caption, setCaption] = useState(''); const [captionStyle, setCaptionStyle] = useState<CaptionStyle>(DEFAULT_CAPTION_STYLE); const [captionImageId, setCaptionImageId] = useState<string | null>(null); const [captionSaveStatus, setCaptionSaveStatus] = useState<CaptionSaveStatus>('idle'); const [revision, setRevision] = useState(''); const [planDraft, setPlanDraft] = useState<StickerPlanItem[]>([]); const [selectedSlots, setSelectedSlots] = useState<number[]>([]); const [targetCount, setTargetCount] = useState(8); const [completeOpen, setCompleteOpen] = useState(false)
  const mutationLock = useRef(false); const planDirty = useRef(false); const selectionDirty = useRef(false); const planProjectId = useRef<string | undefined>(undefined); const selectionProjectId = useRef<string | undefined>(undefined);
  const [notice, setNotice] = useState('')
  const [creationMode, setCreationMode] = useState<'single' | 'batch'>('single')
  const [batchDraft, setBatchDraft] = useState<BatchDraftItem[]>([{ prompt: '' }])
  const [batchQueue, setBatchQueue] = useState<BatchDraftItem[]>([])
  const [batchDone, setBatchDone] = useState<BatchDoneItem[]>([])
  const [batchActive, setBatchActive] = useState(false)
  const creationFolder = useRef(params.get('folder'))
  if (params.has('folder') || (!params.has('project') && !batchActive)) creationFolder.current = params.get('folder')
  const batchPendingItem = useRef<BatchDraftItem | null>(null)
  const canvas = useRef<HTMLDivElement>(null); const polling = useRef(false); const captionSaveQueue = useRef<Promise<void>>(Promise.resolve()); const captionSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null); const savedCaptionDrafts = useRef(new Map<string, { caption: string; style: CaptionStyle }>())
  const activeProject = projects.find(item => (item.status ?? 'active') === 'active')
  const project = projects.find(item => item.id === params.get('project')) ?? (params.get('new') === '1' && !activeProject ? undefined : activeProject ?? projects[0])
  polling.current = projects.some(item => item.images.some(image => ['queued', 'running'].includes(image.status)))
  // 대표 캐릭터만 있는 동안에는 다른 작업에서 고른 칸이 남아 있어도 대표 캐릭터를 보여준다.
  const slot = project?.images.some(item => item.slot > 0) ? chosenSlot : 0
  const completedImages = useMemo(() => project ? latestCompletedImages(project) : [], [project])
  const completedSlots = useMemo(() => new Set(completedImages.map(image => image.slot)), [completedImages])
  const latest = project?.images.filter(image => image.slot === slot).at(-1)
  const image = completedImages.find(item => item.slot === slot)
  const projectStatus = project?.status ?? (completedImages.length === 24 ? 'completed' : 'active')
  const captionTargetKey = project && image ? `${project.id}:${image.id}` : ''
  const activeCaptionTarget = useRef('')
  activeCaptionTarget.current = captionTargetKey
  const busy = submitting || !!project?.images.some(item => ['queued', 'running'].includes(item.status))
  const plan = useMemo(() => project?.plan ?? [], [project])
  const pendingSlots = useMemo(() => new Set((project?.images ?? []).filter(item => item.status === 'queued' || item.status === 'running').map(item => item.slot)), [project])
  const remainingSlots = useMemo(() => planDraft.filter(item => (batchActive || selectedSlots.includes(item.slot)) && !completedSlots.has(item.slot) && !pendingSlots.has(item.slot)).map(item => item.slot), [planDraft, batchActive, selectedSlots, completedSlots, pendingSlots])
  const selectedReady = selectedSlots.length === targetCount - 1 && selectedSlots.every(value => completedSlots.has(value)) && completedSlots.has(0) && pendingSlots.size === 0
  const { refresh: refreshShared } = useProjects()
  const loaded = useRef(false); const knownNews = useRef<string | null>(null)
  const load = useCallback(async () => { if (!token) return []; const [config, result] = await Promise.all([generationRequest<{ enabled: boolean }>(token, '/config'), generationRequest<{ projects: GenerationProject[] }>(token, '/projects')]); setEnabled(config.enabled); loaded.current = true; setProjects(result.projects); return result.projects }, [token])
  // 헤더의 종은 공용 목록을 본다. 종에 보일 소식이 달라졌을 때만 공용 목록을 한 번 새로 받는다. 처음 받은 값은 기준으로만 삼는다.
  useEffect(() => {
    if (!loaded.current) return
    const news = projectAlerts(libraryProjects([], projects)).map(alert => alert.id).join()
    const before = knownNews.current
    knownNews.current = news
    if (before !== null && before !== news) refreshShared()
  }, [projects, refreshShared])
  useEffect(() => { let disposed = false; const refresh = async () => { try { await load() } catch (reason) { if (!disposed) setError(requestErrorMessage(reason, lang, copy.requestFailed)) } finally { if (!disposed) setLoading(false) } }; void refresh(); const interval = setInterval(() => { if (polling.current && document.visibilityState === 'visible') void refresh() }, 4000); return () => { disposed = true; clearInterval(interval) } }, [load, lang, copy.requestFailed])
  // 탭을 새로고침해도 일괄 생성 대기열/완료 목록이 유지되도록 로컬에 저장한다. 진행 중인 개별 캐릭터는
  // 서버 워커가 계속 처리하므로, 여기서는 "다음에 뭘 만들지"만 들고 있으면 된다.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BATCH_STORAGE_KEY)
      if (!raw) return
      const saved = JSON.parse(raw) as { queue?: BatchDraftItem[]; done?: BatchDoneItem[]; active?: boolean }
      if (saved.queue?.length) setBatchQueue(saved.queue)
      if (saved.done?.length) setBatchDone(saved.done)
      if (saved.active) setBatchActive(true)
    } catch { /* 저장소를 못 읽어도(프라이빗 모드 등) 이번 세션에서 새로 시작하면 된다 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    try {
      if (!batchActive && !batchQueue.length && !batchDone.length) { localStorage.removeItem(BATCH_STORAGE_KEY); return }
      localStorage.setItem(BATCH_STORAGE_KEY, JSON.stringify({ queue: batchQueue, done: batchDone, active: batchActive }))
    } catch { /* 저장소를 못 써도 이번 탭에서는 그대로 진행된다 */ }
  }, [batchQueue, batchDone, batchActive])
  // Only hydrate drafts when selecting another image; polling updates must not replace an unsaved local draft.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setCaption(image?.caption ?? ''); setCaptionStyle(image?.caption_style ?? DEFAULT_CAPTION_STYLE); setCaptionImageId(image?.id ?? null); setCaptionSaveStatus('idle') }, [image?.id])
  useEffect(() => { setRevision(latest?.prompt ?? '') }, [latest?.id, latest?.prompt])
  const serverPlan = JSON.stringify(plan)
  useEffect(() => {
    if (planProjectId.current !== project?.id || !planDirty.current) {
      setPlanDraft(JSON.parse(serverPlan) as StickerPlanItem[])
      if (planProjectId.current !== project?.id) planDirty.current = false
      planProjectId.current = project?.id
    }
  }, [project?.id, serverPlan])
  const serverSelection = JSON.stringify(project?.selected_slots ?? null)
  useEffect(() => {
    if (selectionDirty.current && selectionProjectId.current === project?.id) return
    const saved = JSON.parse(serverSelection) as number[] | null
    const existing = project?.images.some(item => item.slot > 0) ?? false
    const slots = saved ?? (batchActive || existing ? Array.from({ length: 23 }, (_, index) => index + 1) : Array.from({ length: 7 }, (_, index) => index + 1))
    setSelectedSlots(slots)
    setTargetCount(slots.length + 1)
    selectionDirty.current = false
    selectionProjectId.current = project?.id
  }, [project?.id, serverSelection, batchActive, project?.images])
  const persistCaptionDraft = useCallback((projectId: string, imageId: string, draftCaption: string, draftStyle: CaptionStyle) => {
    const targetKey = `${projectId}:${imageId}`
    const operation = captionSaveQueue.current.catch(() => undefined).then(async () => {
      if (activeCaptionTarget.current === targetKey) setCaptionSaveStatus('saving')
      await generationRequest(token!, `/projects/${projectId}/images/${imageId}`, 'PATCH', { caption: draftCaption, style: draftStyle })
      savedCaptionDrafts.current.set(targetKey, { caption: draftCaption, style: draftStyle })
      setProjects(previous => previous.map(item => item.id !== projectId ? item : {
        ...item,
        images: item.images.map(projectImage => projectImage.id === imageId ? { ...projectImage, caption: draftCaption, caption_style: draftStyle } : projectImage),
      }))
      if (activeCaptionTarget.current === targetKey) setCaptionSaveStatus('saved')
    })
    captionSaveQueue.current = operation.catch(() => undefined)
    void operation.catch(() => { if (activeCaptionTarget.current === targetKey) setCaptionSaveStatus('error') })
    return operation
  }, [token])
  const flushCaptionDraft = useCallback(async () => {
    if (captionSaveTimer.current) {
      clearTimeout(captionSaveTimer.current)
      captionSaveTimer.current = null
    }
    if (!project || !image || projectStatus !== 'active' || captionImageId !== image.id) return captionSaveQueue.current
    const targetKey = `${project.id}:${image.id}`
    await captionSaveQueue.current
    const savedDraft = savedCaptionDrafts.current.get(targetKey)
    const savedCaption = savedDraft?.caption ?? image.caption ?? ''
    const savedStyle = savedDraft?.style ?? image.caption_style ?? DEFAULT_CAPTION_STYLE
    if (caption === savedCaption && sameCaptionStyle(captionStyle, savedStyle)) return
    await persistCaptionDraft(project.id, image.id, caption, captionStyle)
  }, [caption, captionImageId, captionStyle, image, project, projectStatus, persistCaptionDraft])
  const flushCaptionDraftRef = useRef(flushCaptionDraft)
  flushCaptionDraftRef.current = flushCaptionDraft
  useEffect(() => () => { void flushCaptionDraftRef.current().catch(() => undefined) }, [])
  useEffect(() => {
    if (!project || !image || projectStatus !== 'active' || captionImageId !== image.id) return
    const targetKey = `${project.id}:${image.id}`
    const savedDraft = savedCaptionDrafts.current.get(targetKey)
    const savedCaption = savedDraft?.caption ?? image.caption ?? ''
    const savedStyle = savedDraft?.style ?? image.caption_style ?? DEFAULT_CAPTION_STYLE
    if (caption === savedCaption && sameCaptionStyle(captionStyle, savedStyle)) return
    setCaptionSaveStatus('pending')
    const timer = setTimeout(() => {
      captionSaveTimer.current = null
      void persistCaptionDraft(project.id, image.id, caption, captionStyle).catch(() => undefined)
    }, 600)
    captionSaveTimer.current = timer
    return () => {
      clearTimeout(timer)
      if (captionSaveTimer.current === timer) captionSaveTimer.current = null
    }
  }, [caption, captionImageId, captionStyle, image, project, projectStatus, persistCaptionDraft])
  const selectSlot = async (nextSlot: number) => {
    try { await flushCaptionDraft(); setSlot(nextSlot); canvas.current?.scrollIntoView({ block: 'nearest' }) } catch { /* Keep the current image selected so its draft remains visible for retry. */ }
  }
  const selectProject = async (projectId: string) => {
    try { await flushCaptionDraft(); setParams({ project: projectId }); setSlot(0) } catch { /* Keep the current project selected so its draft remains visible for retry. */ }
  }
  const action = async (fn: () => Promise<unknown>) => {
    if (mutationLock.current) return
    mutationLock.current = true
    setSubmitting(true); setError(''); setNotice('')
    try { await fn(); await load() }
    catch (reason) { setError(requestErrorMessage(reason, lang, copy.requestFailed)); await load().catch(() => undefined) }
    finally { mutationLock.current = false; setSubmitting(false) }
  }
  // 단일 생성과 일괄 생성이 같은 "프로젝트 생성 + 대표 캐릭터 슬롯0 요청"을 공유한다.
  const createProject = (projectPrompt: string, projectReference?: string) => action(async () => { const created = await generationRequest<GenerationProject>(token!, '/projects', 'POST', { prompt: projectPrompt, reference: projectReference, folderId: creationFolder.current }); setProjects(previous => [created, ...previous]); setParams({ project: created.id, ...(creationFolder.current ? { folder: creationFolder.current } : {}) }); await generationRequest(token!, `/projects/${created.id}/images`, 'POST', { slot: 0, prompt: '중립 표정으로 전체 캐릭터 디자인을 보여주세요.' }) })
  const create = () => { const instructions = [category ? `Category: ${conditions[category]}.` : '', selectedTags.length ? `Style and personality: ${selectedTags.map(tag => conditions[tag]).join(', ')}.` : '', prompt.trim()].filter(Boolean).join('\n'); return createProject(instructions, reference) }
  const attach = async (files: FileList | null, onDone?: (dataUrl: string) => void) => { if (!files?.length || uploading) return; if (files.length !== 1) { setError(t.oneImage); return } setUploading(true); setError(''); try { const dataUrl = await prepareReference(files[0]); if (onDone) onDone(dataUrl); else setReference(dataUrl) } catch { setError(t.imageError) } finally { setUploading(false) } }
  const startBatch = () => {
    const queue = batchDraft.filter(row => row.prompt.trim()).map(row => ({ prompt: row.prompt.trim(), reference: row.reference }))
    if (!queue.length) return
    setBatchQueue(queue); setBatchDone([]); setBatchActive(true); setBatchDraft([{ prompt: '' }]); setCreationMode('single'); setError('')
  }
  const createPlan = () => action(async () => { const result = await generationRequest<{ plan: StickerPlanItem[] }>(token!, `/projects/${project!.id}/plan`, 'POST'); setPlanDraft(result.plan); planDirty.current = false })
  const savePlan = async () => { await generationRequest(token!, `/projects/${project!.id}/plan`, 'PATCH', { plan: planDraft, selectedSlots }); planDirty.current = false; selectionDirty.current = false }
  const generateAll = () => action(async () => {
    await flushCaptionDraft()
    const queued = await enqueueRemainingGeneration(token!, project!.id, planDraft, batchActive ? planDraft.map(item => item.slot) : selectedSlots)
    planDirty.current = false; selectionDirty.current = false
    if (queued.slots.length) setSlot(queued.slots[0])
    if (queued.recovered) setNotice(w.batchRecovered)
  })
  const confirmBase = () => action(async () => {
    await flushCaptionDraft()
    try { await generationRequest(token!, `/projects/${project!.id}/confirm`, 'POST') }
    catch (error) {
      const fresh = await generationRequest<GenerationProject>(token!, `/projects/${project!.id}`)
      if (!fresh.confirmed) throw error
    }
    // Confirmation is durable even when the plan API fails; leave a visible retry action.
    try {
      const created = await generationRequest<{ plan: StickerPlanItem[] }>(token!, `/projects/${project!.id}/plan`, 'POST')
      setPlanDraft(created.plan); planDirty.current = false
    } catch { setError(w.planRetry) }
  })
  const sendToLocalization = () => action(async () => {
    if (!project || projectStatus !== 'completed') return
    const files: File[] = []
    for (let start = 0; start < completedImages.length; start += 4) files.push(...await Promise.all(completedImages.slice(start, start + 4).map(item => fetchGenerationFile(token!, project.id, item.id, item.slot))))
    // 처리가 끝난 현지화 작업이 열려 있으면 거기에 이어 붙일 수 없으니 먼저 닫는다.
    if (isProcessedProject(workspaceStatus?.status)) { await flushCloudWork(); resetWorkflow() }
    addFiles(files); navigate('/localize')
  })
  const resetToNewWork = () => { setParams({ new: '1', ...(creationFolder.current ? { folder: creationFolder.current } : {}) }); setSlot(0); setPrompt(''); setReference(undefined); setCategory(undefined); setSelectedTags([]); setError('') }
  const startNew = async () => { try { await flushCaptionDraft() } catch { return } if (activeProject) { setParams({ project: activeProject.id }); setError(t.activeExists); return } resetToNewWork() }
  // 프로젝트 완료 후 진행 중 프로젝트가 남아 있는지 다시 확인한 다음 다음 작업을 엽니다. 일괄 생성 중이면
  // 방금 끝난 캐릭터를 완료 목록에 적어두기만 하고, 다음 캐릭터를 실제로 시작하는 건 아래 오케스트레이션
  // effect가 project가 undefined로 바뀐 걸 보고 이어서 한다(락을 쥔 채로 다음 action을 호출할 수 없어서다).
  const completeProject = async () => {
    if (!project || mutationLock.current) return
    mutationLock.current = true
    setSubmitting(true); setError('')
    try {
      await flushCaptionDraft()
      await generationRequest(token!, `/projects/${project.id}/complete`, 'POST')
      setCompleteOpen(false)
      if (batchActive) setBatchDone(previous => [...previous, { projectId: project.id, prompt: project.prompt }])
      const freshProjects = await load() ?? []
      const stillActive = freshProjects.find(item => (item.status ?? 'active') === 'active')
      if (stillActive) { setParams({ project: stillActive.id }); setError(t.activeExists) } else resetToNewWork()
    } catch (reason) { setError(requestErrorMessage(reason, lang, copy.requestFailed)) } finally { mutationLock.current = false; setSubmitting(false) }
  }
  // 일괄 생성 오케스트레이션: 사람이 매번 누르던 확정→구성→생성→완료 단계를 폴링 결과를 보고 자동으로 이어간다.
  // 대표 캐릭터 확정도 사람 승인 없이 자동 통과시킨다 — 캐릭터 하나(~24장)당 실비용이 작아서(~$1.4) 이상한
  // 결과가 나와도 낭비가 크지 않고, "자동으로 다 돌린다"는 요청에 맞춘 선택이다. 나중에 승인 단계를 되살리고
  // 싶으면 이 블록의 confirmBase 자동 호출 조건만 지우면 된다.
  useEffect(() => {
    if (!batchActive || loading || submitting || mutationLock.current) return
    if (!activeProject) {
      // 서버에 진행 중인 프로젝트가 없다(막 완료됐거나 아직 시작 전) — 다음 캐릭터를 만들 차례다. project가
      // 아니라 activeProject로 판단해야, 사용자가 지난 프로젝트를 구경하는 중이어도 배치가 멈추지 않는다.
      // action()은 실패해도 던지지 않고 error만 채우므로, 시도 중인 항목은 성공(= activeProject가 생겨남)을
      // 직접 확인하기 전까지 큐에서 빼지 않는다 — 안 그러면 일시적 실패로 캐릭터 하나가 그냥 사라진다.
      if (batchPendingItem.current || !batchQueue.length) { if (!batchQueue.length) setBatchActive(false); return }
      batchPendingItem.current = batchQueue[0]
      void createProject(batchQueue[0].prompt, batchQueue[0].reference)
      return
    }
    if (!project) return // activeProject는 있지만 아직 목록에 막 반영되는 중 — 다음 폴링을 기다린다
    if (batchPendingItem.current) { setBatchQueue(previous => previous.slice(1)); batchPendingItem.current = null }
    // 사용자가 "생성 작업" 목록에서 다른(지난) 프로젝트를 보고 있는 동안에는 건드리지 않는다 — confirmBase 등은
    // 화면에 보이는 project를 기준으로 동작하므로, 여기서 넘어가면 엉뚱한 프로젝트를 자동 확정/완료시킬 수 있다.
    // 서버는 소유자당 active 프로젝트를 1개만 허용하므로, 지금 활성 프로젝트는 항상 배치가 만든 그 캐릭터다.
    if (project.id !== activeProject.id) return
    if (!project.confirmed) {
      if (completedImages.some(item => item.slot === 0) && !pendingSlots.has(0)) void confirmBase()
      return
    }
    if (remainingSlots.length > 0 && pendingSlots.size === 0) { void generateAll(); return }
    if (completedImages.length === 24 && pendingSlots.size === 0) void completeProject()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchActive, loading, submitting, project, activeProject, projectStatus, completedImages, pendingSlots, remainingSlots, plan.length, batchQueue])
  // 예산 한도 등으로 어느 단계든 실패하면(action()이 error를 채운다) 같은 요청을 계속 재시도하지 않도록 멈춘다.
  // batchQueue/batchDone은 그대로 둬서, 사용자가 "이어서 진행"을 누르면 멈춘 지점부터 다시 시작할 수 있다.
  useEffect(() => { if (batchActive && error) { setBatchActive(false); batchPendingItem.current = null } }, [error]) // eslint-disable-line react-hooks/exhaustive-deps
  // 지금 단계 하나가 제목, 안내, 주요 버튼을 정한다.
  const base = project?.images.filter(item => item.slot === 0).at(-1)
  const failedCount = project ? selectedSlots.filter(value => !completedSlots.has(value) && !pendingSlots.has(value) && project.images.some(item => item.slot === value)).length : 0
  const stage = !project ? 'new'
    : projectStatus === 'completed' ? 'done'
      : !project.confirmed ? pendingSlots.has(0) || (!base && submitting) ? 'drawing' : completedSlots.has(0) ? 'base' : base ? 'baseFailed' : 'baseEmpty'
        : pendingSlots.size > 0 ? 'making'
          : selectedReady ? 'ready'
            : planDraft.length === 0 ? 'noPlan'
              : project.images.some(item => item.slot > 0) ? 'remaining' : 'plan'
  // 버튼을 눌러 다음 단계로 갔을 때만 새 제목부터 보여준다. 만드는 동안 저절로 바뀔 때는 보던 자리를 지킨다.
  const previousStage = useRef({ stage, id: project?.id })
  useEffect(() => {
    const before = previousStage.current
    previousStage.current = { stage, id: project?.id }
    const pressed = ({ new: ['drawing', 'baseEmpty'], base: ['noPlan', 'plan'], noPlan: ['plan'], plan: ['making'], remaining: ['making'], ready: ['done'] } as Partial<Record<string, string[]>>)[before.stage]
    if (!batchActive && (before.stage === 'new' || before.id === project?.id) && pressed?.includes(stage)) window.scrollTo(0, 0)
  }, [stage, project?.id, batchActive])
  // 저장된 로그인 정보가 있으면 서버 확인(/auth/me)을 기다리지 않고 바로 그린다. 만료됐다면 확인 결과가 logout()으로 이어져 아래 로그인 이동이 처리한다.
  if (checkingSession && !user) return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">{w.checkingSession}</main>
  if (!token) return <Navigate to={`/login?next=${encodeURIComponent(`/generate?${params.toString()}`)}`} replace />

  const number = (text: string, value: number) => text.replace('{n}', String(value)).replace('24', String(value))
  // 일괄 생성은 다음 단계로 저절로 넘어가므로 묻지 않고 만드는 중이라고만 알린다.
  // 다만 대표 그림이나 구성을 만들다 실패한 뒤 이어서 하면 저절로 넘어가지 못한다. 그때는 단계와 버튼을 그대로 보여준다.
  const batchWaits = batchActive && !submitting && (stage === 'baseEmpty' || stage === 'noPlan')
  const headingStage = batchActive && project && !batchWaits && !['drawing', 'baseFailed', 'done'].includes(stage) ? 'making' : stage
  // 다시 만드는 이미지는 이전 그림이 있어도 아직 만드는 중으로 센다.
  const doneCount = completedImages.filter(item => !pendingSlots.has(item.slot)).length
  const [title, description] = {
    new: [t.newTitle, t.newDesc],
    drawing: [t.drawingTitle, t.drawingDesc],
    base: [t.baseTitle, t.baseDesc],
    baseFailed: [t.baseFailedTitle, t.baseFailedDesc],
    baseEmpty: [t.baseFailedTitle, t.baseFailedDesc],
    noPlan: [t.noPlanTitle, t.noPlanDesc],
    plan: [t.planStageTitle, t.planStageDesc],
    making: [t.makingTitle, t.autoNote],
    remaining: failedCount ? [number(t.failedTitle, failedCount), t.failedDesc] : [number(t.remainingTitle, Math.max(0, targetCount - completedImages.length)), t.remainingDesc],
    ready: [number(t.readyTitle, targetCount), targetCount === 24 ? t.readyDescription : t.partialReadyDescription],
    done: [number(t.doneTitle, completedImages.length), completedImages.length === 24 ? t.nextDescription : t.partialNextDescription],
  }[headingStage]
  const step = stage === 'done' ? 3 : ['making', 'remaining', 'ready'].includes(stage) ? 2 : ['noPlan', 'plan'].includes(stage) ? 1 : 0

  const spinner = submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
  const drawBase = () => action(async () => { await generationRequest(token, `/projects/${project!.id}/images`, 'POST', { slot: 0, prompt: '중립 표정으로 전체 캐릭터 디자인을 보여주세요.' }) })
  const planIncomplete = selectedSlots.length !== targetCount - 1
  const poseMissing = planDraft.some(item => !item.pose.trim())
  const batchReady = batchDraft.some(row => row.prompt.trim())

  const canvasView = project && <div ref={canvas} className="gen-view">
    <GenerationCanvas t={t} label={slot === 0 ? t.base : `${t.expressions} ${slot + 1}`} waiting={stage === 'drawing'} image={image} latest={latest} caption={caption} captionStyle={captionStyle} />
  </div>
  const captionView = project && image && <CaptionPanel
    t={t} caption={caption} captionStyle={captionStyle} status={captionSaveStatus} locked={projectStatus === 'completed'} submitting={submitting}
    onCaption={setCaption}
    onStyle={patch => setCaptionStyle(previous => ({ ...previous, ...patch }))}
    onReset={() => setCaptionStyle(image.caption_style ?? DEFAULT_CAPTION_STYLE)}
    onSave={() => { void flushCaptionDraft().catch(() => undefined) }}
    onDownload={() => { void action(async () => { await flushCaptionDraft(); await downloadGeneration(token, project.id, image.id) }) }}
  />
  const revisionView = project && latest && stage !== 'drawing' && projectStatus === 'active' && !(slot === 0 && project.confirmed) && <section className="gen-revision">
    <label htmlFor="revision" className="make-label">{t.editPrompt}</label>
    <textarea id="revision" className="ui-input" rows={3} value={revision} maxLength={500} onChange={event => setRevision(event.target.value)} />
    <Button variant={stage === 'baseFailed' ? 'primary' : 'outline'} disabled={!enabled || busy || !revision.trim()} onClick={() => action(async () => { await flushCaptionDraft(); await generationRequest(token, `/projects/${project.id}/images`, 'POST', { slot, prompt: revision }) })}>{stage === 'baseFailed' && spinner}{t.regenerate}</Button>
    {pendingSlots.size > 0 && <p className="make-hint mt-2">{t.busyHint}</p>}
  </section>
  const planView = <PlanEditor
    t={t} plan={planDraft} selected={selectedSlots} count={targetCount} completed={completedSlots} pending={pendingSlots} busy={busy}
    onCount={count => {
      const required = count - 1
      const retained = selectedSlots.filter(value => completedSlots.has(value) || pendingSlots.has(value))
      const choices = [...retained, ...selectedSlots.filter(value => !retained.includes(value)), ...planDraft.map(item => item.slot).filter(value => !selectedSlots.includes(value))].slice(0, required).sort((left, right) => left - right)
      selectionDirty.current = true; setTargetCount(count); setSelectedSlots(choices)
    }}
    onToggle={(target, checked) => { selectionDirty.current = true; setSelectedSlots(previous => checked ? [...previous, target].sort((left, right) => left - right) : previous.filter(value => value !== target)) }}
    onEdit={(index, patch) => { planDirty.current = true; setPlanDraft(previous => previous.map((value, current) => current === index ? { ...value, ...patch } : value)) }}
    onSave={() => { void action(savePlan) }}
  />
  const characterText = project && displayPrompt(project.prompt)
  const slots = Array.from({ length: 24 }, (_, value) => value).filter(value => value === 0 || selectedSlots.includes(value) || project?.images.some(item => item.slot === value))

  const generateHint = !enabled ? t.disabled
    : planIncomplete ? t.selectionProgress.replace('{selected}', String(selectedSlots.length)).replace('{required}', String(targetCount - 1)).replace('{remaining}', String(Math.max(0, targetCount - 1 - selectedSlots.length)))
      : poseMissing ? t.needPose : t.autoNote

  return <>
    <main id="main-content" tabIndex={-1} className="make-page gen-page">
      <SessionNotice />
      <div className="make-head">
        <h1 className="page-title">{loading ? t.title : title}</h1>
        <p className="make-desc">{loading ? t.subtitle : description}</p>
        {project && <Button variant="outline" onClick={startNew} disabled={busy || uploading}>{t.new}</Button>}
      </div>
      <WorkflowSteps steps={[t.stepCharacter, t.stepPlan, t.stepMake, t.stepDone]} current={step} />

      {!enabled && !loading && !error && <StateNotice>{t.disabled}</StateNotice>}
      {error && <StateNotice error action={<div className="make-notice-actions">{!batchActive && batchQueue.length > 0 && <Button variant="outline" size="sm" onClick={() => { setError(''); setBatchActive(true) }}>{t.resumeBatch}</Button>}<Button variant="outline" size="sm" onClick={() => action(load)}>{t.retry}</Button></div>}>{error}</StateNotice>}
      {notice && <StateNotice>{notice}</StateNotice>}
      {batchActive && <StateNotice action={<Button variant="outline" size="sm" onClick={() => setBatchActive(false)}>{t.batchCancel}</Button>}>{t.batchProgress.replace('{done}', String(batchDone.length)).replace('{total}', String(batchDone.length + batchQueue.length + (project ? 1 : 0)))}</StateNotice>}
      {!batchActive && batchDone.length > 0 && <StateNotice action={<div className="make-notice-actions">
        <Button variant="outline" size="sm" disabled={submitting} onClick={() => action(async () => { await downloadGenerationSets(token!, projects.filter(item => batchDone.some(done => done.projectId === item.id))) })}><Download size={16} aria-hidden="true" />{t.downloadAllSets}</Button>
        <Button variant="ghost" size="sm" onClick={() => setBatchDone([])}>{t.dismiss}</Button>
      </div>}>{t.batchFinished.replace('{n}', String(batchDone.length))}</StateNotice>}

      {loading && <GenerationSkeleton label={t.loading} />}

      {!loading && stage === 'new' && <>
        <div role="group" aria-label={t.title} className="make-segment gen-mode">
          {(['single', 'batch'] as const).map(mode => <button key={mode} type="button" aria-pressed={creationMode === mode} onClick={() => setCreationMode(mode)}>{mode === 'single' ? t.singleTab : t.batchTab}</button>)}
        </div>
        {creationMode === 'single' ? <>
          <div className="gen-form">
            <div className="gen-form-prompt">
              <label htmlFor="character-prompt" className="make-label">{t.prompt}</label>
              <textarea id="character-prompt" className="ui-input" rows={5} value={prompt} onChange={event => setPrompt(event.target.value)} maxLength={700} placeholder={t.placeholder} />
            </div>
            <div className="gen-form-reference">
              <p className="make-label">{t.referenceTitle}<small>{t.optional}</small></p>
              <ReferenceDrop t={t} reference={reference} uploading={uploading} onFiles={files => { void attach(files) }} onRemove={() => setReference(undefined)} />
            </div>
            <div className="gen-form-options">
              <ChipGroup t={t} title={t.category} values={categories} isSelected={value => category === value} onToggle={value => setCategory(previous => previous === value ? undefined : value)} />
              {tagGroups.map(group => <ChipGroup key={group.key} t={t} title={t[group.key]} values={group.values as readonly (typeof selectedTags)[number][]} isSelected={value => selectedTags.includes(value)} onToggle={value => setSelectedTags(previous => previous.includes(value) ? previous.filter(tag => tag !== value) : [...previous, value])} />)}
            </div>
          </div>
          <StageActions hint={!enabled ? t.disabled : !prompt.trim() ? t.needPrompt : t.createHint}>
            <Button size="lg" onClick={create} disabled={!enabled || submitting || uploading || !prompt.trim()}>{spinner}{t.create}</Button>
          </StageActions>
        </> : <>
          <p className="make-hint gen-batch-note">{t.batchNote}</p>
          <BatchForm t={t} rows={batchDraft} uploading={uploading} onChange={setBatchDraft} onAttach={(files, onDone) => { void attach(files, onDone) }} />
          <StageActions hint={!enabled ? t.disabled : !batchReady ? t.needPrompt : t.autoNote}>
            <Button size="lg" disabled={!enabled || submitting || !batchReady} onClick={startBatch}>{t.startBatch}</Button>
          </StageActions>
        </>}
      </>}

      {!loading && project && <>
        {(stage === 'making' || stage === 'remaining') && <div className="gen-progress">
          <p role="status">{(stage === 'making' ? t.makingProgress : t.madeProgress).replace('{done}', String(doneCount)).replace('{total}', String(targetCount))}</p>
          <span className="ui-progress" role="progressbar" aria-label={t.progress} aria-valuemin={0} aria-valuemax={targetCount} aria-valuenow={doneCount}><i style={{ width: `${Math.min(100, doneCount / targetCount * 100)}%` }} /></span>
        </div>}

        {stage === 'done' && <div className="gen-next">
          <Button size="lg" disabled={submitting} onClick={() => action(async () => { await downloadGenerationSet(token, project) })}>{spinner || <Download size={20} aria-hidden="true" />}{number(t.downloadSet, targetCount)}</Button>
          <Button size="lg" variant="outline" disabled={submitting} onClick={() => { void sendToLocalization() }}><Globe2 size={20} aria-hidden="true" />{number(t.localizeNext, targetCount)}</Button>
          <Button size="lg" variant="outline" disabled={completedImages.length !== 24} onClick={() => navigate('/review')}><ShieldCheck size={20} aria-hidden="true" />{t.reviewNext}</Button>
          {completedImages.length !== 24 && <p className="make-hint">{t.partialReview}</p>}
        </div>}

        {stage === 'noPlan' || stage === 'plan' ? <div className="gen-work is-plan">
          <div>
            {canvasView}
            <h2 className="mt-4">{t.base}</h2>
            {characterText && <p className="make-hint gen-prompt">{characterText}</p>}
            {/* 구성을 저장하지 않던 때에 만든 작업은 구성 없이도 다른 칸에 그림이 있다. */}
            {project.images.some(item => item.slot > 0) && <SlotGrid t={t} project={project} slots={slots} current={slot} completed={completedImages} pending={pendingSlots} onSelect={value => { void selectSlot(value) }} />}
            {completedImages.length > 0 && <div className="make-notes"><AILocalizationBadge label={t.aiGenerated} /></div>}
            {captionView && <details className="make-fold gen-base-caption"><summary>{t.baseCaption}<ChevronDown aria-hidden="true" /></summary><div>{captionView}</div></details>}
          </div>
          <div>{stage === 'plan' && planView}</div>
        </div> : <div className="gen-work">
          <div>
            {canvasView}
            {project.confirmed && <SlotGrid t={t} project={project} slots={slots} current={slot} completed={completedImages} pending={pendingSlots} onSelect={value => { void selectSlot(value) }} />}
            <div className="make-notes">{completedImages.length > 0 && <AILocalizationBadge label={t.aiGenerated} />}<p className="make-hint">{t.format}</p></div>
          </div>
          <div>
            <div>
              <h2>{slot === 0 ? t.base : `${t.expressions} ${slot + 1}`}</h2>
              {characterText && <p className="make-hint gen-prompt">{characterText}</p>}
            </div>
            {captionView}
            {revisionView}
          </div>
        </div>}

        {['making', 'remaining', 'ready'].includes(stage) && planDraft.length > 0 && <details className="make-fold gen-plan-fold">
          <summary>{t.editPlan}<ChevronDown aria-hidden="true" /></summary>
          <div>{planView}</div>
        </details>}

        {/* 일괄 생성 중에는 다음 단계가 저절로 넘어가므로 누를 것을 두지 않는다. */}
        {(!batchActive || batchWaits) && <>
          {stage === 'base' && <StageActions hint={submitting ? t.planning : t.confirmHint}><Button size="lg" disabled={!image || busy} onClick={confirmBase}>{spinner}{t.confirm}</Button></StageActions>}
          {stage === 'baseEmpty' && <StageActions hint={enabled ? t.createHint : t.disabled}><Button size="lg" onClick={drawBase} disabled={busy || !enabled}>{spinner}{t.create}</Button></StageActions>}
          {stage === 'noPlan' && <StageActions hint={submitting ? t.planning : t.noPlanDesc}><Button size="lg" disabled={busy} onClick={createPlan}>{spinner}{t.createPlan}</Button></StageActions>}
          {(stage === 'plan' || stage === 'remaining') && <StageActions hint={generateHint}><Button size="lg" disabled={!enabled || busy || !remainingSlots.length || planIncomplete || poseMissing} onClick={generateAll}>{spinner}{submitting ? t.generating.replace('{n}', String(remainingSlots.length)) : t.generateAll.replace('{n}', String(remainingSlots.length))}</Button></StageActions>}
          {stage === 'ready' && <StageActions hint={t.readyHint}><Button size="lg" onClick={() => setCompleteOpen(true)} disabled={busy}>{t.complete}</Button></StageActions>}
        </>}
      </>}

      <GenerationHistory t={t} projects={projects} currentId={project?.id} onOpen={id => { void selectProject(id) }} />
    </main>
    {completeOpen && project && <Modal onClose={() => { if (!submitting) setCompleteOpen(false) }} labelledBy="complete-project-title" closeLabel={t.cancel} className="max-w-[420px]">
      <h2 id="complete-project-title" className="pr-8 text-xl font-bold">{t.completeTitle}</h2>
      <p className="mt-3 text-[15px] leading-6 text-sub">{number(t.completeDescription, targetCount)}</p>
      <div className="mt-7 flex gap-3">
        <Button variant="outline" className="flex-1" onClick={() => setCompleteOpen(false)} disabled={submitting}>{t.cancel}</Button>
        <Button className="flex-1" onClick={() => { void completeProject() }} disabled={submitting}>{spinner}{t.complete}</Button>
      </div>
    </Modal>}
  </>
}
