import { AlertTriangle, ChevronLeft, ChevronRight, LoaderCircle, Plus, ScanText } from 'lucide-react'
import Button from '../Button'
import PngPreview from '../PngPreview'
import { EDITOR_PREVIEW_SIZE, isTextOverflowingOriginalArea, resolveText, type NormalizedRect } from '../../lib/style'
import { createCanvasMeasurer, wrapTextToWidth } from '../../lib/textWrap'
import { BRUSH_MASK_RESOLUTION } from './brushPreview'
import { ZOOMS, DEFAULT_ZOOM } from './useEditor'
import type { EditorController } from './useEditor'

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
    selected,
    setSelected,
    cleanupSelected,
    setCleanupSelected,
    mobileCanvasTab,
    setMobileCanvasTab,
    canvasViewportRef,
    setDownloadPreviewOpen,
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

  const cornerHandles = [
    '-left-1 -top-1 cursor-nwse-resize',
    '-right-1 -top-1 cursor-nesw-resize',
    '-right-1 -bottom-1 cursor-nwse-resize',
    '-left-1 -bottom-1 cursor-nesw-resize',
  ]
  const edgeHandles = [
    'left-1/2 -top-1 -translate-x-1/2',
    '-right-1 top-1/2 -translate-y-1/2',
    'left-1/2 -bottom-1 -translate-x-1/2',
    '-left-1 top-1/2 -translate-y-1/2',
  ]

  return (
    <section className="studio-editor-canvas relative min-w-0 flex flex-col items-center justify-center gap-4 overflow-hidden bg-surface pb-24 pt-5 lg:gap-5 lg:pb-8 lg:pt-5">
      <div className="w-full max-w-[800px] px-4">
        {isQaDeepLink && (
          <div role="status" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-3 text-sm">
            <span className="min-w-0 flex-1 font-bold text-ink">{e.qaReturnBanner}</span>
            <button type="button" disabled={reinspecting} onClick={() => void requestReinspect()} className="min-h-11 rounded-control bg-card px-3 font-bold text-ink disabled:opacity-50">
              {reinspecting ? e.qaInspecting : e.qaReinspect}
            </button>
            {qaProjectId && <Button type="button" onClick={() => navigate(`/qa?projectId=${encodeURIComponent(qaProjectId)}`)} variant="outline" size="sm">{e.qaBackToResults}</Button>}
          </div>
        )}
        {(current.analysis?.needsManualCleanup || activeRegion.needsManualCleanup) && <div role="status" className="mb-3 flex flex-wrap items-start gap-2 rounded-lg border border-line bg-surface p-3 text-sm">
          <details className="min-w-0 flex-1 text-warn"><summary className="min-h-11 cursor-pointer py-2 font-bold">{w.cleanup}</summary><p className="pb-2">{w.cleanupHint}</p></details>
          <Button size="xs" variant="outline" onClick={openCleanupTools}>{w.cleanupAction}</Button>
        </div>}
        <Button type="button" onClick={() => setDownloadPreviewOpen(true)} variant="outline" size="sm" className="mb-3 w-full">{w.preview}</Button>
        {busy && <p role="status" aria-live="polite" className="mb-3 text-center text-sm text-sub">{w.preparing}</p>}
        {cloudError && <div role="alert" className="mb-3 text-sm text-danger"><p>{cloudError}</p><button type="button" className="min-h-11 font-bold underline" onClick={() => { void flushCloudWork().catch(error => toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)) }}>{w.retry}</button></div>}
      </div>
      <div className="flex w-full max-w-[800px] flex-wrap items-center justify-between gap-3 px-5">
        <span className="text-xs font-bold text-sub">
          {activeRegion.korean ? e.foundText : e.enterTextTitle}
        </span>
        <div className="flex shrink-0 gap-1 rounded-panel bg-card p-1">
          {ZOOMS.map(z => (
            <button
              key={z}
              onClick={() => setZoom(z)}
              className={`rounded-control px-2.5 py-1 text-xs font-bold transition-colors ${
                zoom === z ? 'bg-surface text-ink' : 'text-sub hover:bg-surface'
              }`}
            >
              {z}%
            </button>
          ))}
          {zoom !== DEFAULT_ZOOM && (
            <button
              onClick={() => setZoom(DEFAULT_ZOOM)}
              className="rounded-control px-2.5 py-1 text-xs font-bold text-sub transition-colors hover:bg-surface hover:text-ink"
            >
              {e.originalSize}
            </button>
          )}
        </div>
      </div>
      <div className="studio-tool-tabs grid w-full max-w-[480px] grid-cols-3 gap-2 px-2">
        {(['원본', '자동', '미리보기'] as const).map(tab => (
          <button
            key={tab}
            aria-pressed={mobileCanvasTab === tab}
            onClick={() => setMobileCanvasTab(tab)}
            className={`h-10 rounded-control text-sm font-bold transition-colors ${
              mobileCanvasTab === tab
                ? 'bg-card text-ink ring-2 ring-inset ring-brand'
                : 'bg-card text-sub'
            }`}
          >
            {tab === '원본' ? e.canvasOriginal : tab === '자동' ? e.canvasAuto : e.canvasPreview}
          </button>
        ))}
      </div>

      <div className="grid w-full max-w-[800px] grid-cols-1 gap-5 px-4">
        {/* 좌측: 원본과 감지 위치 */}
        <article className={`${mobileCanvasTab === '원본' ? 'block' : 'hidden'}`}>
          <div className="mb-2 flex h-8 items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-ink">{e.original}</p>
            <div className="flex gap-1">
              <button
                onClick={() => toggleAreaSelection('reselect')}
                aria-pressed={selectionMode === 'reselect'}
                className={`flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-bold transition-colors ${selectionMode === 'reselect' ? 'bg-card text-ink ring-2 ring-inset ring-brand' : 'bg-card text-sub hover:bg-hover hover:text-ink'}`}
              >
                <ScanText className="h-3.5 w-3.5" /> {e.reselectArea}
              </button>
              <button
                onClick={() => toggleAreaSelection('add')}
                aria-pressed={selectionMode === 'add'}
                className={`flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-bold transition-colors ${selectionMode === 'add' ? 'bg-card text-ink ring-2 ring-inset ring-brand' : 'bg-card text-sub hover:bg-hover hover:text-ink'}`}
              >
                <Plus className="h-3.5 w-3.5" /> {e.addCaption}
              </button>
            </div>
          </div>
          <div ref={mobileCanvasTab === '원본' ? canvasViewportRef : undefined} className="studio-canvas-stage bg-card" style={canvasStageBackground}>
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
                      <span className="absolute inset-x-3 top-3 flex items-center justify-center gap-1 rounded-lg bg-card/95 px-2 py-1.5 text-[12px] font-bold text-brand-dark shadow-sm">
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> {e.detectingArea}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <span className="select-none text-[120px]" style={{ transform: `scale(${style.imageScale / 100})` }}>{current.emoji}</span>
              )}
            </div>
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-sub">
            {selectionMode ? e.selectionHint : activeRegion.korean ? e.foundText : e.notFoundText}
          </p>
        </article>

        {/* 가운데: AI 추천 그대로의 자동 처리 결과 — 읽기 전용, 수정 결과와의 비교 대상 */}
        <article className={`${mobileCanvasTab === '자동' ? 'block' : 'hidden'}`}>
          <div className="mb-2 flex h-8 items-center justify-center"><p className="text-sm font-extrabold text-ink">{e.canvasAuto}</p></div>
          <div className={`studio-canvas-stage${canvasStageChecker} relative`} style={canvasStageBackground}>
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
          <p className="mt-3 text-center text-xs font-semibold text-sub">
            {changedRegionIds.size > 0 ? e.canvasAutoChangedHint.replace('{n}', String(changedRegionIds.size)) : e.canvasAutoUnchangedHint}
          </p>
        </article>

        {/* 우측: 변환 미리보기와 편집 제스처 */}
        <article className={`${mobileCanvasTab === '미리보기' ? 'block' : 'hidden'}`}>
          <div className="mb-2 flex h-8 items-center justify-center"><p className="text-sm font-extrabold text-ink">{e.canvasPreview}</p></div>
          <div ref={mobileCanvasTab === '미리보기' ? canvasViewportRef : undefined} className={`studio-canvas-stage${canvasStageChecker}`} style={canvasStageBackground}>
            <div ref={cleanupPreviewRef} onPointerDown={() => { setSelected(false); setCleanupSelected(false) }} className="studio-logical-canvas relative flex shrink-0 items-center justify-center" style={canvasZoomStyle}>
              {current.url ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-2">
                  <img src={current.url} alt={`${current.name} 변환 미리보기`} draggable={false} className="h-full w-full select-none object-contain" style={{ transform: `scale(${style.imageScale / 100})` }} />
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
                  className={`absolute inset-0 h-full w-full ${preview ? 'pointer-events-none' : 'cursor-crosshair'}`}
                />
              )}
              {cleanupBox && manualCleanup && (!manualCleanup.shape || manualCleanup.shape === 'rect') && (
                <span
                  onPointerDown={preview ? undefined : event => {
                    setSelected(false)
                    setCleanupSelected(true)
                    startManualCleanupGesture(event, 'move')
                  }}
                  className={`absolute ${preview ? 'pointer-events-none' : `cursor-move${cleanupSelected ? ' border-2 border-brand' : ''}`} ${manualCleanup.mode === 'transparent' ? 'checkerboard' : ''}`}
                  style={{
                    left: `${cleanupBox.x * 100}%`,
                    top: `${cleanupBox.y * 100}%`,
                    width: `${cleanupBox.width * 100}%`,
                    height: `${cleanupBox.height * 100}%`,
                    borderRadius: `${Math.max(0, manualCleanup.radius ?? 0) * 100}%`,
                    backgroundColor: manualCleanup.mode === 'solid' ? manualCleanup.color ?? '#FFFFFF' : undefined,
                  }}
                >
                  {!preview && cleanupSelected && <span onPointerDown={event => startManualCleanupGesture(event, 'resize')} className="absolute -bottom-1 -right-1 h-3 w-3 cursor-nwse-resize rounded-sm border-2 border-brand bg-white" />}
                </span>
              )}
              {canvasOverlays.map(overlay => {
                const isActive = overlay.regionId === activeRegion.id
                const overlayStyle = textStyleFor(overlay.style)
                const rawText = resolveText(overlay.style, overlay.suggestions)
                // 번역문이 원문보다 길어져도 캐릭터 쪽으로 가로로 삐져나가지 않도록, 원본
                // 박스 너비(에디터 기준 340px 좌표계 — styleFromNormalizedBox와 동일한 단위)를
                // 넘기 전에 줄바꿈한다. 실제 다운로드(exportImage.ts)와 같은 결과를 보여주려고
                // 같은 wrapTextToWidth를 쓴다.
                const fontSpec = `${overlay.style.weight} ${overlay.style.size}px '${overlay.style.font}', sans-serif`
                const measure = createCanvasMeasurer(fontSpec)
                const maxLineWidth = overlay.normalizedBox ? overlay.normalizedBox.width * EDITOR_PREVIEW_SIZE : Infinity
                const overlayText = wrapTextToWidth(rawText, measure, maxLineWidth)
                // "좌/우" 정렬은 지금까지 기준점(x)만 옮기고 앵커는 항상 중앙(-50%)이라,
                // 텍스트가 길면 기준점을 중심으로 가운데 정렬돼 절반이 캔버스 밖으로 잘렸다
                // (실제 사용자 리포트, 2026-10-28). 좌/우일 땐 앵커를 그쪽 가장자리로 옮겨
                // 텍스트가 기준점에서 안쪽으로 자라나게 한다.
                const anchorX = overlay.style.alignH === 'left' ? '0%' : overlay.style.alignH === 'right' ? '-100%' : '-50%'
                const transform = `translate(${anchorX}, -50%) translate(${overlay.style.x}px, ${overlay.style.y}px) rotate(${overlay.style.rotation}deg)`
                const textAlignClass = overlay.style.alignH === 'left' ? 'text-left' : overlay.style.alignH === 'right' ? 'text-right' : 'text-center'

                // 캐릭터 윤곽 데이터가 없어서, 원래 캡션이 있던 자리를 안전 영역 근사치로 쓴다
                // (자세한 이유는 lib/style.ts의 isTextOverflowingOriginalArea 주석 참고).
                const overflowLines = overlayText.split('\n')
                const renderedWidth = Math.max(0, ...overflowLines.map(line => measure(line)))
                const renderedHeight = overlay.style.size * 1.15 * overflowLines.length
                const overflowsOriginalArea = Boolean(overlay.normalizedBox) && isTextOverflowingOriginalArea(
                  { x: overlay.style.x, y: overlay.style.y },
                  { width: renderedWidth, height: renderedHeight },
                  overlay.normalizedBox as NormalizedRect,
                )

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
                    {!preview && isActive && overflowsOriginalArea && (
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
                        {overlayText}
                      </span>
                    ) : (
                      <div ref={boxRef} onPointerDown={event => startGesture(event, 'move')} className="touch-none relative cursor-move border-2 border-brand px-3 py-1">
                        <span className={`artwork-text select-none whitespace-pre ${textAlignClass}`} style={overlayStyle}>{overlayText}</span>
                        {cornerHandles.map(pos => <span key={pos} onPointerDown={event => startGesture(event, 'resize')} className={`touch-none absolute h-2.5 w-2.5 rounded-[2px] border-2 border-brand bg-white ${pos}`} />)}
                        {edgeHandles.map(pos => <span key={pos} className={`pointer-events-none absolute h-2 w-2 rounded-[2px] border-2 border-brand bg-white ${pos}`} />)}
                        <span className="pointer-events-none absolute -top-6 left-1/2 h-4 w-px -translate-x-1/2 bg-brand" />
                        <span onPointerDown={event => startGesture(event, 'rotate')} className="touch-none absolute -top-10 left-1/2 flex h-4 w-4 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border-2 border-brand bg-white active:cursor-grabbing" />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-sub">
            {current.url
              ? current.analysis?.needsManualCleanup
                ? current.analysis?.needsManualOcrReview
                  ? e.hintManualOcr
                  : e.hintManualBg
                : e.hintComposite
              : e.hintDrag}
          </p>
          <p className="mt-1 hidden text-center text-xs text-sub lg:block">{e.shortcutsHint}</p>
        </article>
      </div>

      {/* 이전 / 다음 (모바일). 캔버스 위에 띄우면 결과물 아래쪽 글자를 가려서, 캔버스 아래 줄로 둔다.
          이미지가 한 장이면 갈 곳이 없으니 보이지 않게 한다. */}
      {items.length > 1 && (
        <div className="flex w-full max-w-[480px] items-center gap-2 px-4 lg:hidden">
          <Button
            variant="secondary"
            size="xs"
            onClick={goPrev}
            disabled={currentIdx === 0}
            className="flex-1 gap-1 whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4 shrink-0" /> {e.prev}
          </Button>
          <span className="shrink-0 px-1 text-xs font-bold tabular-nums text-sub" aria-live="polite">
            {currentIdx + 1} / {items.length}
          </span>
          <Button
            size="xs"
            onClick={goNext}
            disabled={currentIdx === items.length - 1}
            className="flex-1 gap-1 whitespace-nowrap"
          >
            {e.next} <ChevronRight className="h-4 w-4 shrink-0" />
          </Button>
        </div>
      )}

    </section>
  )
}
