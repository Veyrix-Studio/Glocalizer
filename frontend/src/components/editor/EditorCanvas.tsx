import { useEffect, useRef } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Eye, EyeOff, LoaderCircle, Minus, Plus, RotateCw, ScanText } from 'lucide-react'
import Button from '../Button'
import PngPreview from '../PngPreview'
import { BRUSH_MASK_RESOLUTION } from './brushPreview'
import HistoryButtons from './HistoryButtons'
import { overlayLayout } from './overlayLayout'
import { ZOOMS, type EditorController } from './useEditor'

const CORNER_HANDLES = [
  'is-nw -left-1 -top-1 cursor-nwse-resize',
  'is-ne -right-1 -top-1 cursor-nesw-resize',
  'is-se -right-1 -bottom-1 cursor-nwse-resize',
  'is-sw -left-1 -bottom-1 cursor-nesw-resize',
]
const EDGE_HANDLES = [
  'left-1/2 -top-1 -translate-x-1/2',
  '-right-1 top-1/2 -translate-y-1/2',
  'left-1/2 -bottom-1 -translate-x-1/2',
  '-left-1 top-1/2 -translate-y-1/2',
]

export default function EditorCanvas({ editor }: { editor: EditorController }) {
  const {
    navigate,
    qaProjectId,
    isQaDeepLink,
    items,
    currentIdx,
    current,
    textRegions,
    activeRegion,
    toast,
    tCloud,
    e,
    w,
    style,
    zoom,
    setZoom,
    preview,
    setPreview,
    selected,
    setSelected,
    cleanupSelected,
    setCleanupSelected,
    mobileCanvasTab,
    setMobileCanvasTab,
    canvasViewportRef,
    reinspecting,
    selectionMode,
    selectionRect,
    selectionBusy,
    requestReinspect,
    openCleanupTools,
    selectRegion,
    goNext,
    goPrev,
    boxRef,
    cleanupPreviewRef,
    originalFrameRef,
    brushCanvasRef,
    toggleAreaSelection,
    startAreaSelection,
    moveAreaSelection,
    finishAreaSelection,
    startGesture,
    manualCleanup,
    cleanupBox,
    startManualCleanupGesture,
    startBrushStroke,
    canvasZoomStyle,
    originalImageFrameStyle,
    busy,
    textStyleFor,
    canvasOverlays,
    pristineOverlays,
    pristineBaseStyle,
    changedRegionIds,
    canvasStageBackground,
    canvasStageChecker,
    outputPreset,
    cloudError,
    flushCloudWork,
  } = editor
  // 낮은 화면에서 영역을 고르기 시작하면, 안내에 밀려난 그림이 보이도록 이 칸만 넘긴다.
  const holdRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const hold = holdRef.current, canvas = hold?.parentElement
    if (selectionMode && hold && canvas) canvas.scrollBy({ top: hold.getBoundingClientRect().top - canvas.getBoundingClientRect().top, behavior: 'instant' })
  }, [selectionMode])
  const zoomIndex = ZOOMS.indexOf(zoom)
  const needsCleanup = current.analysis?.needsManualCleanup || activeRegion.needsManualCleanup
  const hint = mobileCanvasTab === '원본'
    ? selectionMode ? e.selectionHint : activeRegion.korean ? e.foundText : e.notFoundText
    : mobileCanvasTab === '자동'
      ? changedRegionIds.size > 0 ? e.canvasAutoChangedHint.replace('{n}', String(changedRegionIds.size)) : e.canvasAutoUnchangedHint
      : !current.url ? e.hintDrag
        : !current.analysis?.needsManualCleanup ? e.hintComposite
          : current.analysis.needsManualOcrReview ? e.hintManualOcr : e.hintManualBg

  return (
    <section className="ed-canvas" aria-label={e.canvasLabel}>
      <div className="ed-tools">
        <div className="ed-segment" role="group" aria-label={e.canvasView}>
          {([['원본', e.canvasOriginal], ['자동', e.canvasAuto], ['미리보기', e.canvasEdit]] as const).map(([tab, label]) => (
            <button key={tab} type="button" aria-pressed={mobileCanvasTab === tab} onClick={() => setMobileCanvasTab(tab)}>{label}</button>
          ))}
        </div>
        <div className="ed-tools-end">
          <button type="button" className="ed-icon" aria-pressed={preview} aria-label={e.hideMarks} title={e.hideMarks} onClick={() => setPreview(p => !p)}>{preview ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
          <HistoryButtons editor={editor} className="ed-narrow" />
          <button type="button" className="ed-icon ed-wide" aria-label={e.zoomOut} title={e.zoomOut} disabled={zoomIndex <= 0} onClick={() => setZoom(ZOOMS[zoomIndex - 1])}><Minus aria-hidden="true" /></button>
          <select className="ed-zoom" aria-label={e.zoom} value={zoom} onChange={event => setZoom(Number(event.target.value))}>
            {ZOOMS.map(value => <option key={value} value={value}>{value}%</option>)}
          </select>
          <button type="button" className="ed-icon ed-wide" aria-label={e.zoomIn} title={e.zoomIn} disabled={zoomIndex >= ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[zoomIndex + 1])}><Plus aria-hidden="true" /></button>
        </div>
      </div>

      {isQaDeepLink && (
        <div role="status" className="ed-strip">
          <p>{e.qaReturnBanner}</p>
          <Button size="xs" variant="outline" disabled={reinspecting} onClick={() => void requestReinspect()}>{reinspecting ? e.qaInspecting : e.qaReinspect}</Button>
          {qaProjectId && <Button size="xs" variant="outline" onClick={() => navigate(`/qa?projectId=${encodeURIComponent(qaProjectId)}`)}>{e.qaBackToResults}</Button>}
        </div>
      )}
      {cloudError && (
        <div role="alert" className="ed-strip is-warn">
          <p>{cloudError} {e.saveFailedKept}</p>
          <Button size="xs" variant="outline" onClick={() => { void flushCloudWork().catch(error => toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)) }}>{w.retry}</Button>
        </div>
      )}
      {busy && <p role="status" aria-live="polite" className="ed-strip">{w.preparing}</p>}
      {needsCleanup && (
        <div role="status" className="ed-strip is-warn">
          <details><summary>{w.cleanup}</summary><p>{w.cleanupHint}</p></details>
          <Button size="xs" variant="outline" onClick={openCleanupTools}>{w.cleanupAction}</Button>
        </div>
      )}

      {/* 세 그림은 숨기기만 한다. 없앴다 다시 만들면 브러시로 칠한 미리보기가 비어 버린다. */}
      <div ref={holdRef} className="ed-hold">
        {/* 원본과 감지 위치 */}
        <article hidden={mobileCanvasTab !== '원본'}>
          <div ref={mobileCanvasTab === '원본' ? canvasViewportRef : undefined} className="studio-canvas-stage is-original" style={canvasStageBackground}>
            <div className="studio-logical-canvas relative flex shrink-0 items-center justify-center" style={canvasZoomStyle}>
              {current.url ? (
                <div className="absolute inset-0 flex items-center justify-center p-2">
                  <div
                    ref={originalFrameRef}
                    onPointerDown={startAreaSelection}
                    onPointerMove={moveAreaSelection}
                    onPointerUp={finishAreaSelection}
                    className={`relative touch-none ${selectionMode ? 'cursor-crosshair' : ''}`}
                    style={originalImageFrameStyle}
                  >
                    <img src={current.analysis?.originalUrl ?? current.url} alt={current.name} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none" />
                    {!preview && textRegions.map(region => region.normalizedBox && (
                      <span
                        key={region.id}
                        className={`pointer-events-none absolute border-2 border-dashed ${
                          region.id === activeRegion.id
                            ? 'border-brand bg-brand/10'
                            : 'border-warn bg-warn/10'
                        }`}
                        style={{
                          left: `${region.normalizedBox.x * 100}%`,
                          top: `${region.normalizedBox.y * 100}%`,
                          width: `${region.normalizedBox.width * 100}%`,
                          height: `${region.normalizedBox.height * 100}%`,
                        }}
                      />
                    ))}
                    {selectionRect && (
                      <span
                        className="pointer-events-none absolute border-2 border-brand bg-brand/10"
                        style={{
                          left: `${selectionRect.x * 100}%`,
                          top: `${selectionRect.y * 100}%`,
                          width: `${selectionRect.width * 100}%`,
                          height: `${selectionRect.height * 100}%`,
                        }}
                      />
                    )}
                    {selectionBusy && (
                      <span role="status" className="ed-detecting"><LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />{e.detectingArea}</span>
                    )}
                  </div>
                </div>
              ) : (
                <span className="select-none text-[120px]" style={{ transform: `scale(${style.imageScale / 100})` }}>{current.emoji}</span>
              )}
            </div>
          </div>
        </article>

        {/* AI 추천 그대로의 자동 처리 결과 — 읽기 전용, 수정 결과와의 비교 대상 */}
        <article hidden={mobileCanvasTab !== '자동'}>
          <div ref={mobileCanvasTab === '자동' ? canvasViewportRef : undefined} className={`studio-canvas-stage${canvasStageChecker} relative`} style={canvasStageBackground}>
            <div className="studio-logical-canvas relative flex shrink-0 items-center justify-center" style={canvasZoomStyle}>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-2">
                <PngPreview item={current} overlays={pristineOverlays} baseStyle={pristineBaseStyle} preset={outputPreset} />
              </div>
              {textRegions.map(region => region.normalizedBox && (
                <span
                  key={region.id}
                  className={`pointer-events-none absolute border-2 ${
                    changedRegionIds.has(region.id)
                      ? 'border-warn bg-warn/10'
                      : 'border-transparent'
                  }`}
                  style={{
                    left: `${region.normalizedBox.x * 100}%`,
                    top: `${region.normalizedBox.y * 100}%`,
                    width: `${region.normalizedBox.width * 100}%`,
                    height: `${region.normalizedBox.height * 100}%`,
                  }}
                />
              ))}
            </div>
          </div>
        </article>

        {/* 편집하는 그림 */}
        <article hidden={mobileCanvasTab !== '미리보기'}>
          <div ref={mobileCanvasTab === '미리보기' ? canvasViewportRef : undefined} className={`studio-canvas-stage${canvasStageChecker}`} style={canvasStageBackground}>
            <div ref={cleanupPreviewRef} onPointerDown={() => { setSelected(false); setCleanupSelected(false) }} className="studio-logical-canvas relative flex shrink-0 items-center justify-center" style={canvasZoomStyle}>
              {current.url ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-2">
                  <img src={current.url} alt={`${current.name}, ${e.canvasEdit}`} draggable={false} className="h-full w-full select-none object-contain" style={{ transform: `scale(${style.imageScale / 100})` }} />
                </div>
              ) : (
                <span className="select-none text-[120px]" style={{ transform: `scale(${style.imageScale / 100})` }}>{current.emoji}</span>
              )}
              {manualCleanup && manualCleanup.shape === 'brush' && (
                <canvas
                  ref={brushCanvasRef}
                  width={BRUSH_MASK_RESOLUTION}
                  height={BRUSH_MASK_RESOLUTION}
                  onPointerDown={preview ? undefined : startBrushStroke}
                  className={`absolute inset-0 h-full w-full ${preview ? 'pointer-events-none' : 'touch-none cursor-crosshair'}`}
                />
              )}
              {cleanupBox && manualCleanup && (!manualCleanup.shape || manualCleanup.shape === 'rect') && (
                <span
                  onPointerDown={preview ? undefined : event => {
                    setSelected(false)
                    setCleanupSelected(true)
                    startManualCleanupGesture(event, 'move')
                  }}
                  className={`absolute ${preview ? 'pointer-events-none' : `touch-none cursor-move${cleanupSelected ? ' border-2 border-brand' : ''}`} ${manualCleanup.mode === 'transparent' ? 'checkerboard' : ''}`}
                  style={{
                    left: `${cleanupBox.x * 100}%`,
                    top: `${cleanupBox.y * 100}%`,
                    width: `${cleanupBox.width * 100}%`,
                    height: `${cleanupBox.height * 100}%`,
                    borderRadius: `${Math.max(0, manualCleanup.radius ?? 0) * 100}%`,
                    backgroundColor: manualCleanup.mode === 'solid' ? manualCleanup.color ?? '#FFFFFF' : undefined,
                  }}
                >
                  {!preview && cleanupSelected && <span onPointerDown={event => startManualCleanupGesture(event, 'resize')} className="ed-handle is-se touch-none absolute -bottom-1 -right-1 h-3 w-3 cursor-nwse-resize rounded-sm border-2 border-brand bg-white" />}
                </span>
              )}
              {canvasOverlays.map(overlay => {
                const isActive = overlay.regionId === activeRegion.id
                const overlayStyle = textStyleFor(overlay.style)
                const { text, overflows } = overlayLayout(overlay)
                // "좌/우" 정렬은 지금까지 기준점(x)만 옮기고 앵커는 항상 중앙(-50%)이라,
                // 텍스트가 길면 기준점을 중심으로 가운데 정렬돼 절반이 캔버스 밖으로 잘렸다
                // (실제 사용자 리포트, 2026-10-28). 좌/우일 땐 앵커를 그쪽 가장자리로 옮겨
                // 텍스트가 기준점에서 안쪽으로 자라나게 한다.
                const anchorX = overlay.style.alignH === 'left' ? '0%' : overlay.style.alignH === 'right' ? '-100%' : '-50%'
                const transform = `translate(${anchorX}, -50%) translate(${overlay.style.x}px, ${overlay.style.y}px) rotate(${overlay.style.rotation}deg)`
                const textAlignClass = overlay.style.alignH === 'left' ? 'text-left' : overlay.style.alignH === 'right' ? 'text-right' : 'text-center'

                // 브러시 모드에서도 지금 선택돼 드래그/크기조절 박스가 떠 있는 텍스트는 계속
                // 조작할 수 있어야 하므로, 그 텍스트만 예외로 pointer-events를 살려둔다.
                // 나머지(비활성 라벨)는 그대로 막아서 브러시 스트로크가 캔버스까지 닿게 한다.
                const isDraggableBox = !preview && isActive && selected
                const blockedByBrush = manualCleanup?.shape === 'brush' && !isDraggableBox
                return (
                  <div
                    key={overlay.regionId ?? `legacy-${current.id}`}
                    className={`absolute left-1/2 top-1/2 ${blockedByBrush ? 'pointer-events-none' : ''}`}
                    style={{ transform }}
                  >
                    {!preview && isActive && overflows && (
                      <span
                        role="status"
                        title={e.hintTextOverflowsOriginalArea}
                        className="pointer-events-none absolute -top-3 left-full z-10 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-warn bg-surface text-warn"
                      >
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                    {preview || !isActive || !selected ? (
                      <span
                        onPointerDown={preview ? undefined : event => {
                          event.stopPropagation()
                          if (!isActive && overlay.regionId) selectRegion(overlay.regionId)
                          setSelected(true)
                          setCleanupSelected(false)
                        }}
                        className={`artwork-text select-none whitespace-pre ${textAlignClass} ${preview ? '' : 'cursor-pointer'}`}
                        style={overlayStyle}
                      >
                        {text}
                      </span>
                    ) : (
                      // 이 상자의 안쪽 여백과 테두리 두께는 끌 수 있는 범위 계산에 들어간다. 모양 때문에 바꾸지 않는다.
                      <div ref={boxRef} onPointerDown={event => startGesture(event, 'move')} className="touch-none relative cursor-move border-2 border-brand px-3 py-1">
                        <span className={`artwork-text select-none whitespace-pre ${textAlignClass}`} style={overlayStyle}>{text}</span>
                        {CORNER_HANDLES.map(pos => <span key={pos} onPointerDown={event => startGesture(event, 'resize')} className={`ed-handle touch-none absolute h-2.5 w-2.5 rounded-[2px] border-2 border-brand bg-white ${pos}`} />)}
                        {EDGE_HANDLES.map(pos => <span key={pos} className={`pointer-events-none absolute h-2 w-2 rounded-[2px] border-2 border-brand bg-white ${pos}`} />)}
                        <span className="pointer-events-none absolute -top-4 left-1/2 h-4 w-px -translate-x-1/2 bg-brand" />
                        <span onPointerDown={event => startGesture(event, 'rotate')} className="ed-handle is-rotate touch-none absolute -top-9 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-brand bg-white text-[#111] active:cursor-grabbing"><RotateCw className="h-3 w-3" strokeWidth={2.6} aria-hidden="true" /></span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </article>
      </div>

      {mobileCanvasTab === '원본' && (
        <div className="ed-original-tools">
          <Button size="sm" variant="outline" aria-pressed={selectionMode === 'add'} onClick={() => toggleAreaSelection('add')}><Plus aria-hidden="true" />{e.addCaption}</Button>
          <Button size="sm" variant="outline" aria-pressed={selectionMode === 'reselect'} onClick={() => toggleAreaSelection('reselect')}><ScanText aria-hidden="true" />{e.reselectArea}</Button>
        </div>
      )}
      <div className={`ed-hint${mobileCanvasTab === '미리보기' ? ' is-optional' : ''}`}>
        <p>{hint}</p>
        {mobileCanvasTab === '미리보기' && <p className="ed-shortcuts">{e.shortcutsHint}</p>}
      </div>
      {items.length > 1 && (
        <div className="ed-step">
          <button type="button" className="ed-icon" onClick={goPrev} disabled={currentIdx === 0} aria-label={e.previousImage} title={e.previousImage}><ChevronLeft aria-hidden="true" /></button>
          <span aria-live="polite">{currentIdx + 1} / {items.length}</span>
          <button type="button" className="ed-icon" onClick={goNext} disabled={currentIdx === items.length - 1} aria-label={e.nextImage} title={e.nextImage}><ChevronRight aria-hidden="true" /></button>
        </div>
      )}
    </section>
  )
}
