import { Sparkles } from 'lucide-react'
import Button from '../Button'
import { FONT_NAMES, clampWeight, fontWeights } from '../../data/demo'
import { rememberFont, CUSTOM_WEIGHTS } from './editorStyle'
import { PanelTitle, RangeRow } from './controls'
import type { MobileTab } from './useEditor'
import type { EditorController } from './useEditor'

export default function FontPanel({ editor }: { editor: EditorController }) {
  const {
    activeLanguage,
    items,
    activeRegion,
    e,
    w,
    style,
    beginGesture,
    live,
    update,
    mobileTab,
    setAutoFitConfirmOpen,
    batchAutoFitUndo,
    applyAutoFit,
    undoAutoFitFrames,
    projectStatus,
  } = editor

  /** 설정 패널 탭별 표시 */
  const tabClass = (tab: MobileTab) =>
    mobileTab === tab ? 'block' : 'hidden'

  return (
    <>
      <section className={tabClass('폰트')}>
        <PanelTitle>{e.font}</PanelTitle>
        {/* AI 폰트 추천 — 원본 글씨체 기반 (API 연동 전 데모) */}
        {style.font !== activeRegion.recommendedFont && (
          <button
            onClick={() =>
              update({
                font: activeRegion.recommendedFont,
                weight: clampWeight(activeRegion.recommendedFont, style.weight),
              })
            }
            className="mt-3 flex w-full items-center gap-2 rounded-control border-2 border-dashed border-brand/40 bg-surface px-4 py-2.5 text-left transition-colors hover:border-sub"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-ink" />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold text-sub">
                {e.fontAiRec}
              </span>
              <span
                className="block truncate text-[15px] font-bold text-ink"
                style={{ fontFamily: `'${activeRegion.recommendedFont}', sans-serif` }}
              >
                {activeRegion.recommendedFont}
              </span>
            </span>
            <span className="shrink-0 rounded-lg bg-action px-2.5 py-1 text-xs font-bold text-on-action">
              {e.apply}
            </span>
          </button>
        )}
        <select
          aria-label={e.tabFont}
          value={style.font}
          onChange={e => {
            rememberFont(e.target.value)
            update({
              font: e.target.value,
              weight: clampWeight(e.target.value, style.weight),
            })
          }}
          className="mt-3 h-11 w-full rounded-control border-2 border-line bg-card px-3 text-[15px] font-semibold outline-none focus:border-ink"
        >
          {FONT_NAMES.map(f => (
            <option key={f} value={f} style={{ fontFamily: `'${f}', sans-serif` }}>
              {f}
              {f === activeRegion.recommendedFont ? ` ${e.recSuffix}` : ''}
            </option>
          ))}
        </select>
      </section>

      <section className={tabClass('폰트')}>
        <PanelTitle>{e.weight}</PanelTitle>
        {(() => {
          const nativeWeights = fontWeights(style.font)
          // 폰트가 다중 굵기를 지원하면 그 값을, 단일 굵기면 표준 굵기(합성 볼드)를 노출해
          // 어떤 폰트든 사용자가 굵기를 조절할 수 있게 한다.
          const weights = nativeWeights.length > 1 ? nativeWeights : CUSTOM_WEIGHTS
          const cols = weights.length === 2 ? 'grid-cols-2' : 'grid-cols-4'
          return (
            <div className={`mt-3 grid gap-1.5 ${cols}`}>
              {weights.map(w => (
                <button
                  key={w.value}
                  onClick={() => update({ weight: w.value })}
                  className={`h-9 rounded-control border-2 text-xs font-bold transition-colors ${
                    style.weight === w.value
                      ? 'border-brand bg-card text-ink'
                      : 'border-line bg-card text-sub hover:border-sub'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          )
        })()}
      </section>

      <section className={tabClass('폰트')}>
        <PanelTitle>{e.sizeRotation}</PanelTitle>
        <div className="mt-3 flex flex-col gap-3">
          <RangeRow
            label={e.size}
            min={10}
            max={96}
            value={style.size}
            suffix="px"
            onBegin={beginGesture}
            onLive={v => live({ size: v })}
          />
          <RangeRow
            label={e.rotation}
            min={-180}
            max={180}
            value={style.rotation}
            suffix="°"
            onBegin={beginGesture}
            onLive={v => live({ rotation: v })}
          />
        </div>
        <div className="mt-3 flex flex-col gap-2">
          <Button type="button" onClick={applyAutoFit} disabled={!activeRegion.normalizedBox} variant="outline" size="sm">{e.autoFit}</Button>
          {items.length > 1 && (
            <>
              <button type="button" onClick={() => setAutoFitConfirmOpen(true)} className="min-h-11 text-xs font-bold text-ink underline">{e.autoFitAll}</button>
              {batchAutoFitUndo?.language === activeLanguage.code && batchAutoFitUndo.project === projectStatus?.projectId && (
                <button type="button" onClick={undoAutoFitFrames} className="min-h-11 text-xs font-bold text-ink underline">{w.undoAll}</button>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
