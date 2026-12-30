import { LoaderCircle } from 'lucide-react'
import Button from '../Button'
import PngPreview from '../PngPreview'
import Modal from '../Modal'
import PreviewBackgroundControl from './PreviewBackgroundControl'
import type { EditorController } from './useEditor'

export default function EditorDialogs({ editor }: { editor: EditorController }) {
  const {
    activeLanguage,
    items,
    currentIdx,
    current,
    e,
    copy,
    w,
    style,
    downloadPreviewOpen,
    setDownloadPreviewOpen,
    autoFitConfirmOpen,
    setAutoFitConfirmOpen,
    selectionDraft,
    setSelectionDraft,
    selectionSaving,
    applyAutoFitToFrames,
    goNext,
    goPrev,
    cancelAreaSelection,
    confirmAreaSelection,
    busy,
    downloadCurrentPng,
    canvasOverlays,
    canvasStageBackground,
    canvasStageChecker,
    outputPreset,
  } = editor

  return (
    <>
      {selectionDraft && (
        <Modal onClose={() => { if (!selectionSaving) cancelAreaSelection() }} labelledBy="ocr-selection-title" closeLabel={e.cancelArea}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="ocr-selection-title" className="text-base font-bold text-ink">{e.detectedAreaTitle}</h2>
                <p className="mt-1 text-xs font-semibold text-sub">{copy.confidence} · {Math.round(selectionDraft.confidence * 100)}%</p>
              </div>

            </div>
            <textarea
              aria-label={e.detectedAreaTitle}
              value={selectionDraft.text}
              onChange={event => setSelectionDraft(previous => previous ? { ...previous, text: event.target.value } : previous)}
              rows={4}
              className="mt-4 w-full resize-none rounded-control border-2 border-line px-3 py-2 text-sm font-semibold outline-none focus:border-ink"
            />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button disabled={selectionSaving} onClick={cancelAreaSelection} variant="outline" size="sm">{e.cancelArea}</Button>
              <Button onClick={() => void confirmAreaSelection()} disabled={selectionSaving || !selectionDraft.text.trim()} size="sm">
                {selectionSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}{e.confirmArea}
              </Button>
            </div>
        </Modal>
      )}
      {autoFitConfirmOpen && (
        <Modal onClose={() => setAutoFitConfirmOpen(false)} closeLabel={w.close} labelledBy="auto-fit-confirm-title">
          <h2 id="auto-fit-confirm-title" className="pr-8 font-bold">{e.autoFitConfirmTitle}</h2>
          <p className="mt-2 text-sm text-sub">{e.autoFitConfirmBody}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button onClick={() => setAutoFitConfirmOpen(false)} variant="outline" size="sm">{w.close}</Button>
            <Button onClick={applyAutoFitToFrames} size="sm">{e.autoFitConfirmAction}</Button>
          </div>
        </Modal>
      )}
      {downloadPreviewOpen && <Modal onClose={() => setDownloadPreviewOpen(false)} closeLabel={w.close} labelledBy="editor-png-preview" className="max-w-4xl">
        <h2 id="editor-png-preview" className="pr-8 font-bold">{w.preview} · {activeLanguage.label}</h2>
        <p className="mt-2 text-sm text-sub">{w.previewHint}</p>
        <div className="mt-3 max-w-xs"><PreviewBackgroundControl editor={editor} /></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><p className="mb-2 text-sm text-sub">{e.original}</p><img src={current.analysis?.originalUrl ?? current.url} alt={current.name} className={`${canvasStageChecker.trim()} max-h-[60dvh] w-full rounded-panel object-contain`} style={canvasStageBackground} /></div>
          <PngPreview large item={current} overlays={canvasOverlays} baseStyle={style} preset={outputPreset} background={canvasStageBackground?.backgroundColor} />
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2"><Button variant="outline" disabled={currentIdx === 0} onClick={goPrev}>{w.previous}</Button><Button disabled={busy} onClick={downloadCurrentPng}>PNG</Button><Button variant="outline" disabled={currentIdx === items.length - 1} onClick={goNext}>{w.next}</Button></div>
      </Modal>}
    </>
  )
}
