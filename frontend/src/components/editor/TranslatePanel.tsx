import { AlertTriangle, Check, Copy, LoaderCircle, Trash2 } from 'lucide-react'
import Button from '../Button'
import JapaneseMeaning from '../JapaneseMeaning'
import { resolveText } from '../../lib/style'
import { PanelTitle } from './controls'
import type { MobileTab } from './useEditor'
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
    mobileTab,
    batchUndo,
    ocrDraft,
    setOcrDraft,
    retryingRegionId,
    deletingRegionId,
    applyTextToFrames,
    undoFrameText,
    selectRegion,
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

  /** 설정 패널 탭별 표시 */
  const tabClass = (tab: MobileTab) =>
    mobileTab === tab ? 'block' : 'hidden'

  return (
    <section className={tabClass('번역')}>
      <Button
        type="button"
        onClick={copyTranslatedText} variant="outline" size="sm" className="mb-4 w-full"
      >
        <Copy className="h-3.5 w-3.5" />
        {e.copyTextAll}
      </Button>
      {textRegions.length > 1 && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-extrabold text-ink">{e.detectedCaptions}</p>
          <div className="flex max-h-36 flex-col gap-1.5 overflow-y-auto">
            {textRegions.map((region, index) => (
              <div
                key={region.id}
                className={`flex min-h-10 items-center gap-1 rounded-control border pl-3 pr-1.5 py-1 transition-colors ${
                  activeRegion.id === region.id
                    ? 'border-brand bg-card text-ink ring-1 ring-inset ring-brand'
                    : 'border-line bg-card text-ink hover:border-sub'
                }`}
              >
                <button
                  onClick={() => selectRegion(region.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-bold"
                >
                  <span className="w-5 shrink-0 text-center text-[12px] text-sub">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{region.korean}</span>
                  {region.translationStatus === 'failed' && (
                    <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-[12px] text-danger">{e.translationNeeded}</span>
                  )}
                  {(region.needsManualCleanup || region.needsManualOcrReview) && (
                    <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-[12px] text-warn">{e.captionReview}</span>
                  )}
                </button>
                {textRegions.length > 1 && (
                  <button
                    onClick={() => deleteRegion(region.id)}
                    disabled={deletingRegionId === region.id}
                    aria-label={`${region.korean}: ${e.deleteCaption}`}
                    title={e.deleteCaption}
                    className="shrink-0 rounded-control p-1.5 text-sub hover:bg-hover hover:text-danger disabled:opacity-50"
                  >
                    {deletingRegionId === region.id
                      ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      : <Trash2 className="h-3.5 w-3.5" />}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={`mb-4 rounded-panel border p-3 ${needsManualOcrReview ? 'border-line bg-surface' : 'border-line bg-surface'}`}>
        <p className="text-xs font-extrabold">{e.ocrEditTitle} {needsManualOcrReview && <span className="text-warn">{e.ocrNeedCheck}</span>}</p>
        <p className="mt-1 text-[12px] text-sub">{e.ocrEditHint}</p>
        <input aria-label={e.detectedAreaTitle} value={ocrDraft || activeRegion.korean} onChange={event => setOcrDraft(event.target.value)} className="mt-2 h-9 w-full rounded-control border border-line bg-card px-2 text-sm font-semibold outline-none focus:border-ink" />
        <Button onClick={() => { if (detectedBox) void reviseOcr(current.id, ocrDraft || activeRegion.korean, detectedBox, activeRegion.id).then(() => { setOcrDraft(''); refreshProject() }) }} disabled={!detectedBox || !(ocrDraft || activeRegion.korean).trim()} size="sm" className="mt-2">{e.ocrResave}</Button>
      </div>
      <PanelTitle>{e.aiSuggest}</PanelTitle>
      <p className="mt-1 text-xs text-sub">{e.aiSuggestDisclosure}</p>
      {activeRegion.translationStatus === 'failed' && (
        <div className="mt-3 rounded-panel border border-line bg-surface p-3">
          <p className="text-xs font-semibold text-warn">{e.translationMissing}</p>
          <Button
            onClick={() => void retryActiveTranslation()}
            disabled={retryingRegionId === activeRegion.id} size="sm" className="mt-2"
          >
            {retryingRegionId === activeRegion.id && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
            {retryingRegionId === activeRegion.id ? e.retryingTranslation : e.retryTranslation}
          </Button>
        </div>
      )}
      <div className="mt-3 flex flex-col gap-2">
        {activeRegion.suggestions.map((sug, i) => {
          const active = !usingCustom && style.suggestion === i
          return (
            <button
              key={sug.text}
              onClick={() => update({ suggestion: i, customText: '' })}
              className={`flex items-center gap-2.5 rounded-control border-2 px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-brand bg-card'
                  : 'border-line bg-card hover:border-sub'
              }`}
            >
              <span className="flex-1">
                <span className="flex items-center gap-1.5">
                  {sug.best && (
                    <span className="rounded-md bg-action px-1.5 py-0.5 text-[12px] font-extrabold text-on-action">
                      BEST
                    </span>
                  )}
                  <span className="text-[12px] font-semibold text-sub">
                    {sug.tone}
                  </span>
                  {sug.cultureRisk && (
                    <span className="flex items-center gap-0.5 rounded-md bg-surface px-1.5 py-0.5 text-[12px] font-extrabold text-warn">
                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />{e.cultureRiskBadge}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[15px] font-bold">{sug.text}</span>
              </span>
              {active && (
                <Check className="h-4 w-4 shrink-0 text-brand-dark" strokeWidth={3} />
              )}
            </button>
          )
        })}
      </div>
      {(() => {
        // 아직 못 고른 상태(AI 후보를 그대로 쓰는 중)와, 이미 대안을 골라 customText가
        // 된 상태(usingCustom=true) 둘 다에서 패널을 보여줘야 한다. 후자는
        // cultureRiskDecision에 원래 경고 사유·대안을 같이 저장해 둬서, suggestion
        // 인덱스를 다시 안 뒤져도 패널을 그대로 재구성할 수 있게 했다.
        const pending = !usingCustom ? activeRegion.suggestions[style.suggestion]?.cultureRisk : undefined
        const decision = style.cultureRiskDecision
        const resolved = usingCustom && decision && style.customText === decision.chosenText ? decision : undefined
        const reason = pending?.reason ?? resolved?.originalReason
        const alternatives = pending?.alternatives ?? resolved?.alternatives
        if (!reason || !alternatives) return null
        const chosenText = resolved?.chosenText
        const userNote = resolved?.userNote ?? ''
        return (
          <div className="mt-3 rounded-panel border border-line bg-surface p-3">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-warn"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />{e.cultureRiskTitle}</p>
            <p className="mt-1 text-xs text-warn">{reason}</p>
            <p className="mt-3 text-[12px] font-bold text-warn">{e.cultureRiskAlternatives}</p>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {alternatives.map(alternative => (
                <button
                  key={alternative}
                  type="button"
                  onClick={() => update({
                    customText: alternative,
                    cultureRiskDecision: { originalReason: reason, alternatives, chosenText: alternative, userNote },
                  })}
                  className={`rounded-control border-2 px-3 py-2 text-left text-sm font-bold transition-colors ${
                    chosenText === alternative
                      ? 'border-brand bg-card'
                      : 'border-line bg-card hover:border-warn'
                  }`}
                >
                  {alternative}
                </button>
              ))}
            </div>
            {chosenText && (
              <>
                <label className="mt-3 block text-[12px] font-bold text-warn" htmlFor="culture-risk-reason">{e.cultureRiskReasonLabel}</label>
                <input
                  id="culture-risk-reason"
                  type="text"
                  value={userNote}
                  onChange={event => live({ cultureRiskDecision: { originalReason: reason, alternatives, chosenText, userNote: event.target.value } })}
                  placeholder={e.cultureRiskReasonPlaceholder}
                  className="mt-1 w-full rounded-control border-2 border-line bg-card px-3 py-2 text-sm outline-none focus:border-ink"
                />
              </>
            )}
          </div>
        )
      })()}
      {activeLanguage.code === 'ja' && <JapaneseMeaning key={`${current.id}:${activeRegion.id}`} fileId={current.id} regionId={activeRegion.id} text={resolveText(style, activeRegion.suggestions)} />}
      {/* 직접 입력 */}
      <p className="mt-4 text-[12px] font-semibold text-sub">
        {e.customHint}
      </p>
      <textarea
        aria-label={e.customHint}
        value={style.customText}
        onFocus={beginGesture}
        onChange={e => live({ customText: e.target.value })}
        placeholder={e.customPlaceholder}
        rows={3}
        className={`mt-2 min-h-20 w-full resize-y rounded-control border-2 px-3 py-2 text-[15px] font-semibold outline-none transition-colors ${
          usingCustom
            ? 'border-brand bg-card'
            : 'border-line bg-card focus:border-ink'
        }`}
      />
      {items.length > 1 && <div className="mt-3">
        <Button type="button" disabled={!resolveText(style, activeRegion.suggestions).trim() || busy} onClick={applyTextToFrames} variant="outline" size="sm" className="w-full">{w.applyAll}</Button>
        <p className="mt-2 text-xs text-sub">{w.applyHint}</p>
        {batchUndo?.language === activeLanguage.code && batchUndo.project === projectStatus?.projectId && <button type="button" onClick={undoFrameText} className="mt-2 min-h-11 text-sm font-bold text-ink underline">{w.undoAll}</button>}
      </div>}
    </section>
  )
}
