import { RotateCcw } from 'lucide-react'
import Button from '../Button'
import StateNotice from '../StateNotice'
import { COLORS } from '../../data/demo'
import { isTextHardToSeeInDarkMode } from '../../lib/darkModeCheck'
import { ColorRow, Fold, RangeRow, Segment } from './controls'
import { ALIGN_X, ALIGN_Y } from './editorStyle'
import PreviewBackgroundControl from './PreviewBackgroundControl'
import type { EditorController } from './useEditor'

export default function StylePanel({ editor }: { editor: EditorController }) {
  const {
    current,
    e,
    style,
    beginGesture,
    live,
    update,
    resetStyle,
    setSelected,
    setCleanupSelected,
    cleanupToolsRef,
    manualCleanup,
    updateManualCleanup,
    updateManualRect,
    brushSize,
    clearBrushMask,
  } = editor

  return (
    <>
      <PreviewBackgroundControl editor={editor} />
      <p className="ed-help">{e.darkCheckHint}</p>
      {isTextHardToSeeInDarkMode(style) && (
        <StateNotice className="mt-3" action={<Button variant="outline" size="sm" onClick={() => update({ strokeOn: true, strokeColor: '#FFFFFF', strokeWidth: Math.max(style.strokeWidth, 2) })}>{e.darkCheckAddStroke}</Button>}>{e.darkCheckWarning}</StateNotice>
      )}

      <section className="ed-fold is-first">
        <h3>{e.textColor}</h3>
        <ColorRow label={e.textColor} value={style.color} pickColorTitle={e.pickColor} presets={COLORS} onBegin={beginGesture} onLive={c => live({ color: c })} onPick={c => update({ color: c })} />
      </section>

      <Fold title={e.textBg} on={style.backgroundOn} onToggle={() => update({ backgroundOn: !style.backgroundOn })}>
        <ColorRow label={e.textBg} value={style.backgroundColor} pickColorTitle={e.pickColor} presets={['#FFFFFF', '#191F28', '#22C55E', '#FDE047']} onBegin={beginGesture} onLive={c => live({ backgroundColor: c })} onPick={c => update({ backgroundColor: c })} />
        <RangeRow label={e.opacity} min={0} max={100} value={style.backgroundOpacity} suffix="%" onBegin={beginGesture} onLive={v => live({ backgroundOpacity: v })} />
        <RangeRow label={e.padding} min={0} max={24} value={style.backgroundPadding} suffix="px" onBegin={beginGesture} onLive={v => live({ backgroundPadding: v })} />
        <RangeRow label={e.corner} min={0} max={32} value={style.backgroundRadius} suffix="px" onBegin={beginGesture} onLive={v => live({ backgroundRadius: v })} />
      </Fold>

      <Fold title={e.stroke} on={style.strokeOn} onToggle={() => update({ strokeOn: !style.strokeOn })}>
        <RangeRow label={e.weight} min={1} max={6} value={style.strokeWidth} suffix="px" onBegin={beginGesture} onLive={v => live({ strokeWidth: v })} />
        <ColorRow label={e.stroke} value={style.strokeColor} pickColorTitle={e.pickColor} presets={['#FFFFFF', '#191F28', '#22C55E']} onBegin={beginGesture} onLive={c => live({ strokeColor: c })} onPick={c => update({ strokeColor: c })} />
      </Fold>

      <Fold title={e.shadow} on={style.shadowOn} onToggle={() => update({ shadowOn: !style.shadowOn })}>
        <ColorRow label={e.shadow} value={style.shadowColor} pickColorTitle={e.pickColor} presets={['#000000', '#191F28', '#22C55E']} onBegin={beginGesture} onLive={c => live({ shadowColor: c })} onPick={c => update({ shadowColor: c })} />
        <RangeRow label={e.blur} min={0} max={30} value={style.shadowBlur} suffix="px" onBegin={beginGesture} onLive={v => live({ shadowBlur: v })} />
        <RangeRow label={e.horizontal} min={-20} max={20} value={style.shadowX} suffix="px" onBegin={beginGesture} onLive={v => live({ shadowX: v })} />
        <RangeRow label={e.vertical} min={-20} max={20} value={style.shadowY} suffix="px" onBegin={beginGesture} onLive={v => live({ shadowY: v })} />
        {/* 투명도: 0% = 진한 그림자, 100% = 안 보임 (내부 opacity는 반전 저장) */}
        <RangeRow label={e.transparency} min={0} max={100} value={100 - style.shadowOpacity} suffix="%" onBegin={beginGesture} onLive={v => live({ shadowOpacity: 100 - v })} />
      </Fold>

      {/* 같은 정렬을 한 번 더 누르면 선택이 풀린다. */}
      <Fold title={e.align}>
        <Segment label={e.horizontal} value={style.alignH} options={[['left', e.alignLeft], ['center', e.alignCenter], ['right', e.alignRight]]} onPick={key => update(style.alignH === key ? { alignH: null } : { alignH: key, x: ALIGN_X[key] })} />
        <Segment label={e.vertical} value={style.alignV} options={[['top', e.alignTop], ['middle', e.alignCenter], ['bottom', e.alignBottom]]} onPick={key => update(style.alignV === key ? { alignV: null } : { alignV: key, y: ALIGN_Y[key] })} />
      </Fold>

      <Fold title={e.imageGroup}>
        {current.url && <RangeRow label={e.size} min={50} max={150} value={style.imageScale} suffix="%" onBegin={beginGesture} onLive={v => live({ imageScale: v })} />}
        <Segment label={e.background} value={style.transparent} options={[[true, e.bgTransparent], [false, e.bgWhite]]} onPick={transparent => update({ transparent })} />
      </Fold>

      <Fold
        sectionRef={cleanupToolsRef}
        title={e.eraseOriginal}
        on={Boolean(manualCleanup)}
        onToggle={() => {
          if (manualCleanup) {
            update({ manualCleanup: undefined })
            setCleanupSelected(false)
          } else {
            updateManualCleanup({})
            setSelected(false)
            setCleanupSelected(true)
          }
        }}
        hint={current.analysis?.needsManualCleanup
          ? current.analysis?.needsManualOcrReview
            ? e.hintManualOcr
            : e.eraseHintManual
          : e.eraseHintAuto}
      >
        {manualCleanup && (
          // 이 안의 컨트롤을 건드리면 지우기 영역을 선택 상태로 만들어 초록 테두리를 띄운다.
          // 단, 브러시 모드에서는 텍스트를 계속 드래그/크기조절할 수 있어야 하므로 텍스트
          // 선택을 강제로 해제하지 않는다(그 상태에서만 브러시 모드가 텍스트 pointer-events를
          // 살려두기 때문 — 해제해버리면 라벨이 다시 pointer-events-none이 되어 재선택이 막힘).
          <div
            onPointerDown={() => {
              if ((manualCleanup.shape ?? 'rect') !== 'brush') setSelected(false)
              setCleanupSelected(true)
            }}
          >
            <Segment stacked label={e.eraseTool} value={manualCleanup.shape ?? 'rect'} options={[['rect', e.eraseShapeRect], ['brush', e.eraseShapeBrush]]} onPick={shape => {
              updateManualCleanup({ shape })
              if (shape === 'brush') setSelected(true)
            }} />
            <Segment stacked label={e.eraseFill} value={manualCleanup.mode} options={[['transparent', e.eraseTransparent], ['solid', e.eraseSolid]]} onPick={mode => updateManualCleanup({ mode })} />
            {manualCleanup.mode === 'solid' && (
              <label className="ed-row ed-color-field">
                <span>{e.bgColor}</span>
                <input type="color" value={manualCleanup.color ?? '#FFFFFF'} onChange={event => updateManualCleanup({ color: event.target.value })} />
              </label>
            )}
            {manualCleanup.shape === 'brush' ? (
              <>
                <RangeRow label={e.brushSize} min={2} max={40} value={Math.round(brushSize)} suffix="%" onBegin={beginGesture} onLive={value => updateManualCleanup({ brushSize: value })} />
                <Button onClick={clearBrushMask} variant="outline" size="sm" className="mt-2 w-full">{e.brushClear}</Button>
              </>
            ) : (
              <>
                <RangeRow label={e.cornerRound} min={0} max={50} value={Math.round((manualCleanup.radius ?? 0) * 100)} suffix="%" onBegin={beginGesture} onLive={value => updateManualCleanup({ radius: value / 100 })} />
                <RangeRow label={e.posX} min={0} max={100} value={Math.round(manualCleanup.rect.x * 100)} suffix="%" onBegin={beginGesture} onLive={value => updateManualRect({ x: value / 100 })} />
                <RangeRow label={e.posY} min={0} max={100} value={Math.round(manualCleanup.rect.y * 100)} suffix="%" onBegin={beginGesture} onLive={value => updateManualRect({ y: value / 100 })} />
                <RangeRow label={e.sizeX} min={1} max={100} value={Math.round(manualCleanup.rect.width * 100)} suffix="%" onBegin={beginGesture} onLive={value => updateManualRect({ width: value / 100 })} />
                <RangeRow label={e.sizeY} min={1} max={100} value={Math.round(manualCleanup.rect.height * 100)} suffix="%" onBegin={beginGesture} onLive={value => updateManualRect({ height: value / 100 })} />
              </>
            )}
          </div>
        )}
      </Fold>

      <div className="ed-more is-ruled">
        <button type="button" className="ed-link" onClick={resetStyle}><RotateCcw aria-hidden="true" />{e.resetStyle}</button>
      </div>
    </>
  )
}
