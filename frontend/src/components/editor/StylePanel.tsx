import Button from '../Button'
import StateNotice from '../StateNotice'
import { isTextHardToSeeInDarkMode } from '../../lib/darkModeCheck'
import { COLORS } from '../../data/demo'
import { OUTPUT_PRESETS } from '../../lib/exportImage'
import { ALIGN_X, ALIGN_Y } from './editorStyle'
import { PanelTitle, Toggle, ColorRow, RangeRow } from './controls'
import type { MobileTab } from './useEditor'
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
    setSelected,
    setCleanupSelected,
    mobileTab,
    cleanupToolsRef,
    manualCleanup,
    updateManualCleanup,
    updateManualRect,
    brushSize,
    clearBrushMask,
    outputPreset,
    setOutputPreset,
  } = editor

  /** 설정 패널 탭별 표시 */
  const tabClass = (tab: MobileTab) =>
    mobileTab === tab ? 'block' : 'hidden'

  return (
    <>
      <section className={tabClass('스타일')}>
        <PanelTitle>{e.darkCheckTitle}</PanelTitle>
        <p className="mt-1 break-keep text-xs leading-5 text-sub">{e.darkCheckHint}</p>
        <div className="mt-3"><PreviewBackgroundControl editor={editor} /></div>
        {isTextHardToSeeInDarkMode(style) && (
          <StateNotice className="mt-3">
            <p className="break-keep">{e.darkCheckWarning}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => update({ strokeOn: true, strokeColor: '#FFFFFF', strokeWidth: Math.max(style.strokeWidth, 2) })}>{e.darkCheckAddStroke}</Button>
          </StateNotice>
        )}
      </section>

      <section className={tabClass('스타일')}>
        <PanelTitle>{e.textColor}</PanelTitle>
        <div className="mt-3">
          <ColorRow
            value={style.color}
            pickColorTitle={e.pickColor}
            presets={COLORS}
            onBegin={beginGesture}
            onLive={c => live({ color: c })}
            onPick={c => update({ color: c })}
          />
        </div>
      </section>

      <section className={tabClass('스타일')}>
        <div className="flex items-center justify-between">
          <PanelTitle>{e.textBg}</PanelTitle>
          <Toggle
            label={e.textBg}
            on={style.backgroundOn}
            onToggle={() => update({ backgroundOn: !style.backgroundOn })}
          />
        </div>
        {style.backgroundOn && (
          <div className="mt-3 flex flex-col gap-3">
            <ColorRow
              value={style.backgroundColor}
              pickColorTitle={e.pickColor}
              presets={['#FFFFFF', '#191F28', '#22C55E', '#FDE047']}
              onBegin={beginGesture}
              onLive={c => live({ backgroundColor: c })}
              onPick={c => update({ backgroundColor: c })}
            />
            <RangeRow
              label={e.opacity}
              min={0}
              max={100}
              value={style.backgroundOpacity}
              suffix="%"
              onBegin={beginGesture}
              onLive={v => live({ backgroundOpacity: v })}
            />
            <RangeRow
              label={e.padding}
              min={0}
              max={24}
              value={style.backgroundPadding}
              suffix="px"
              onBegin={beginGesture}
              onLive={v => live({ backgroundPadding: v })}
            />
            <RangeRow
              label={e.corner}
              min={0}
              max={32}
              value={style.backgroundRadius}
              suffix="px"
              onBegin={beginGesture}
              onLive={v => live({ backgroundRadius: v })}
            />
          </div>
        )}
      </section>

      <section className={tabClass('스타일')}>
        <div className="flex items-center justify-between">
          <PanelTitle>{e.stroke}</PanelTitle>
          <Toggle
            label={e.stroke}
            on={style.strokeOn}
            onToggle={() => update({ strokeOn: !style.strokeOn })}
          />
        </div>
        {style.strokeOn && (
          <div className="mt-3 flex flex-col gap-3">
            <RangeRow
              label={e.weight}
              min={1}
              max={6}
              value={style.strokeWidth}
              suffix="px"
              onBegin={beginGesture}
              onLive={v => live({ strokeWidth: v })}
            />
            <ColorRow
              value={style.strokeColor}
              pickColorTitle={e.pickColor}
              presets={['#FFFFFF', '#191F28', '#22C55E']}
              onBegin={beginGesture}
              onLive={c => live({ strokeColor: c })}
              onPick={c => update({ strokeColor: c })}
            />
          </div>
        )}
      </section>

      <section className={tabClass('스타일')}>
        <div className="flex items-center justify-between">
          <PanelTitle>{e.shadow}</PanelTitle>
          <Toggle
            label={e.shadow}
            on={style.shadowOn}
            onToggle={() => update({ shadowOn: !style.shadowOn })}
          />
        </div>
        {style.shadowOn && (
          <div className="mt-3 flex flex-col gap-3">
            <ColorRow
              value={style.shadowColor}
              pickColorTitle={e.pickColor}
              presets={['#000000', '#191F28', '#22C55E']}
              onBegin={beginGesture}
              onLive={c => live({ shadowColor: c })}
              onPick={c => update({ shadowColor: c })}
            />
            <RangeRow
              label={e.blur}
              min={0}
              max={30}
              value={style.shadowBlur}
              suffix="px"
              onBegin={beginGesture}
              onLive={v => live({ shadowBlur: v })}
            />
            <RangeRow
              label={e.horizontal}
              min={-20}
              max={20}
              value={style.shadowX}
              suffix="px"
              onBegin={beginGesture}
              onLive={v => live({ shadowX: v })}
            />
            <RangeRow
              label={e.vertical}
              min={-20}
              max={20}
              value={style.shadowY}
              suffix="px"
              onBegin={beginGesture}
              onLive={v => live({ shadowY: v })}
            />
            {/* 투명도: 0% = 진한 그림자, 100% = 안 보임 (내부 opacity는 반전 저장) */}
            <RangeRow
              label={e.transparency}
              min={0}
              max={100}
              value={100 - style.shadowOpacity}
              suffix="%"
              onBegin={beginGesture}
              onLive={v => live({ shadowOpacity: 100 - v })}
            />
          </div>
        )}
      </section>

      <section className={tabClass('스타일')}>
        <PanelTitle>{e.align}</PanelTitle>
        {/* 가로 정렬 — 한 번 더 누르면 선택 해제 */}
        <div className="mt-3 flex items-center gap-2">
          <span className="w-8 shrink-0 text-xs font-semibold text-sub">{e.horizontal}</span>
          <div className="grid flex-1 grid-cols-3 gap-1.5">
            {(
              [
                ['left', e.alignLeft],
                ['center', e.alignCenter],
                ['right', e.alignRight],
              ] as const
            ).map(([key, label]) => {
              const active = style.alignH === key
              return (
                <button
                  key={key}
                  onClick={() =>
                    update(
                      active
                        ? { alignH: null }
                        : { alignH: key, x: ALIGN_X[key] },
                    )
                  }
                  className={`h-9 rounded-control border-2 text-xs font-bold transition-colors ${
                    active
                      ? 'border-brand bg-card text-ink'
                      : 'border-line bg-card text-sub hover:border-sub'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
        {/* 세로 정렬 */}
        <div className="mt-2 flex items-center gap-2">
          <span className="w-8 shrink-0 text-xs font-semibold text-sub">{e.vertical}</span>
          <div className="grid flex-1 grid-cols-3 gap-1.5">
            {(
              [
                ['top', e.alignTop],
                ['middle', e.alignCenter],
                ['bottom', e.alignBottom],
              ] as const
            ).map(([key, label]) => {
              const active = style.alignV === key
              return (
                <button
                  key={key}
                  onClick={() =>
                    update(
                      active
                        ? { alignV: null }
                        : { alignV: key, y: ALIGN_Y[key] },
                    )
                  }
                  className={`h-9 rounded-control border-2 text-xs font-bold transition-colors ${
                    active
                      ? 'border-brand bg-card text-ink'
                      : 'border-line bg-card text-sub hover:border-sub'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* 출력 규격 (OGQ 배포용) */}
      <section className={tabClass('스타일')}>
        <PanelTitle>{e.outputSpec}</PanelTitle>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(
            [
              ['default', e.outputDefault],
              ['ogq-main', e.outputOgqMain],
              ['ogq-sticker', e.outputOgqSticker],
              ['ogq-tab', e.outputOgqTab],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setOutputPreset(value)}
              aria-pressed={outputPreset === value}
              className={`flex h-14 flex-col items-center justify-center rounded-control border-2 text-sm font-bold transition-colors ${
                outputPreset === value
                  ? 'border-brand bg-card text-ink'
                  : 'border-line bg-card text-sub hover:border-sub'
              }`}
            >
              {label}
              <span className="text-[12px] font-semibold opacity-70">{OUTPUT_PRESETS[value].width}×{OUTPUT_PRESETS[value].height}</span>
            </button>
          ))}
        </div>
        {outputPreset !== 'default' && (
          <p className="mt-2 text-[12px] font-semibold leading-relaxed text-sub">
            {style.transparent ? e.outputOgqHint : e.outputOgqOpaqueWarn}
          </p>
        )}
      </section>

      {/* 원본 이미지 크기 */}
      {current.url && (
        <section className={tabClass('스타일')}>
          <PanelTitle>{e.imageSize}</PanelTitle>
          <div className="mt-3">
            <RangeRow
              label={e.size}
              min={50}
              max={150}
              value={style.imageScale}
              suffix="%"
              onBegin={beginGesture}
              onLive={v => live({ imageScale: v })}
            />
          </div>
        </section>
      )}

      <section className={tabClass('스타일')}>
        <PanelTitle>{e.background}</PanelTitle>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(
            [
              [true, e.bgTransparent],
              [false, e.bgWhite],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              onClick={() => update({ transparent: value })}
              className={`h-10 rounded-control border-2 text-sm font-bold transition-colors ${
                style.transparent === value
                  ? 'border-brand bg-card text-ink'
                  : 'border-line bg-card text-sub hover:border-sub'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section ref={cleanupToolsRef} className={tabClass('스타일')}>
        <div className="flex items-center justify-between">
          <PanelTitle>{e.eraseOriginal}</PanelTitle>
          <Toggle
            label={e.eraseOriginal}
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
          />
        </div>
        <p className="mt-2 text-xs font-semibold text-sub">
          {current.analysis?.needsManualCleanup
            ? current.analysis?.needsManualOcrReview
              ? e.hintManualOcr
              : e.eraseHintManual
            : e.eraseHintAuto}
        </p>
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
            className="mt-3 flex flex-col gap-3"
          >
            <div className="grid grid-cols-2 gap-2">
              {(['rect', 'brush'] as const).map(shape => (
                <button
                  key={shape}
                  onClick={() => {
                    updateManualCleanup({ shape })
                    if (shape === 'brush') setSelected(true)
                  }}
                  className={`h-10 rounded-control border-2 text-sm font-bold ${(manualCleanup.shape ?? 'rect') === shape ? 'border-brand bg-card text-ink' : 'border-line text-sub'}`}
                >
                  {shape === 'rect' ? e.eraseShapeRect : e.eraseShapeBrush}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['transparent', 'solid'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => updateManualCleanup({ mode })}
                  className={`h-10 rounded-control border-2 text-sm font-bold ${manualCleanup.mode === mode ? 'border-brand bg-card text-ink' : 'border-line text-sub'}`}
                >
                  {mode === 'transparent' ? e.eraseTransparent : e.eraseSolid}
                </button>
              ))}
            </div>
            {manualCleanup.mode === 'solid' && (
              <label className="flex items-center justify-between text-xs font-bold text-sub">
                {e.bgColor}
                <input type="color" value={manualCleanup.color ?? '#FFFFFF'} onChange={event => updateManualCleanup({ color: event.target.value })} />
              </label>
            )}
            {manualCleanup.shape === 'brush' ? (
              <>
                <RangeRow label={e.brushSize} min={2} max={40} value={Math.round(brushSize)} suffix="%" onBegin={beginGesture} onLive={value => updateManualCleanup({ brushSize: value })} />
                <Button
                  onClick={clearBrushMask} variant="outline" size="sm"
                >
                  {e.brushClear}
                </Button>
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
      </section>
    </>
  )
}
