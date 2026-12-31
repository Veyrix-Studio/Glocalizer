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
          <h2 id="ocr-selection-title" className="pr-8 text-lg font-bold">{e.detectedAreaTitle}</h2>
          <p className="mt-1 text-sm text-sub">{copy.confidence} {Math.round(selectionDraft.confidence * 100)}%</p>
          <textarea
            aria-label={e.detectedAreaTitle}
            value={selectionDraft.text}
            onChange={event => setSelectionDraft(previous => previous ? { ...previous, text: event.target.value } : previous)}
            rows={3}
            className="ui-input mt-4 resize-y"
          />
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button disabled={selectionSaving} onClick={cancelAreaSelection} variant="outline">{e.cancelArea}</Button>
            <Button onClick={() => void confirmAreaSelection()} disabled={selectionSaving || !selectionDraft.text.trim()}>
              {selectionSaving && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{e.confirmArea}</span>
            </Button>
          </div>
        </Modal>
      )}
      {autoFitConfirmOpen && (
        <Modal onClose={() => setAutoFitConfirmOpen(false)} closeLabel={w.close} labelledBy="auto-fit-confirm-title">
          <h2 id="auto-fit-confirm-title" className="pr-8 text-lg font-bold">{e.autoFitConfirmTitle}</h2>
          <p className="mt-2 text-sm text-sub">{e.autoFitConfirmBody}</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button onClick={() => setAutoFitConfirmOpen(false)} variant="outline">{w.close}</Button>
            <Button onClick={applyAutoFitToFrames}>{e.autoFitConfirmAction}</Button>
          </div>
        </Modal>
      )}
      {downloadPreviewOpen && (
        <Modal onClose={() => setDownloadPreviewOpen(false)} closeLabel={w.close} labelledBy="editor-png-preview" className="max-w-4xl">
          <h2 id="editor-png-preview" className="pr-8 text-lg font-bold">{w.preview}, {activeLanguage.label}</h2>
          <p className="mt-1 text-sm text-sub">{current.name}</p>
          <div className="mt-3 max-w-sm"><PreviewBackgroundControl editor={editor} /></div>
          <div className="ed-compare">
            <div><p>{e.original}</p><img src={current.analysis?.originalUrl ?? current.url} alt={current.name} className={canvasStageChecker.trim()} style={canvasStageBackground} /></div>
            <div><p>{e.exportedImage}</p><PngPreview large item={current} overlays={canvasOverlays} baseStyle={style} preset={outputPreset} background={canvasStageBackground?.backgroundColor} /></div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" disabled={currentIdx === 0} onClick={goPrev}>{w.previous}</Button>
            <Button disabled={busy} onClick={downloadCurrentPng}>PNG</Button>
            <Button variant="outline" disabled={currentIdx === items.length - 1} onClick={goNext}>{w.next}</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
