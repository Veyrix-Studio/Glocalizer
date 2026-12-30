import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useToast } from '../Toast'
import { DARK_MODE_PREVIEW_COLOR } from '../../lib/darkModeCheck'
import { toDemoItems } from '../../data/demo'
import { downloadBlob, exportFileName, imageStyleForItem, renderItemToPng, textOverlaysForItem, zipLocalizedItems } from '../../lib/exportImage'
import { DEFAULT_STYLE, hexToRgba, resolveText, styleKeyForRegion, type ManualCleanup, type NormalizedRect, type Style } from '../../lib/style'
import { frameTextEdits, type FrameTextEdit } from '../../lib/frameText'
import { computeAutoFit, initialStyleFor, pristineOverlaysForItem, isRegionChanged } from './editorStyle'
import { BRUSH_MASK_RESOLUTION, getCheckerboardPattern, paintBrushPreview } from './brushPreview'
import { useUploads } from '../../store/uploads'
import { useSiteLang } from '../../i18n/LanguageContext'
import { cloudCopy } from '../../i18n/cloud'
import { editorDict } from '../../i18n/editor'
import { experienceCopy } from '../../i18n/experience'
import { workflowCopy } from '../../i18n/workflow'

/** 저장·다운로드가 끝나면 /result로 이동하는데, Result는 지연 로드 페이지라 이동하는 순간 코드를 처음 받는다.
 *  모바일 브라우저는 다운로드 UI가 열린 뒤 후속 fetch를 중단하므로 그때 받으려 하면 코드 로딩이 실패하고
 *  오류 화면이 뜬다. 다운로드를 시작하기 전에 미리 받아 두고, 받지 못했으면 이동을 건너뛴다. */
const preloadResultPage = () => import('../../pages/Result').then(() => true, () => false)

export const ZOOMS = [50, 100, 200]
export const DEFAULT_ZOOM = 100

export type MobileTab = '번역' | '폰트' | '스타일'
type MobileCanvasTab = '원본' | '자동' | '미리보기'
export type SelectionMode = 'reselect' | 'add'

interface SelectionDraft {
  mode: SelectionMode
  regionId: string | null
  text: string
  confidence: number
  normalizedBox: NormalizedRect
}

const LOADING_STEP_COUNT = 2

/** 에디터의 상태, 자동 저장, 끌기, 다운로드를 한곳에서 관리한다. 화면 조각은 이 값을 받아 그리기만 한다.
 *  자동 저장과 이미지·영역 전환이 서로 맞물려 있어 여러 훅으로 쪼개지 않는다. */
export function useEditor() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const cleanupRequest = searchParams.get('cleanup')
  // QA Board("/qa?projectId=")에서 특정 이미지·영역을 고치라고 보낸 딥링크.
  // 예: /editor?projectId=..&asset=..&region=x,y,w,h&from=qa
  const qaProjectId = searchParams.get('projectId')
  const qaAssetId = searchParams.get('asset')
  const qaRegionParam = searchParams.get('region')
  const isQaDeepLink = searchParams.get('from') === 'qa' && Boolean(qaProjectId)
  const {
    files,
    selectedFileIds,
    removeFile,
    resetWorkflow,
    targetLangs,
    styles: savedStyles,
    outputPreset,
    setOutputPreset,
    saveStyle,
    recordDownload,
    markResultReady,
    cloudSaving,
    cloudError,
    flushCloudWork,
    uploadThumbnail,
    projectStatus,
    refreshProject,
    reviseOcr,
    detectOcrRegion,
    addOcrRegion,
    deleteOcrRegion,
    retryTranslation,
    openCloudProject,
    requestQaInspect,
  } = useUploads()

  const availableLanguages = useMemo(
    () => targetLangs.length > 0 ? targetLangs : [{ code: 'en', flag: '🇺🇸', label: 'English' }],
    [targetLangs],
  )
  const [activeLanguageCode, setActiveLanguageCode] = useState(availableLanguages[0].code)
  const activeLanguage = availableLanguages.find(language => language.code === activeLanguageCode) ?? availableLanguages[0]
  useEffect(() => {
    if (!availableLanguages.some(language => language.code === activeLanguageCode)) setActiveLanguageCode(availableLanguages[0].code)
  }, [activeLanguageCode, availableLanguages])

  // 업로드된 파일이 있으면 그걸 쓰고, 없으면 데모 데이터로 시연
  const [removedDemoIds, setRemovedDemoIds] = useState<string[]>([])
  const selectedFiles = useMemo(
    () => files.filter(file => selectedFileIds.includes(file.id)),
    [files, selectedFileIds],
  )
  const editorFiles = files.length > 0 && selectedFiles.length > 0 ? selectedFiles : files
  const items = useMemo(
    () => toDemoItems(editorFiles, activeLanguage.code).filter(item => !removedDemoIds.includes(item.id)),
    [editorFiles, removedDemoIds, activeLanguage.code],
  )

  const [currentIdx, setCurrentIdx] = useState(0)
  const current = items[Math.min(currentIdx, items.length - 1)]
  const textRegions = useMemo(() => current.textRegions?.length
    ? current.textRegions
    : [{
        id: current.analysis?.regionId ?? current.id,
        korean: current.korean,
        normalizedBox: current.analysis?.normalizedBox ?? null,
        suggestions: current.suggestions,
        recommendedFont: current.recommendedFont,
        recommendedAlignment: current.recommendedAlignment,
        strokeRecommended: current.strokeRecommended,
        shadowRecommended: current.shadowRecommended,
        textColor: current.analysis?.textColor ?? null,
        needsManualCleanup: current.analysis?.needsManualCleanup ?? false,
        needsManualOcrReview: current.analysis?.needsManualOcrReview ?? false,
        translationStatus: current.suggestions.length > 0 ? 'translated' as const : 'failed' as const,
      }], [current])
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  // 어두운 채팅 화면에서 어떻게 보일지 확인하는 보기 전용 값. 저장하지 않고 내보내기에도 쓰지 않는다.
  const [previewBackground, setPreviewBackground] = useState<'transparent' | 'light' | 'dark'>('transparent')
  const activeRegion = textRegions.find(region => region.id === selectedRegionId) ?? textRegions[0]
  const activeStyleKey = styleKeyForRegion(current.id, activeRegion.id, current.analysis?.regionId)
  const [doneIds, setDoneIds] = useState<string[]>([])

  const toast = useToast()
  const { t, lang } = useSiteLang()
  const tCloud = cloudCopy(lang)
  const e = editorDict[lang]
  const copy = experienceCopy[lang]
  const w = workflowCopy[lang]

  // AI 자동 배경 정리가 안 됐거나 OCR 문구 확인이 필요한 경우, 캡션 텍스트만으론 놓치기 쉬워서 토스트로도
  // 알려준다. OCR 검수 대상이어도 단색·투명 배경은 자동 정리되므로, 정리 실패와 별개로 검수 안내를 띄운다.

  // 스타일 + undo/redo 히스토리
  const [style, setStyle] = useState<Style>(DEFAULT_STYLE)
  const [past, setPast] = useState<Style[]>([])
  const [future, setFuture] = useState<Style[]>([])
  const initializedBoxStyleIds = useRef(new Set<string>())

  /** 제스처(드래그·슬라이더) 시작 시 한 번만 히스토리에 쌓기 */
  const beginGesture = () => {
    setPast(prev => [...prev, style])
    setFuture([])
  }
  /** 히스토리 없이 실시간 반영 (드래그 중) */
  const live = (patch: Partial<Style>) => setStyle(prev => ({ ...prev, ...patch }))
  /** 단발 변경 (클릭류) — 히스토리 + 반영 */
  const update = (patch: Partial<Style>) => {
    beginGesture()
    live(patch)
  }

  const undo = () => {
    if (past.length === 0) return
    setFuture(prev => [style, ...prev])
    setStyle(past[past.length - 1])
    setPast(prev => prev.slice(0, -1))
  }
  const redo = () => {
    if (future.length === 0) return
    setPast(prev => [...prev, style])
    setStyle(future[0])
    setFuture(prev => prev.slice(1))
  }
  const resetStyle = () => update(DEFAULT_STYLE)

  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const [preview, setPreview] = useState(false)
  // 캔버스 위 번역 텍스트 선택 여부 (선택 시에만 초록 편집 박스+핸들 표시)
  const [selected, setSelected] = useState(true)
  // 원문 지우기 영역 선택 여부 — 텍스트와 마찬가지로 선택했을 때만 초록 테두리를 보여준다.
  const [cleanupSelected, setCleanupSelected] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileTab>('번역')
  const [mobileToolsCollapsed, setMobileToolsCollapsed] = useState(false)
  const [mobileCanvasTab, setMobileCanvasTab] = useState<MobileCanvasTab>('미리보기')
  const [isInspectorOpen, setIsInspectorOpen] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const canvasViewportRef = useRef<HTMLDivElement>(null)
  const [canvasDisplaySize, setCanvasDisplaySize] = useState(320)
  useEffect(() => {
    const viewport = canvasViewportRef.current
    if (!viewport) return
    const observer = new ResizeObserver(() => setCanvasDisplaySize(viewport.clientWidth))
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [isLoading, mobileCanvasTab])

  const [exportName, setExportName] = useState('glocalizer_export')
  const [exportFormat, setExportFormat] = useState<'PNG' | 'ZIP'>('ZIP')
  // 내보내기 규격은 프로젝트 전체(모든 이미지·언어)에 공통으로 적용한다.
  const [downloadPreviewOpen, setDownloadPreviewOpen] = useState(false)
  const [batchUndo, setBatchUndo] = useState<{ language: string; project: string | undefined; edits: FrameTextEdit[] } | null>(null)
  const [autoFitConfirmOpen, setAutoFitConfirmOpen] = useState(false)
  const [reinspecting, setReinspecting] = useState(false)
  const [batchAutoFitUndo, setBatchAutoFitUndo] = useState<{ language: string; project: string | undefined; edits: Array<{ fileId: string; regionId: string | null; style: Style; previousStyle: Style }> } | null>(null)
  const cleanupToolsRef = useRef<HTMLElement>(null)
  const [ocrDraft, setOcrDraft] = useState('')
  const [selectionMode, setSelectionMode] = useState<SelectionMode | null>(null)
  const [selectionRect, setSelectionRect] = useState<NormalizedRect | null>(null)
  const [selectionDraft, setSelectionDraft] = useState<SelectionDraft | null>(null)
  const [selectionBusy, setSelectionBusy] = useState(false)
  const [selectionSaving, setSelectionSaving] = useState(false)
  const [retryingRegionId, setRetryingRegionId] = useState<string | null>(null)
  const [deletingRegionId, setDeletingRegionId] = useState<string | null>(null)

  const defaultStyleForRegion = (region = activeRegion) => region.normalizedBox
    ? initialStyleFor(region.normalizedBox, region.textColor, region.suggestions, region.recommendedFont, region.recommendedAlignment, region.strokeRecommended, region.shadowRecommended)
    : DEFAULT_STYLE

  const saveActiveStyle = (languageCode = activeLanguage.code) => {
    saveStyle(current.id, languageCode, style, activeRegion.id)
  }

  const applyTextToFrames = () => {
    const text = resolveText(style, activeRegion.suggestions)
    if (!text.trim()) return
    const edits = frameTextEdits(items, activeLanguage.code, savedStyles, text, { fileId: current.id, regionId: activeRegion.id, style })
    if (!edits.length) { toast(w.applyHint); return }
    if (!current.analysis || current.analysis.regionId || current.textRegions?.length) saveActiveStyle()
    for (const edit of edits) saveStyle(edit.fileId, activeLanguage.code, edit.style, edit.regionId)
    const local = edits.find(edit => edit.fileId === current.id && styleKeyForRegion(current.id, edit.regionId, current.analysis?.regionId) === activeStyleKey)
    if (local) { setStyle(local.style); setPast([]); setFuture([]) }
    setBatchUndo({ language: activeLanguage.code, project: projectStatus?.projectId, edits })
    toast(w.applied.replace('{n}', String(edits.length)), 'success')
  }
  const undoFrameText = () => {
    if (!batchUndo || batchUndo.project !== projectStatus?.projectId) return
    const liveEdits = frameTextEdits(items, batchUndo.language, savedStyles, '', { fileId: current.id, regionId: activeRegion.id, style })
    for (const original of batchUndo.edits) {
      const latest = liveEdits.find(edit => edit.fileId === original.fileId)
      if (!latest || latest.regionId !== original.regionId) continue
      const restored = { ...latest.style, customText: original.previousText }
      saveStyle(original.fileId, batchUndo.language, restored, original.regionId)
      if (original.fileId === current.id && batchUndo.language === activeLanguage.code && styleKeyForRegion(current.id, original.regionId, current.analysis?.regionId) === activeStyleKey) {
        setStyle(restored); setPast([]); setFuture([])
      }
    }
    setBatchUndo(null)
    toast(w.undone, 'success')
  }

  const applyAutoFit = () => {
    if (!activeRegion.normalizedBox) return
    const text = resolveText(style, activeRegion.suggestions)
    if (!text.trim()) return
    const { patch, fits } = computeAutoFit(style, text, activeRegion.normalizedBox)
    update(patch)
    toast(fits ? e.autoFitDone : e.autoFitStillOverflows, fits ? 'success' : 'warning')
  }

  const autoFitFrameEdits = (): Array<{ fileId: string; regionId: string | null; style: Style; previousStyle: Style }> => {
    return items
      .filter(item => !item.analysis || item.analysis.regionId || item.textRegions?.length)
      .flatMap(item => {
        const overlays = textOverlaysForItem(item, activeLanguage.code, savedStyles)
        const primary = overlays.find(overlay => overlay.regionId === item.analysis?.regionId) ?? overlays[0]
        if (!primary?.normalizedBox) return []
        const key = styleKeyForRegion(item.id, primary.regionId, item.analysis?.regionId)
        const currentStyle = item.id === current.id && key === activeStyleKey ? style : primary.style
        const text = resolveText(currentStyle, primary.suggestions)
        if (!text.trim()) return []
        const { patch } = computeAutoFit(currentStyle, text, primary.normalizedBox)
        return [{ fileId: item.id, regionId: primary.regionId, style: { ...currentStyle, ...patch }, previousStyle: currentStyle }]
      })
  }

  const applyAutoFitToFrames = () => {
    const edits = autoFitFrameEdits()
    setAutoFitConfirmOpen(false)
    if (!edits.length) return
    for (const edit of edits) saveStyle(edit.fileId, activeLanguage.code, edit.style, edit.regionId)
    const local = edits.find(edit => edit.fileId === current.id && styleKeyForRegion(current.id, edit.regionId, current.analysis?.regionId) === activeStyleKey)
    if (local) { setStyle(local.style); setPast([]); setFuture([]) }
    setBatchAutoFitUndo({ language: activeLanguage.code, project: projectStatus?.projectId, edits })
    toast(e.autoFitApplied.replace('{n}', String(edits.length)), 'success')
  }

  const undoAutoFitFrames = () => {
    if (!batchAutoFitUndo || batchAutoFitUndo.project !== projectStatus?.projectId) return
    for (const edit of batchAutoFitUndo.edits) {
      saveStyle(edit.fileId, batchAutoFitUndo.language, edit.previousStyle, edit.regionId)
      if (edit.fileId === current.id && batchAutoFitUndo.language === activeLanguage.code && styleKeyForRegion(current.id, edit.regionId, current.analysis?.regionId) === activeStyleKey) {
        setStyle(edit.previousStyle); setPast([]); setFuture([])
      }
    }
    setBatchAutoFitUndo(null)
    toast(e.autoFitUndone, 'success')
  }

  // 워크스페이스 카드에도 편집 결과가 보이도록, 첫 이미지를 합성해 썸네일로 올린다. 서버에는 완성본이 없어
  // 브라우저만 만들 수 있다. 실패해도 편집과는 무관하고 다음 변경 때 다시 시도하므로 알리지 않는다.
  const thumbnailItem = items[0]
  const thumbnailReady = projectStatus?.status === 'completed' && Boolean(thumbnailItem?.analysis)
  const thumbnailSnapshot = useMemo(() => {
    if (!thumbnailReady) return null
    const overlays = textOverlaysForItem(thumbnailItem, activeLanguage.code, savedStyles)
    const imageStyle = imageStyleForItem(thumbnailItem, activeLanguage.code, savedStyles)
    return { overlays, imageStyle, fingerprint: JSON.stringify([projectStatus?.projectId, thumbnailItem.id, activeLanguage.code, overlays, imageStyle]) }
  }, [thumbnailReady, thumbnailItem, activeLanguage.code, savedStyles, projectStatus?.projectId])
  const uploadedThumbnail = useRef('')
  const pendingThumbnail = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (!thumbnailSnapshot || thumbnailSnapshot.fingerprint === uploadedThumbnail.current) return
    const send = () => {
      pendingThumbnail.current = null
      uploadedThumbnail.current = thumbnailSnapshot.fingerprint
      void renderItemToPng(thumbnailItem, thumbnailSnapshot.imageStyle, thumbnailSnapshot.overlays)
        .then(image => uploadThumbnail(thumbnailItem.id, image))
        .catch(() => { uploadedThumbnail.current = '' })
    }
    pendingThumbnail.current = send
    const timer = window.setTimeout(send, 3000)
    return () => window.clearTimeout(timer)
  }, [thumbnailSnapshot, thumbnailItem, uploadThumbnail])
  // 3초를 기다리기 전에 편집기를 나가도 마지막 편집이 카드에 남게 한다.
  useEffect(() => () => pendingThumbnail.current?.(), [])

  // 입력창의 실행 취소·방향키는 브라우저 기본 동작을 쓰고, 모달이 열려 있으면 뒤쪽 편집 상태를 건드리지 않는다.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || document.querySelector('[role="dialog"]')) return
      const target = event.target as HTMLElement | null
      const typing = Boolean(target?.closest('input, textarea, select, [contenteditable="true"]'))
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()
      if (mod && !event.altKey && key === 's') {
        event.preventDefault()
        saveActiveStyle()
        flushCloudWork().then(() => toast(tCloud.cloudSaved, 'success'), error => toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed))
        return
      }
      if (typing) return
      if (mod && !event.altKey && (key === 'z' || key === 'y')) {
        event.preventDefault()
        if (key === 'y' || event.shiftKey) redo()
        else undo()
        return
      }
      const direction = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] } as Record<string, [number, number] | undefined>)[key]
      if (!direction || mod || event.altKey || preview || !selected) return
      event.preventDefault()
      const step = event.shiftKey ? 10 : 1
      const clamp = (value: number) => Math.max(-160, Math.min(160, value))
      const patch = { x: clamp(style.x + direction[0] * step), y: clamp(style.y + direction[1] * step), alignH: null, alignV: null }
      // 누르고 있는 동안의 반복 입력은 실행 취소 한 번으로 되돌린다.
      if (event.repeat) live(patch)
      else update(patch)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const requestReinspect = async () => {
    if (reinspecting) return
    setReinspecting(true)
    saveActiveStyle()
    try {
      const result = await requestQaInspect(current.id)
      toast(result.passed ? e.qaPassed : e.qaStillFailing, result.passed ? 'success' : 'warning')
      if (qaProjectId) navigate(`/qa?projectId=${encodeURIComponent(qaProjectId)}`)
    } catch {
      // 실패해도 편집 내용(style)은 이미 저장 큐에 들어가 있어 그대로 남는다 — 다시 시도만 안내.
      toast(e.qaInspectFailed, 'warning')
    } finally {
      setReinspecting(false)
    }
  }

  const openCleanupTools = () => {
    setMobileTab('스타일')
    setMobileToolsCollapsed(false)
    setMobileCanvasTab('미리보기')
    setIsInspectorOpen(true)
    setPreview(false)
    setSelected(false)
    setCleanupSelected(true)
    window.setTimeout(() => cleanupToolsRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100)
  }

  const selectRegion = (regionId: string) => {
    if (regionId === activeRegion.id) return
    saveActiveStyle()
    const region = textRegions.find(candidate => candidate.id === regionId)
    if (!region) return
    const key = styleKeyForRegion(current.id, region.id, current.analysis?.regionId)
    setSelectedRegionId(region.id)
    setStyle(savedStyles[key]?.[activeLanguage.code] ?? defaultStyleForRegion(region))
    setOcrDraft('')
    setPast([])
    setFuture([])
    setSelected(true)
    setCleanupSelected(false)
  }

  const selectItem = (idx: number) => {
    saveActiveStyle()
    setCurrentIdx(idx)
    loadItemStyle(items[idx])
    setPast([])
    setFuture([])
    setSelected(true)
    setCleanupSelected(false)
    setZoom(DEFAULT_ZOOM)
  }

  /** 항목의 첫 글자 영역을 선택하고 저장된 스타일(없으면 추천 초기값)을 불러온다. */
  const loadItemStyle = (next: typeof items[number]) => {
    const nextRegion = next.textRegions?.[0]
    const nextRegionId = nextRegion?.id ?? next.analysis?.regionId ?? next.id
    const nextKey = styleKeyForRegion(next.id, nextRegionId, next.analysis?.regionId)
    setSelectedRegionId(nextRegionId)
    setStyle(savedStyles[nextKey]?.[activeLanguage.code] ?? (nextRegion?.normalizedBox
      ? initialStyleFor(nextRegion.normalizedBox, nextRegion.textColor, nextRegion.suggestions, nextRegion.recommendedFont, nextRegion.recommendedAlignment, nextRegion.strokeRecommended, nextRegion.shadowRecommended)
      : next.analysis?.normalizedBox ? initialStyleFor(next.analysis.normalizedBox, next.analysis.textColor, next.suggestions, next.recommendedFont, next.recommendedAlignment, next.strokeRecommended, next.shadowRecommended) : DEFAULT_STYLE))
  }

  useEffect(() => {
    if (!projectStatus || projectStatus.status === 'completed') {
      setIsLoading(false)
      return
    }
    if (projectStatus.status === 'failed') {
      setIsLoading(false)
      toast(projectStatus.message || t.toastAiFailed)
      return
    }

    setIsLoading(true)
    const stepIndex = Math.min(
      LOADING_STEP_COUNT - 1,
      Math.floor((projectStatus.progress / 100) * LOADING_STEP_COUNT),
    )
    setLoadingStep(stepIndex)
    const timer = window.setInterval(() => {
      refreshProject().catch(error => {
        setIsLoading(false)
        toast(error instanceof Error ? error.message : t.toastStatusFail)
      })
    }, 1500)
    return () => window.clearInterval(timer)
  }, [projectStatus, refreshProject, t.toastAiFailed, t.toastStatusFail, toast])

  useEffect(() => {
    if (!current.analysis || !['completed', 'failed'].includes(projectStatus?.status ?? '')) return
    const initializationKey = `${activeStyleKey}:${activeLanguage.code}`
    if (initializedBoxStyleIds.current.has(initializationKey)) return
    initializedBoxStyleIds.current.add(initializationKey)
    const saved = savedStyles[activeStyleKey]?.[activeLanguage.code]
    setStyle(saved ?? (activeRegion.normalizedBox
      ? initialStyleFor(activeRegion.normalizedBox, activeRegion.textColor, activeRegion.suggestions, activeRegion.recommendedFont, activeRegion.recommendedAlignment, activeRegion.strokeRecommended, activeRegion.shadowRecommended)
      : DEFAULT_STYLE))
  }, [activeLanguage.code, activeRegion, activeStyleKey, savedStyles, current.analysis, projectStatus?.status])

  useEffect(() => {
    if (!textRegions.some(region => region.id === selectedRegionId)) {
      setSelectedRegionId(textRegions[0]?.id ?? null)
    }
  }, [selectedRegionId, textRegions])
  const consumedCleanupRequest = useRef<string | null>(null)
  useEffect(() => {
    if (!cleanupRequest || isLoading || consumedCleanupRequest.current === cleanupRequest) return
    const idx = items.findIndex(item => item.id === cleanupRequest)
    if (idx < 0) return
    consumedCleanupRequest.current = cleanupRequest
    selectItem(idx)
    openCleanupTools()
    // Run once per requested file; subsequent edits must stay in the user's selected frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanupRequest, isLoading, items])

  // QA 딥링크 1단계 — 지금 세션에 로드된 프로젝트가 아니면 통째로 불러온다(ProjectLibrary의
  // "계속 작업하기"와 같은 경로, openCloudProject). 같은 프로젝트면 다시 불러오지 않는다.
  const [loadingQaProject, setLoadingQaProject] = useState(false)
  const consumedQaProjectLoad = useRef<string | null>(null)
  useEffect(() => {
    if (!isQaDeepLink || !qaProjectId || consumedQaProjectLoad.current === qaProjectId) return
    if (projectStatus?.projectId === qaProjectId) return
    consumedQaProjectLoad.current = qaProjectId
    setLoadingQaProject(true)
    openCloudProject(qaProjectId)
      .then(route => { if (route !== '/editor') navigate(route, { replace: true }) })
      .catch(() => toast(e.qaLoadFailed))
      .finally(() => setLoadingQaProject(false))
  }, [isQaDeepLink, qaProjectId, projectStatus?.projectId, openCloudProject, navigate, toast, e.qaLoadFailed])

  // QA 딥링크 2단계 — 프로젝트가 (이미 있었든 방금 불러왔든) 준비되면 해당 이미지와, region
  // 좌표가 있으면 가장 가까운 영역까지 선택한다. 부동소수점 반올림을 감안해 근접 비교한다.
  const consumedQaSelection = useRef<string | null>(null)
  useEffect(() => {
    if (!isQaDeepLink || !qaAssetId || loadingQaProject || isLoading) return
    const selectionKey = `${qaProjectId}:${qaAssetId}:${qaRegionParam}`
    if (consumedQaSelection.current === selectionKey) return
    const idx = items.findIndex(item => item.assetId === qaAssetId)
    if (idx < 0) return
    consumedQaSelection.current = selectionKey
    selectItem(idx)
    const coords = qaRegionParam?.split(',').map(Number)
    if (coords?.length === 4 && coords.every(Number.isFinite)) {
      const [x, y, width, height] = coords
      const target = items[idx].textRegions?.find(region => region.normalizedBox
        && Math.abs(region.normalizedBox.x - x) < 0.01
        && Math.abs(region.normalizedBox.y - y) < 0.01
        && Math.abs(region.normalizedBox.width - width) < 0.01
        && Math.abs(region.normalizedBox.height - height) < 0.01)
      if (target) setSelectedRegionId(target.id)
    }
    // 요청 하나당 한 번만 — 이후 사용자가 다른 영역을 고르면 그대로 둔다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isQaDeepLink, qaAssetId, qaRegionParam, qaProjectId, loadingQaProject, isLoading, items])

  // 다음/이전은 이동만 — 완료 표시는 실제 다운로드했을 때만 (아래 markCurrentDone)
  const goNext = () => {
    if (currentIdx < items.length - 1) selectItem(currentIdx + 1)
  }
  const goPrev = () => {
    if (currentIdx > 0) selectItem(currentIdx - 1)
  }
  const markCurrentDone = () =>
    setDoneIds(prev => (prev.includes(current.id) ? prev : [...prev, current.id]))

  /** 리스트에서 이모티콘 삭제. 마지막 항목이면 작업 상태를 비우고 업로드 화면으로 돌아간다. */
  const deleteItem = (idx: number) => {
    const item = items[idx]
    setDoneIds(prev => prev.filter(id => id !== item.id))
    if (items.length === 1) {
      resetWorkflow()
      navigate('/localize', { replace: true })
      return
    }
    if (files.length > 0) removeFile(item.id)
    else setRemovedDemoIds(prev => [...prev, item.id])
    if (idx < currentIdx) {
      setCurrentIdx(c => c - 1)
    } else if (idx === currentIdx) {
      setCurrentIdx(Math.min(currentIdx, items.length - 2))
      // 화면이 넘어가는 이웃 항목의 스타일을 불러온다. DEFAULT_STYLE로 두면 이웃이 이미 초기화돼 있을 때
      // 그 기본값이 자동 저장돼 이웃 이미지의 편집을 덮어쓴다.
      loadItemStyle(items[idx + 1] ?? items[idx - 1])
      setPast([])
      setFuture([])
    }
  }

  /* ── 캔버스 드래그 제스처 (이동 / 크기 / 회전) ───────────────── */

  const boxRef = useRef<HTMLDivElement>(null)
  const cleanupPreviewRef = useRef<HTMLDivElement>(null)
  const originalFrameRef = useRef<HTMLDivElement>(null)
  const brushCanvasRef = useRef<HTMLCanvasElement>(null)
  const brushMaskCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const brushDrawingRef = useRef(false)
  const brushLastPointRef = useRef<{ x: number; y: number } | null>(null)
  const selectionStartRef = useRef<{ x: number; y: number } | null>(null)
  // 취소한 뒤 늦게 도착한 OCR 응답이 사라진 선택을 되살리지 않도록 실행 회차를 센다.
  const selectionRunRef = useRef(0)

  const selectionPoint = (event: ReactPointerEvent): { x: number; y: number } | null => {
    const bounds = originalFrameRef.current?.getBoundingClientRect()
    if (!bounds || bounds.width <= 0 || bounds.height <= 0) return null
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    }
  }

  const rectFromPoints = (start: { x: number; y: number }, end: { x: number; y: number }): NormalizedRect => ({
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  })

  const beginAreaSelection = (mode: SelectionMode) => {
    setMobileCanvasTab('원본')
    setSelectionMode(mode)
    setSelectionRect(null)
    setSelectionDraft(null)
    toast(e.selectionHint)
  }

  /** 같은 버튼을 다시 누르면 지정 모드를 끈다. */
  const toggleAreaSelection = (mode: SelectionMode) => {
    if (selectionMode === mode) cancelAreaSelection()
    else beginAreaSelection(mode)
  }

  const startAreaSelection = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!selectionMode || selectionBusy) return
    const point = selectionPoint(event)
    if (!point) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    selectionStartRef.current = point
    setSelectionRect({ x: point.x, y: point.y, width: 0, height: 0 })
  }

  const moveAreaSelection = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = selectionStartRef.current
    if (!selectionMode || !start) return
    const point = selectionPoint(event)
    if (point) setSelectionRect(rectFromPoints(start, point))
  }

  const finishAreaSelection = async (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = selectionStartRef.current
    selectionStartRef.current = null
    if (!selectionMode || !start) return
    const point = selectionPoint(event)
    if (!point) return
    const normalizedBox = rectFromPoints(start, point)
    setSelectionRect(normalizedBox)
    if (normalizedBox.width < 0.02 || normalizedBox.height < 0.02) {
      toast(e.selectionHint)
      return
    }
    const run = ++selectionRunRef.current
    setSelectionBusy(true)
    try {
      const detected = await detectOcrRegion(current.id, normalizedBox)
      if (selectionRunRef.current !== run) return // 기다리는 동안 취소됨
      setSelectionRect(detected.normalizedBox)
      setSelectionDraft({
        mode: selectionMode,
        regionId: selectionMode === 'reselect' ? activeRegion.id : null,
        text: detected.text,
        confidence: detected.confidence,
        normalizedBox: detected.normalizedBox,
      })
    } catch (error) {
      if (selectionRunRef.current !== run) return
      toast(error instanceof Error ? error.message : e.notFoundText)
    } finally {
      if (selectionRunRef.current === run) setSelectionBusy(false)
    }
  }

  const cancelAreaSelection = () => {
    selectionRunRef.current += 1
    selectionStartRef.current = null
    setSelectionMode(null)
    setSelectionRect(null)
    setSelectionDraft(null)
    setSelectionBusy(false)
  }

  const confirmAreaSelection = async () => {
    if (!selectionDraft || !selectionDraft.text.trim()) return
    setSelectionSaving(true)
    try {
      if (selectionDraft.mode === 'reselect' && selectionDraft.regionId) {
        await reviseOcr(current.id, selectionDraft.text.trim(), selectionDraft.normalizedBox, selectionDraft.regionId)
      } else {
        await addOcrRegion(current.id, selectionDraft.text.trim(), selectionDraft.normalizedBox)
      }
      cancelAreaSelection()
    } catch (error) {
      toast(error instanceof Error ? error.message : t.toastAiFailed)
    } finally {
      setSelectionSaving(false)
    }
  }

  const retryActiveTranslation = async () => {
    setRetryingRegionId(activeRegion.id)
    try {
      await retryTranslation(current.id, activeRegion.id, activeLanguage.code)
      await refreshProject()
    } catch (error) {
      toast(error instanceof Error ? error.message : t.toastAiFailed)
    } finally {
      setRetryingRegionId(null)
    }
  }

  const deleteRegion = async (regionId: string) => {
    if (textRegions.length <= 1) return
    setDeletingRegionId(regionId)
    try {
      await deleteOcrRegion(current.id, regionId)
      // 편집 중이던 영역을 지웠으면 남은 영역과 그 영역의 스타일을 함께 불러온다. 그대로 두면
      // 지운 영역의 스타일이 남은 영역에 자동 저장돼 덮어써진다.
      const next = regionId === activeRegion.id ? textRegions.find(region => region.id !== regionId) : undefined
      if (next) {
        setSelectedRegionId(next.id)
        setStyle(savedStyles[styleKeyForRegion(current.id, next.id, current.analysis?.regionId)]?.[activeLanguage.code] ?? defaultStyleForRegion(next))
        setPast([])
        setFuture([])
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : t.toastAiFailed)
    } finally {
      setDeletingRegionId(null)
    }
  }

  const startGesture = (
    e: ReactPointerEvent,
    mode: 'move' | 'resize' | 'rotate',
  ) => {
    if (preview) return
    e.preventDefault()
    e.stopPropagation()
    beginGesture()

    const orig = style
    const scale = (zoom / 100) * (canvasDisplaySize / 320)
    const rect = boxRef.current?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width / 2 : e.clientX
    const cy = rect ? rect.top + rect.height / 2 : e.clientY
    const startX = e.clientX
    const startY = e.clientY
    const startAngle = (Math.atan2(startY - cy, startX - cx) * 180) / Math.PI
    const startDist = Math.max(10, Math.hypot(startX - cx, startY - cy))

    // 텍스트 박스가 캔버스 정사각형(320px, 반지름 160)을 벗어나지 않도록 클램프 범위 계산
    const HALF = 160
    const boxHalfW = rect ? rect.width / scale / 2 : 40
    const boxHalfH = rect ? rect.height / scale / 2 : 20
    const maxX = Math.max(10, HALF - boxHalfW)
    const maxY = Math.max(10, HALF - boxHalfH)
    const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

    const onMove = (ev: PointerEvent) => {
      if (mode === 'move') {
        // 자유 이동 시 정렬 프리셋 선택 해제
        live({
          x: clamp(Math.round(orig.x + (ev.clientX - startX) / scale), maxX),
          y: clamp(Math.round(orig.y + (ev.clientY - startY) / scale), maxY),
          alignH: null,
          alignV: null,
        })
      } else if (mode === 'resize') {
        const ratio = Math.hypot(ev.clientX - cx, ev.clientY - cy) / startDist
        live({ size: Math.min(96, Math.max(10, Math.round(orig.size * ratio))) })
      } else {
        const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI
        live({ rotation: Math.round(orig.rotation + angle - startAngle) })
      }
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const usingCustom = style.customText.trim().length > 0
  const detectedBox = activeRegion.normalizedBox
  const needsManualOcrReview = activeRegion.needsManualOcrReview
  const manualCleanup = style.manualCleanup
  const cleanupBox = manualCleanup?.rect ?? detectedBox
  const updateManualCleanup = (patch: Partial<ManualCleanup>) => {
    const fallbackRect = detectedBox ?? { x: 0.25, y: 0.25, width: 0.5, height: 0.2 }
    update({ manualCleanup: { mode: 'transparent', rect: fallbackRect, ...manualCleanup, ...patch } })
  }
  const updateManualRect = (patch: Partial<ManualCleanup['rect']>) => {
    const fallbackRect = detectedBox ?? { x: 0.25, y: 0.25, width: 0.5, height: 0.2 }
    const base = manualCleanup?.rect ?? fallbackRect
    const next = { ...base, ...patch }
    const x = Math.min(0.99, Math.max(0, next.x))
    const y = Math.min(0.99, Math.max(0, next.y))
    updateManualCleanup({
      rect: {
        x,
        y,
        width: Math.min(1 - x, Math.max(0.01, next.width)),
        height: Math.min(1 - y, Math.max(0.01, next.height)),
      },
    })
  }
  const startManualCleanupGesture = (event: ReactPointerEvent, mode: 'move' | 'resize') => {
    if (!manualCleanup) return
    event.preventDefault()
    event.stopPropagation()
    const container = cleanupPreviewRef.current?.getBoundingClientRect()
    if (!container) return
    beginGesture()
    const origin = manualCleanup.rect
    const startX = event.clientX
    const startY = event.clientY
    const updateRectLive = (rect: ManualCleanup['rect']) => {
      setStyle(previous => ({ ...previous, manualCleanup: { ...manualCleanup, rect } }))
    }
    const onMove = (moveEvent: PointerEvent) => {
      const deltaX = (moveEvent.clientX - startX) / container.width
      const deltaY = (moveEvent.clientY - startY) / container.height
      if (mode === 'move') {
        const x = Math.min(1 - origin.width, Math.max(0, origin.x + deltaX))
        const y = Math.min(1 - origin.height, Math.max(0, origin.y + deltaY))
        updateRectLive({ ...origin, x, y })
      } else {
        updateRectLive({
          ...origin,
          width: Math.min(1 - origin.x, Math.max(0.01, origin.width + deltaX)),
          height: Math.min(1 - origin.y, Math.max(0.01, origin.height + deltaY)),
        })
      }
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  /* ── 브러시로 자유롭게 지우기 ─────────────────────────────────
   * 실제 내보내기용 마스크(흰색 스트로크)는 화면에 없는 오프스크린 캔버스에 그리고,
   * 화면에 보이는 캔버스에는 실제 지우기 모드(투명이면 체커보드, 단색이면 그 색)를 그대로
   * 그려 "지워지는 처리"가 그 자리에서 바로 보이게 한다(사각형 도구와 동일한 방식).
   * 두 캔버스 다 정사각형 고정 해상도라 실제 이미지 비율과 무관하게 항상 같은 좌표계를 쓴다. */
  const brushSize = manualCleanup?.brushSize ?? 8
  const brushMode = manualCleanup?.mode ?? 'transparent'
  const brushColor = manualCleanup?.color ?? '#FFFFFF'
  useEffect(() => {
    if (!brushMaskCanvasRef.current) {
      const canvas = document.createElement('canvas')
      canvas.width = BRUSH_MASK_RESOLUTION
      canvas.height = BRUSH_MASK_RESOLUTION
      brushMaskCanvasRef.current = canvas
    }
  }, [])
  useEffect(() => {
    if (brushDrawingRef.current) return
    const maskCanvas = brushMaskCanvasRef.current
    const previewCanvas = brushCanvasRef.current
    if (!maskCanvas) return
    const maskCtx = maskCanvas.getContext('2d')
    const previewCtx = previewCanvas?.getContext('2d')
    if (!maskCtx) return
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height)
    if (previewCtx && previewCanvas) previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height)
    const dataUrl = manualCleanup?.brushMask
    if (!dataUrl) return
    const img = new Image()
    img.onload = () => {
      maskCtx.drawImage(img, 0, 0, maskCanvas.width, maskCanvas.height)
      if (previewCtx && previewCanvas) paintBrushPreview(previewCtx, maskCanvas, brushMode, brushColor)
    }
    img.src = dataUrl
  }, [manualCleanup?.brushMask, brushMode, brushColor])
  const brushPointFromEvent = (event: { clientX: number; clientY: number }): { x: number; y: number } | null => {
    const canvas = brushCanvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    }
  }
  const drawBrushSegment = (from: { x: number; y: number } | null, to: { x: number; y: number }) => {
    const maskCanvas = brushMaskCanvasRef.current
    const maskCtx = maskCanvas?.getContext('2d')
    const previewCtx = brushCanvasRef.current?.getContext('2d')
    if (!maskCanvas || !maskCtx) return
    const radius = (brushSize / 100) * maskCanvas.width / 2
    const paint = (ctx: CanvasRenderingContext2D, style: string | CanvasPattern) => {
      ctx.fillStyle = style
      ctx.strokeStyle = style
      ctx.lineWidth = radius * 2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (from) {
        ctx.beginPath()
        ctx.moveTo(from.x, from.y)
        ctx.lineTo(to.x, to.y)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(to.x, to.y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
    paint(maskCtx, '#FFFFFF')
    if (previewCtx) paint(previewCtx, brushMode === 'transparent' ? getCheckerboardPattern(previewCtx) : brushColor)
  }
  const commitBrushMask = () => {
    const maskCanvas = brushMaskCanvasRef.current
    if (!maskCanvas || !manualCleanup) return
    live({ manualCleanup: { ...manualCleanup, brushMask: maskCanvas.toDataURL('image/png') } })
  }
  const startBrushStroke = (event: ReactPointerEvent) => {
    if (!manualCleanup || preview) return
    event.preventDefault()
    event.stopPropagation()
    // 브러시로 칠한다고 선택된 텍스트를 해제하지 않는다 — 텍스트를 고른 채로도 그 주변을
    // 계속 칠할 수 있어야 하고, 한 번 브러시를 쓰고 나면 다시 선택할 방법이 없어지는 걸 막는다
    // (선택 해제된 라벨은 브러시 모드에서 pointer-events-none이라 클릭으로 재선택이 안 됨).
    setCleanupSelected(true)
    beginGesture()
    brushDrawingRef.current = true
    const point = brushPointFromEvent(event)
    brushLastPointRef.current = point
    if (point) drawBrushSegment(null, point)
    commitBrushMask()
    const onMove = (moveEvent: PointerEvent) => {
      const next = brushPointFromEvent(moveEvent)
      if (!next) return
      drawBrushSegment(brushLastPointRef.current, next)
      brushLastPointRef.current = next
      commitBrushMask()
    }
    const onUp = () => {
      brushDrawingRef.current = false
      brushLastPointRef.current = null
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }
  const clearBrushMask = () => {
    if (!manualCleanup) return
    const maskCanvas = brushMaskCanvasRef.current
    const previewCanvas = brushCanvasRef.current
    maskCanvas?.getContext('2d')?.clearRect(0, 0, maskCanvas.width, maskCanvas.height)
    if (previewCanvas) previewCanvas.getContext('2d')?.clearRect(0, 0, previewCanvas.width, previewCanvas.height)
    update({ manualCleanup: { ...manualCleanup, brushMask: undefined } })
  }

  const canvasZoomStyle = {
    transform: `scale(${(zoom / 100) * (canvasDisplaySize / 320)})`,
    transformOrigin: 'center center',
  }
  const sourceWidth = current.analysis?.width ?? 1
  const sourceHeight = current.analysis?.height ?? 1
  const originalImageFrameStyle = sourceWidth >= sourceHeight
    ? { width: '100%', aspectRatio: `${sourceWidth} / ${sourceHeight}`, transform: `scale(${style.imageScale / 100})` }
    : { height: '100%', aspectRatio: `${sourceWidth} / ${sourceHeight}`, transform: `scale(${style.imageScale / 100})` }

  /* ── 다운로드 ─────────────────────────────────────────────────── */

  const [busy, setBusy] = useState(false)
  const exportInFlight = useRef(false)
  const completingDownloadRef = useRef(false)
  const langCode = activeLanguage.code

  useEffect(() => { void preloadResultPage() }, [])

  const selectLanguage = (languageCode: string) => {
    if (languageCode === activeLanguage.code) return
    saveActiveStyle()
    setActiveLanguageCode(languageCode)
    const localizedRegion = toDemoItems([current], languageCode)[0]?.textRegions?.find(region => region.id === activeRegion.id)
    setStyle(savedStyles[activeStyleKey]?.[languageCode] ?? (localizedRegion?.normalizedBox
      ? initialStyleFor(localizedRegion.normalizedBox, localizedRegion.textColor, localizedRegion.suggestions, localizedRegion.recommendedFont, localizedRegion.recommendedAlignment, localizedRegion.strokeRecommended, localizedRegion.shadowRecommended)
      : DEFAULT_STYLE))
    setPast([])
    setFuture([])
  }

  const downloadCurrentPng = async () => {
    if (exportInFlight.current) return
    exportInFlight.current = true
    setBusy(true)
    completingDownloadRef.current = true
    try {
      saveActiveStyle(langCode)
      const overlays = textOverlaysForItem(current, langCode, savedStyles, { regionId: activeRegion.id, style })
      const blob = await renderItemToPng(current, style, overlays, outputPreset)
      // 모바일 브라우저는 시스템 다운로드 UI가 열린 뒤 후속 fetch를 중단할 수 있다.
      // 편집 상태와 완료 표시를 먼저 저장한 뒤 다운로드를 시작해야 완료 페이지 이동이 안정적이다.
      await markResultReady()
      const resultPageReady = await preloadResultPage()
      downloadBlob(blob, exportFileName(current.name, langCode, 'png'))
      recordDownload('single', langCode)
      toast(w.downloadStarted, 'success')
      markCurrentDone()
      if (resultPageReady) navigate('/result')
      // 결과 페이지를 못 불러와 에디터에 남으면 자동 저장을 다시 켠다. 켜 두지 않으면 이후 편집이 저장되지 않는다.
      else completingDownloadRef.current = false
    } catch (error) {
      completingDownloadRef.current = false
      toast(error instanceof Error ? error.message : t.toastPngFail)
    } finally {
      exportInFlight.current = false
      setBusy(false)
    }
  }

  const downloadAllZip = async () => {
    if (exportInFlight.current) return
    exportInFlight.current = true
    setBusy(true)
    completingDownloadRef.current = true
    try {
      saveActiveStyle(langCode)
      const stylesMap = { ...savedStyles, [activeStyleKey]: { ...savedStyles[activeStyleKey], [langCode]: style } }
      const blob = await zipLocalizedItems(
        availableLanguages.map(language => ({ languageCode: language.code, items: toDemoItems(editorFiles, language.code).filter(item => !removedDemoIds.includes(item.id)) })),
        stylesMap,
        outputPreset,
      )
      await markResultReady()
      const resultPageReady = await preloadResultPage()
      downloadBlob(blob, `${exportName.trim() || 'glocalizer_export'}.zip`)
      recordDownload('zip')
      toast(w.downloadStarted, 'success')
      setDoneIds(items.map(i => i.id)) // 전체 다운로드 시 모두 완료
      if (resultPageReady) navigate('/result')
      // 결과 페이지를 못 불러와 에디터에 남으면 자동 저장을 다시 켠다. 켜 두지 않으면 이후 편집이 저장되지 않는다.
      else completingDownloadRef.current = false
    } catch (error) {
      completingDownloadRef.current = false
      toast(error instanceof Error ? error.message : t.toastZipFail)
    } finally {
      exportInFlight.current = false
      setBusy(false)
    }
  }

  const handleExport = async () => {
    if (exportFormat === 'ZIP') {
      await downloadAllZip()
      return
    }
    if (exportInFlight.current) return
    exportInFlight.current = true
    setBusy(true)
    completingDownloadRef.current = true
    try {
      saveActiveStyle(langCode)
      const overlays = textOverlaysForItem(current, langCode, savedStyles, { regionId: activeRegion.id, style })
      const blob = await renderItemToPng(current, style, overlays, outputPreset)
      await markResultReady()
      const resultPageReady = await preloadResultPage()
      downloadBlob(blob, exportFileName(current.name, langCode, 'png'))
      recordDownload('single', langCode)
      toast(w.downloadStarted, 'success')
      markCurrentDone()
      if (resultPageReady) navigate('/result')
      // 결과 페이지를 못 불러와 에디터에 남으면 자동 저장을 다시 켠다. 켜 두지 않으면 이후 편집이 저장되지 않는다.
      else completingDownloadRef.current = false
    } catch (error) {
      completingDownloadRef.current = false
      toast(error instanceof Error ? error.message : t.toastDownloadFail)
    } finally {
      exportInFlight.current = false
      setBusy(false)
    }
  }

  const textStyleFor = (value: Style): React.CSSProperties => ({
    fontSize: value.size,
    color: value.color,
    fontFamily: `'${value.font}', sans-serif`,
    fontWeight: value.weight,
    WebkitTextStroke: value.strokeOn
      ? `${value.strokeWidth}px ${value.strokeColor}`
      : undefined,
    // 외곽선을 글자 아래에 먼저 그려 바깥쪽 절반만 보이게 한다. 기본값(fill → stroke)이면 외곽선이
    // 글자 위에 덧칠돼 두꺼울수록 글자가 가려지는데, 다운로드 PNG(exportImage.ts: strokeText 뒤
    // fillText)는 바깥쪽만 보여서 미리보기와 결과물이 달랐다.
    paintOrder: value.strokeOn ? 'stroke fill' : undefined,
    backgroundColor: value.backgroundOn
      ? hexToRgba(value.backgroundColor, value.backgroundOpacity / 100)
      : undefined,
    padding: value.backgroundOn ? `${value.backgroundPadding}px` : undefined,
    borderRadius: value.backgroundOn ? `${value.backgroundRadius}px` : undefined,
    lineHeight: 1,
    textShadow: value.shadowOn
      ? `${value.shadowX}px ${value.shadowY}px ${value.shadowBlur}px ${hexToRgba(value.shadowColor, value.shadowOpacity / 100)}`
      : undefined,
  })
  useEffect(() => {
    if (!current.analysis || !['completed', 'failed'].includes(projectStatus?.status ?? '')) return
    const timer = setTimeout(() => {
      if (!completingDownloadRef.current) saveStyle(current.id, langCode, style, activeRegion.id)
    }, 500)
    return () => {
      clearTimeout(timer)
      // 다운로드 완료 흐름은 명시적으로 최신 스타일을 저장하고 flush한 뒤 이동한다.
      // 언마운트 cleanup에서 같은 요청을 다시 보내면 모바일 다운로드 UI가 열린 뒤 실패할 수 있다.
      if (!completingDownloadRef.current) saveStyle(current.id, langCode, style, activeRegion.id)
    }
  }, [current.id, current.analysis, langCode, style, activeRegion.id, saveStyle, projectStatus?.status])

  const canvasOverlays = textOverlaysForItem(current, langCode, savedStyles, { regionId: activeRegion.id, style })

  // 손글씨로 직접 작업하는 작가는 번역 결과를 폰트로 바로 쓰기보다, 검토한 텍스트를 손으로
  // 옮겨 적는 편을 선호한다는 실사용자 피드백(무릉도원 작가님, 2026-10-27)으로 추가 — 현재
  // 보이는 이미지의 모든 캡션을 한 번에 복사한다(줄바꿈으로 구분, 빈 캡션은 제외).
  const copyTranslatedText = async () => {
    const lines = canvasOverlays.map(overlay => resolveText(overlay.style, overlay.suggestions).trim()).filter(Boolean)
    if (!lines.length) { toast(e.copyTextEmpty); return }
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      toast(e.copyTextDone, 'success')
    } catch {
      toast(e.copyTextFailed)
    }
  }

  // "자동" 비교 탭 — AI 추천 그대로의 pristine 렌더와, 그 대비 실제로 바뀐 영역 집합.
  const pristineOverlays = pristineOverlaysForItem(current)
  const pristineBaseStyle = pristineOverlays.find(overlay => overlay.regionId === current.analysis?.regionId)?.style ?? pristineOverlays[0]?.style ?? DEFAULT_STYLE
  const changedRegionIds = new Set(
    textRegions
      .filter(region => {
        const pristine = pristineOverlays.find(overlay => overlay.regionId === region.id)?.style
        if (!pristine || !region.normalizedBox) return false
        const key = styleKeyForRegion(current.id, region.id, current.analysis?.regionId)
        const liveStyle = key === activeStyleKey ? style : savedStyles[key]?.[langCode]
        return liveStyle ? isRegionChanged(pristine, liveStyle) : false
      })
      .map(region => region.id),
  )

  const canvasStageBackground = previewBackground === 'transparent'
    ? undefined
    : { backgroundColor: previewBackground === 'dark' ? DARK_MODE_PREVIEW_COLOR : '#FFFFFF' }
  const canvasStageChecker = previewBackground === 'transparent' ? ' checkerboard' : ''

  return {
    navigate,
    qaProjectId,
    isQaDeepLink,
    availableLanguages,
    activeLanguage,
    items,
    currentIdx,
    current,
    textRegions,
    previewBackground,
    setPreviewBackground,
    activeRegion,
    doneIds,
    toast,
    tCloud,
    e,
    copy,
    w,
    style,
    past,
    future,
    beginGesture,
    live,
    update,
    undo,
    redo,
    resetStyle,
    zoom,
    setZoom,
    preview,
    setPreview,
    selected,
    setSelected,
    cleanupSelected,
    setCleanupSelected,
    mobileTab,
    setMobileTab,
    mobileToolsCollapsed,
    setMobileToolsCollapsed,
    mobileCanvasTab,
    setMobileCanvasTab,
    isInspectorOpen,
    setIsInspectorOpen,
    loadingStep,
    isLoading,
    canvasViewportRef,
    exportName,
    setExportName,
    exportFormat,
    setExportFormat,
    downloadPreviewOpen,
    setDownloadPreviewOpen,
    batchUndo,
    autoFitConfirmOpen,
    setAutoFitConfirmOpen,
    reinspecting,
    batchAutoFitUndo,
    cleanupToolsRef,
    ocrDraft,
    setOcrDraft,
    selectionMode,
    selectionRect,
    selectionDraft,
    setSelectionDraft,
    selectionBusy,
    selectionSaving,
    retryingRegionId,
    deletingRegionId,
    applyTextToFrames,
    undoFrameText,
    applyAutoFit,
    applyAutoFitToFrames,
    undoAutoFitFrames,
    requestReinspect,
    openCleanupTools,
    selectRegion,
    selectItem,
    goNext,
    goPrev,
    deleteItem,
    boxRef,
    cleanupPreviewRef,
    originalFrameRef,
    brushCanvasRef,
    toggleAreaSelection,
    startAreaSelection,
    moveAreaSelection,
    finishAreaSelection,
    cancelAreaSelection,
    confirmAreaSelection,
    retryActiveTranslation,
    deleteRegion,
    startGesture,
    usingCustom,
    detectedBox,
    needsManualOcrReview,
    manualCleanup,
    cleanupBox,
    updateManualCleanup,
    updateManualRect,
    startManualCleanupGesture,
    brushSize,
    startBrushStroke,
    clearBrushMask,
    canvasZoomStyle,
    originalImageFrameStyle,
    busy,
    selectLanguage,
    downloadCurrentPng,
    downloadAllZip,
    handleExport,
    textStyleFor,
    canvasOverlays,
    copyTranslatedText,
    pristineOverlays,
    pristineBaseStyle,
    changedRegionIds,
    canvasStageBackground,
    canvasStageChecker,
    files,
    targetLangs,
    outputPreset,
    setOutputPreset,
    cloudSaving,
    cloudError,
    flushCloudWork,
    projectStatus,
    refreshProject,
    reviseOcr,
    t,
  }
}

export type EditorController = ReturnType<typeof useEditor>
