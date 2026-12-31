import { AlertTriangle, Check, Copy, Layers, LoaderCircle, Plus, Undo2 } from 'lucide-react'
import { useId, useState } from 'react'
import Button from '../Button'
import JapaneseMeaning from '../JapaneseMeaning'
import StateNotice from '../StateNotice'
import { resolveText } from '../../lib/style'
import OverflowNotice from './OverflowNotice'
import type { EditorController } from './useEditor'

export default function TranslatePanel({ editor }: { editor: EditorController }) {
  const {
    activeLanguage,
    items,
    current,
    textRegions,
    activeRegion,
    e,
    w,
    style,
    beginGesture,
    live,
    update,
    batchUndo,
    ocrDraft,
    setOcrDraft,
    selectionMode,
    retryingRegionId,
    deletingRegionId,
    applyTextToFrames,
    undoFrameText,
    selectRegion,
    toggleAreaSelection,
    retryActiveTranslation,
    deleteRegion,
    usingCustom,
    detectedBox,
    needsManualOcrReview,
    busy,
    copyTranslatedText,
    projectStatus,
    refreshProject,
    reviseOcr,
  } = editor
  const id = useId()
  // 확인이 필요한 문구는 고치는 칸을 펼친 채로 보여 준다. 작가가 접거나 펼치면 그 문구에서는 그대로 따른다.
  const [fix, setFix] = useState<{ region: string; open: boolean } | null>(null)
  const fixOpen = fix?.region === activeRegion.id ? fix.open : needsManualOcrReview
  const retrying = retryingRegionId === activeRegion.id
  const deleting = deletingRegionId === activeRegion.id

  // 아직 못 고른 상태(AI 후보를 그대로 쓰는 중)와, 이미 대안을 골라 customText가
  // 된 상태(usingCustom=true) 둘 다에서 패널을 보여줘야 한다. 후자는
  // cultureRiskDecision에 원래 경고 사유·대안을 같이 저장해 둬서, suggestion
  // 인덱스를 다시 안 뒤져도 패널을 그대로 재구성할 수 있게 했다.
  const pending = !usingCustom ? activeRegion.suggestions[style.suggestion]?.cultureRisk : undefined
  const decision = style.cultureRiskDecision
  const resolved = usingCustom && decision && style.customText === decision.chosenText ? decision : undefined
  const reason = pending?.reason ?? resolved?.originalReason
  const alternatives = pending?.alternatives ?? resolved?.alternatives
  const chosenText = resolved?.chosenText
  const userNote = resolved?.userNote ?? ''

  return (
    <>
      <div className="ed-heading">
        <h2>{e.detectedCaptions}</h2>
        <button type="button" className="ed-link" aria-pressed={selectionMode === 'add'} onClick={() => toggleAreaSelection('add')}><Plus aria-hidden="true" />{e.addCaption}</button>
      </div>
      <div className="ed-captions">
        {textRegions.map(region => {
          const failed = region.translationStatus === 'failed', review = region.needsManualCleanup || region.needsManualOcrReview
          return (
            <button key={region.id} type="button" className="ed-chip" aria-pressed={activeRegion.id === region.id} title={region.korean} onClick={() => selectRegion(region.id)}>
              <span>{region.korean || e.enterTextTitle}</span>
              {(failed || review) && <small><AlertTriangle aria-hidden="true" />{failed ? e.translationNeeded : e.captionReview}</small>}
            </button>
          )
        })}
      </div>
      <div className="ed-caption-actions">
        <button type="button" className="ed-link" aria-expanded={fixOpen} aria-controls={`${id}-fix`} onClick={() => setFix({ region: activeRegion.id, open: !fixOpen })}>{e.ocrEditTitle}</button>
        {textRegions.length > 1 && (
          <button type="button" className="ed-link is-danger" disabled={deleting} aria-label={`${activeRegion.korean}: ${e.deleteCaption}`} onClick={() => deleteRegion(activeRegion.id)}>
            {deleting && <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{e.deleteCaption}</span>
          </button>
        )}
      </div>
      {fixOpen && (
        <div id={`${id}-fix`} className="ed-box">
          <label htmlFor={`${id}-ocr`}>{e.ocrLabel} {needsManualOcrReview && <span className="text-warn">{e.ocrNeedCheck}</span>}</label>
          <input id={`${id}-ocr`} className="ui-input" value={ocrDraft || activeRegion.korean} onChange={event => setOcrDraft(event.target.value)} />
          <p>{e.ocrEditHint}</p>
          <div className="ed-box-actions">
            <Button variant="outline" size="sm" onClick={() => { if (detectedBox) void reviseOcr(current.id, ocrDraft || activeRegion.korean, detectedBox, activeRegion.id).then(() => { setOcrDraft(''); refreshProject() }) }} disabled={!detectedBox || !(ocrDraft || activeRegion.korean).trim()}>{e.ocrResave}</Button>
            <Button variant="outline" size="sm" aria-pressed={selectionMode === 'reselect'} onClick={() => toggleAreaSelection('reselect')}>{e.reselectArea}</Button>
          </div>
        </div>
      )}

      {activeRegion.translationStatus === 'failed' && (
        <StateNotice error className="mt-4" action={
          <Button variant="outline" size="sm" onClick={() => void retryActiveTranslation()} disabled={retrying}>
            {retrying && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            <span>{retrying ? e.retryingTranslation : e.retryTranslation}</span>
          </Button>
        }>{e.translationMissing}</StateNotice>
      )}

      {activeRegion.suggestions.length > 0 && (
        <>
          <h2>{e.aiSuggest}</h2>
          <div className="ed-options">
            {activeRegion.suggestions.map((sug, i) => {
              const active = !usingCustom && style.suggestion === i
              return (
                <button key={sug.text} type="button" className="ed-option" aria-pressed={active} onClick={() => update({ suggestion: i, customText: '' })}>
                  <span>
                    <b>{sug.text}</b>
                    <small>{[sug.tone, sug.best && e.recSuffix].filter(Boolean).join(', ')}</small>
                    {sug.cultureRisk && <small className="is-warn"><AlertTriangle aria-hidden="true" />{e.cultureRiskBadge}</small>}
                  </span>
                  {active && <Check aria-hidden="true" />}
                </button>
              )
            })}
          </div>
          <p className="ed-help">{e.aiSuggestDisclosure}</p>
        </>
      )}
      {reason && alternatives && (
        <div className="ed-box">
          <p className="ed-box-title"><AlertTriangle aria-hidden="true" />{e.cultureRiskTitle}</p>
          <p>{reason}</p>
          <p id={`${id}-alt`} className="ed-label">{e.cultureRiskAlternatives}</p>
          <div className="ed-captions" role="group" aria-labelledby={`${id}-alt`}>
            {alternatives.map(alternative => (
              <button
                key={alternative}
                type="button"
                className="ed-chip"
                aria-pressed={chosenText === alternative}
                onClick={() => update({
                  customText: alternative,
                  cultureRiskDecision: { originalReason: reason, alternatives, chosenText: alternative, userNote },
                })}
              ><span>{alternative}</span></button>
            ))}
          </div>
          {chosenText && (
            <>
              <label htmlFor={`${id}-reason`}>{e.cultureRiskReasonLabel}</label>
              <input
                id={`${id}-reason`}
                type="text"
                className="ui-input"
                value={userNote}
                onChange={event => live({ cultureRiskDecision: { originalReason: reason, alternatives, chosenText, userNote: event.target.value } })}
                placeholder={e.cultureRiskReasonPlaceholder}
              />
            </>
          )}
        </div>
      )}
      {activeLanguage.code === 'ja' && <JapaneseMeaning key={`${current.id}:${activeRegion.id}`} fileId={current.id} regionId={activeRegion.id} text={resolveText(style, activeRegion.suggestions)} />}

      <div className="ed-heading">
        <h2><label htmlFor={`${id}-custom`}>{e.customTitle}</label></h2>
        {usingCustom && <span className="ed-now"><Check aria-hidden="true" />{e.customInUse}</span>}
      </div>
      <textarea
        id={`${id}-custom`}
        className="ui-input ed-custom"
        data-on={usingCustom || undefined}
        value={style.customText}
        onFocus={beginGesture}
        onChange={event => live({ customText: event.target.value })}
        placeholder={e.customPlaceholder}
        rows={2}
      />
      <OverflowNotice editor={editor} />

      <div className="ed-more">
        {items.length > 1 && (
          <>
            <button type="button" className="ed-link" disabled={!resolveText(style, activeRegion.suggestions).trim() || busy} onClick={applyTextToFrames}><Layers aria-hidden="true" />{w.applyAll}</button>
            <p className="ed-help">{w.applyHint}</p>
            {batchUndo?.language === activeLanguage.code && batchUndo.project === projectStatus?.projectId && <button type="button" className="ed-link" onClick={undoFrameText}><Undo2 aria-hidden="true" />{w.undoAll}</button>}
          </>
        )}
        <button type="button" className="ed-link" onClick={copyTranslatedText}><Copy aria-hidden="true" />{e.copyTextAll}</button>
      </div>
    </>
  )
}
