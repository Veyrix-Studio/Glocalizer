import { Layers, Undo2 } from 'lucide-react'
import Button from '../Button'
import { FONT_NAMES, clampWeight, fontWeights } from '../../data/demo'
import { RangeRow, Segment } from './controls'
import { CUSTOM_WEIGHTS, rememberFont } from './editorStyle'
import OverflowNotice from './OverflowNotice'
import type { EditorController } from './useEditor'

export default function FontPanel({ editor }: { editor: EditorController }) {
  const { activeLanguage, items, activeRegion, e, w, style, beginGesture, live, update, setAutoFitConfirmOpen, batchAutoFitUndo, applyAutoFit, undoAutoFitFrames, projectStatus } = editor
  const recommended = activeRegion.recommendedFont
  const nativeWeights = fontWeights(style.font)
  // 폰트가 다중 굵기를 지원하면 그 값을, 단일 굵기면 표준 굵기(합성 볼드)를 노출해
  // 어떤 폰트든 사용자가 굵기를 조절할 수 있게 한다.
  const weights = nativeWeights.length > 1 ? nativeWeights : CUSTOM_WEIGHTS

  return (
    <>
      <h2>{e.font}</h2>
      {/* AI 폰트 추천 — 원본 글씨체 기반 (API 연동 전 데모) */}
      {style.font !== recommended && (
        <button type="button" className="ed-option ed-recommended" onClick={() => update({ font: recommended, weight: clampWeight(recommended, style.weight) })}>
          <span>
            <small>{e.fontAiRec}</small>
            <b style={{ fontFamily: `'${recommended}', sans-serif` }}>{recommended}</b>
          </span>
          <u>{e.apply}</u>
        </button>
      )}
      <select
        aria-label={e.tabFont}
        className="ui-input"
        value={style.font}
        onChange={event => {
          rememberFont(event.target.value)
          update({ font: event.target.value, weight: clampWeight(event.target.value, style.weight) })
        }}
      >
        {FONT_NAMES.map(f => (
          <option key={f} value={f} style={{ fontFamily: `'${f}', sans-serif` }}>
            {f}{f === recommended ? ` (${e.recSuffix})` : ''}
          </option>
        ))}
      </select>

      <div className="ed-group">
        <Segment stacked label={e.weight} value={style.weight} options={weights.map(weight => [weight.value, weight.label] as const)} onPick={weight => update({ weight })} />
        <RangeRow label={e.size} min={10} max={96} value={style.size} suffix="px" onBegin={beginGesture} onLive={v => live({ size: v })} />
        <RangeRow label={e.rotation} min={-180} max={180} value={style.rotation} suffix="°" onBegin={beginGesture} onLive={v => live({ rotation: v })} />
      </div>
      <OverflowNotice editor={editor} />

      <div className="ed-more">
        <Button onClick={applyAutoFit} disabled={!activeRegion.normalizedBox} variant="outline" size="sm" className="w-full">{e.autoFit}</Button>
        {items.length > 1 && (
          <>
            <button type="button" className="ed-link" onClick={() => setAutoFitConfirmOpen(true)}><Layers aria-hidden="true" />{e.autoFitAll}</button>
            {batchAutoFitUndo?.language === activeLanguage.code && batchAutoFitUndo.project === projectStatus?.projectId && (
              <button type="button" className="ed-link" onClick={undoAutoFitFrames}><Undo2 aria-hidden="true" />{w.undoAll}</button>
            )}
          </>
        )}
      </div>
    </>
  )
}
