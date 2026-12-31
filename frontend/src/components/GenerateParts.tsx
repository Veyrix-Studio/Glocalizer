import { AlertTriangle, Check, ChevronDown, ImageUp, Loader2, Plus } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import type { generationCopy } from '../i18n/generation'
import { CAPTION_ANCHOR_X, CAPTION_ANCHOR_Y, CAPTION_HORIZONTALS, CAPTION_SIZES, CAPTION_VERTICALS, projectDisplayName, latestCompletedImages, thumbnailImage, type CaptionStyle, type GenerationImage, type GenerationProject, type StickerPlanItem } from '../lib/generationApi'
import Button from './Button'
import StickerThumbnail from './StickerThumbnail'

type Copy = ReturnType<typeof generationCopy>
const ACCEPT = 'image/png,image/jpeg,image/webp'

/** 아래에 붙는 버튼 줄. 왼쪽에는 안내나 지금 못 누르는 까닭을 쓴다. */
export function StageActions({ hint, children }: { hint: ReactNode; children: ReactNode }) {
  return <div className="make-actions"><p role="status">{hint}</p><div>{children}</div></div>
}

/** 참고 이미지 한 장을 올리는 자리 */
export function ReferenceDrop({ t, reference, uploading, onFiles, onRemove }: { t: Copy; reference?: string; uploading: boolean; onFiles: (files: FileList | null) => void; onRemove: () => void }) {
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const choose = () => input.current?.click()
  return (
    <div
      className="make-drop gen-drop"
      data-dragging={dragging}
      data-filled={reference ? true : undefined}
      onClick={choose}
      onDragOver={event => { event.preventDefault(); setDragging(true) }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
      onDrop={event => { event.preventDefault(); setDragging(false); onFiles(event.dataTransfer.files) }}
    >
      {reference
        ? <span className="make-mat"><img src={reference} alt={t.attach} /></span>
        : <>
          {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImageUp aria-hidden="true" />}
          <p><b><span className="make-mouse">{t.dropTitle}</span><span className="make-touch">{t.dropTouch}</span></b><small>{t.dropHelp}</small></p>
        </>}
      <div className="make-drop-actions" onClick={event => event.stopPropagation()}>
        <Button variant="outline" disabled={uploading} onClick={choose}>{reference ? t.replaceImage : t.fileSelect}</Button>
        {reference && <Button variant="outline" onClick={onRemove}>{t.remove}</Button>}
      </div>
      <input ref={input} type="file" accept={ACCEPT} className="hidden" onClick={event => event.stopPropagation()} onChange={event => { onFiles(event.target.files); event.target.value = '' }} />
    </div>
  )
}

/** 여러 개 가운데 고르는 칩 묶음 */
export function ChipGroup<T extends string>({ t, title, values, isSelected, onToggle }: { t: Copy; title: string; values: readonly T[]; isSelected: (value: T) => boolean; onToggle: (value: T) => void }) {
  return (
    <fieldset className="gen-chips">
      <legend className="make-label">{title}<small>{t.optional}</small></legend>
      <div className="make-chips">
        {values.map(value => <button key={value} type="button" className="make-chip" aria-pressed={isSelected(value)} onClick={() => onToggle(value)}>{t[value as keyof Copy]}</button>)}
      </div>
    </fieldset>
  )
}

export interface BatchRow { prompt: string; reference?: string }

/** 캐릭터 여러 개를 한꺼번에 적는 칸 */
export function BatchForm({ t, rows, uploading, onChange, onAttach }: { t: Copy; rows: BatchRow[]; uploading: boolean; onChange: (update: (rows: BatchRow[]) => BatchRow[]) => void; onAttach: (files: FileList | null, onDone: (dataUrl: string) => void) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const target = useRef(0)
  const patch = (index: number, value: Partial<BatchRow>) => onChange(previous => previous.map((row, current) => current === index ? { ...row, ...value } : row))
  return (
    <div className="gen-batch">
      <ol>
        {rows.map((row, index) => (
          <li key={index}>
            <div className="make-section-head">
              <label htmlFor={`batch-prompt-${index}`} className="make-label">{t.batchCharacter.replace('{n}', String(index + 1))}</label>
              {rows.length > 1 && <button type="button" className="make-text-button is-danger" aria-label={`${t.batchCharacter.replace('{n}', String(index + 1))} ${t.removeCharacter}`} onClick={() => onChange(previous => previous.filter((_, current) => current !== index))}>{t.removeCharacter}</button>}
            </div>
            <textarea id={`batch-prompt-${index}`} className="ui-input" rows={3} value={row.prompt} maxLength={700} placeholder={t.placeholder} onChange={event => patch(index, { prompt: event.target.value })} />
            <div className="gen-batch-reference">
              {row.reference
                ? <><span className="make-mat"><img src={row.reference} alt={t.attach} /></span><Button variant="outline" size="sm" onClick={() => patch(index, { reference: undefined })}>{t.remove}</Button></>
                : <Button variant="outline" size="sm" disabled={uploading} onClick={() => { target.current = index; input.current?.click() }}><ImageUp size={18} aria-hidden="true" />{t.attach}</Button>}
            </div>
          </li>
        ))}
      </ol>
      <Button variant="outline" onClick={() => onChange(previous => [...previous, { prompt: '' }])}><Plus size={18} aria-hidden="true" />{t.addCharacter}</Button>
      <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={event => { const index = target.current; onAttach(event.target.files, dataUrl => patch(index, { reference: dataUrl })); event.target.value = '' }} />
    </div>
  )
}

/** 고른 이미지를 크게 보여준다. 문구 위치는 내려받는 PNG(740×640)와 같은 비율로 계산하므로 안쪽 상자의 비율을 바꾸지 않는다. */
export function GenerationCanvas({ t, label, waiting, image, latest, caption, captionStyle }: { t: Copy; label: string; waiting: boolean; image?: GenerationImage; latest?: GenerationImage; caption: string; captionStyle: CaptionStyle }) {
  const pending = waiting || latest?.status === 'queued' || latest?.status === 'running'
  const [vertical, horizontal] = captionStyle.anchor.split('-')
  const shift = horizontal === 'center' ? '-50%' : horizontal === 'right' ? '-100%' : '0'
  return (
    <>
      <div className="make-mat gen-canvas">
        <div className="gen-art" data-art>
          {pending
            ? <p role="status" className="gen-canvas-note"><Loader2 className="animate-spin" aria-hidden="true" />{latest?.status === 'queued' ? t.queued : t.aiWorking}</p>
            : image?.url ? <img src={image.url} alt={label} decoding="async" />
              : <p className="gen-canvas-note" data-failed={latest?.status === 'failed' || undefined}>{latest?.status === 'failed' ? <><AlertTriangle aria-hidden="true" />{t.failed}</> : t.missing}</p>}
          {caption && image && !pending && (
            <span
              className="absolute artwork-text artwork-caption whitespace-nowrap [paint-order:stroke]"
              style={{ left: `${(CAPTION_ANCHOR_X[horizontal] ?? 370) / 740 * 100}%`, top: `${(CAPTION_ANCHOR_Y[vertical] ?? 56) / 640 * 100}%`, transform: `translate(${shift}, -100%)`, fontSize: `${captionStyle.size / 740 * 100}cqw`, color: captionStyle.color, WebkitTextStroke: `${captionStyle.size / 740 * 100 * 0.15}cqw ${captionStyle.stroke}` }}
            >{caption}</span>
          )}
        </div>
      </div>
      {latest?.error && <p role="alert" className="gen-error">{latest.error}</p>}
    </>
  )
}

/** 만드는 이미지 전체. 상태는 그림 아래 글자로도 알린다. */
export function SlotGrid({ t, project, slots, current, completed, pending, onSelect }: { t: Copy; project: GenerationProject; slots: number[]; current: number; completed: GenerationImage[]; pending: Set<number>; onSelect: (slot: number) => void }) {
  return (
    <ul className="gen-slots">
      {slots.map(slot => {
        const done = completed.find(item => item.slot === slot)
        const newest = project.images.filter(item => item.slot === slot).at(-1)
        const status = newest && newest.status !== 'completed' ? newest.status : undefined
        return (
          <li key={slot}>
            <button type="button" aria-pressed={current === slot} data-status={status} onClick={() => onSelect(slot)}>
              <span className="make-mat" data-art>
                {done && !pending.has(slot) ? <StickerThumbnail image={done} />
                  : status === 'running' ? <Loader2 className="animate-spin" aria-hidden="true" />
                    : status === 'failed' ? <AlertTriangle aria-hidden="true" /> : null}
              </span>
              <small><span className={status || slot === 0 ? 'sr-only' : undefined}>{slot + 1}</span>{status ? t[status] : slot === 0 ? t.baseShort : null}</small>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** 고른 이미지의 문구와 모양 */
export function CaptionPanel({ t, caption, captionStyle, status, locked, submitting, onCaption, onStyle, onReset, onSave, onDownload }: {
  t: Copy
  caption: string
  captionStyle: CaptionStyle
  status: 'idle' | 'pending' | 'saving' | 'saved' | 'error'
  locked: boolean
  submitting: boolean
  onCaption: (caption: string) => void
  onStyle: (patch: Partial<CaptionStyle>) => void
  onReset: () => void
  onSave: () => void
  onDownload: () => void
}) {
  const statusText = { idle: '', pending: t.captionSavePending, saving: t.captionSaving, saved: t.saved, error: t.captionSaveFailed }[status]
  return (
    <section className="gen-caption">
      <label className="make-label" htmlFor="sticker-caption">{t.captionField}<small>{t.captionLimit}</small></label>
      <input id="sticker-caption" className="ui-input" maxLength={16} value={caption} disabled={locked} onChange={event => onCaption(event.target.value)} />
      {locked ? <p className="make-hint">{t.captionLocked}</p> : <p role="status" className="make-hint" data-error={status === 'error' || undefined}>{statusText || t.captionHint}</p>}
      {!locked && (
        <details className="make-fold">
          <summary>{t.captionStyleTitle}<ChevronDown aria-hidden="true" /></summary>
          <div>
            <p className="make-hint">{t.captionAutoNote}</p>
            <div className="gen-style">
              <div role="group" aria-label={t.captionPosition}>
                <p>{t.captionPosition}</p>
                <div className="gen-anchors">
                  {CAPTION_VERTICALS.flatMap(vertical => CAPTION_HORIZONTALS.map(horizontal => {
                    const value = `${vertical}-${horizontal}`
                    return <button key={value} type="button" aria-label={`${t[vertical]} ${t[horizontal]}`} aria-pressed={captionStyle.anchor === value} onClick={() => onStyle({ anchor: value })} />
                  }))}
                </div>
              </div>
              <div role="group" aria-label={t.captionSize}>
                <p>{t.captionSize}</p>
                <div className="gen-sizes">
                  {CAPTION_SIZES.map(size => <button key={size} type="button" className="make-chip" aria-label={String(size)} aria-pressed={captionStyle.size === size} onClick={() => onStyle({ size })} style={{ fontSize: `${Math.round(size / 3)}px` }}>가</button>)}
                </div>
              </div>
              <label>{t.captionColor}<input type="color" value={captionStyle.color} onChange={event => onStyle({ color: event.target.value })} /></label>
              <label>{t.captionOutline}<input type="color" value={captionStyle.stroke} onChange={event => onStyle({ stroke: event.target.value })} /></label>
            </div>
            <button type="button" className="make-text-button" disabled={submitting} onClick={onReset}>{t.captionReset}</button>
          </div>
        </details>
      )}
      <div className="gen-buttons">
        {!locked && <Button variant="outline" disabled={submitting} onClick={onSave}>{t.save}</Button>}
        <Button variant="outline" disabled={submitting} onClick={onDownload}>{t.download}</Button>
      </div>
    </section>
  )
}

/** 몇 장을, 어떤 표정과 문구로 만들지 고르는 표 */
export function PlanEditor({ t, plan, selected, count, completed, pending, busy, onCount, onToggle, onEdit, onSave }: {
  t: Copy
  plan: StickerPlanItem[]
  selected: number[]
  count: number
  completed: Set<number>
  pending: Set<number>
  busy: boolean
  onCount: (count: number) => void
  onToggle: (slot: number, checked: boolean) => void
  onEdit: (index: number, patch: Partial<StickerPlanItem>) => void
  onSave: () => void
}) {
  const required = count - 1
  return (
    <div className="gen-plan">
      <div className="gen-plan-count">
        <p className="make-label" id="plan-count">{t.selectionTitle}</p>
        <div role="group" aria-labelledby="plan-count" className="make-segment">
          {([8, 12, 24] as const).map(value => <button key={value} type="button" aria-pressed={count === value} disabled={busy || completed.size > value} onClick={() => onCount(value)}>{value}</button>)}
        </div>
      </div>
      <p className="make-hint">{t.selectionHint}</p>
      <ul className="generation-plan-list">
        <li aria-hidden="true"><span /><span>{t.expressions}</span><span>{t.captionField}</span></li>
        {plan.map((item, index) => {
          const checked = selected.includes(item.slot)
          return (
            <li key={item.slot} data-off={!checked || undefined}>
              <label>
                <input type="checkbox" aria-label={`${item.slot + 1} ${item.pose}`.trim()} checked={checked} disabled={completed.has(item.slot) || pending.has(item.slot) || busy || (!checked && selected.length >= required)} onChange={event => onToggle(item.slot, event.target.checked)} />
                <span>{item.slot + 1}</span>
                {completed.has(item.slot) && <Check aria-label={t.statusCompleted} />}
              </label>
              <input className="ui-input" aria-label={`${t.expressions} ${item.slot + 1}`} placeholder={t.expressions} value={item.pose} disabled={completed.has(item.slot)} maxLength={500} onChange={event => onEdit(index, { pose: event.target.value })} />
              <input className="ui-input" aria-label={`${t.caption} ${item.slot + 1}`} placeholder={t.captionField} value={item.caption} disabled={completed.has(item.slot)} maxLength={16} onChange={event => onEdit(index, { caption: event.target.value })} />
            </li>
          )
        })}
      </ul>
      <Button variant="outline" disabled={busy || selected.length !== required || plan.some(item => !item.pose.trim())} onClick={onSave}>{t.savePlan}</Button>
    </div>
  )
}

/** 지금까지 만든 생성 작업 */
export function GenerationHistory({ t, projects, currentId, onOpen }: { t: Copy; projects: GenerationProject[]; currentId?: string; onOpen: (id: string) => void }) {
  if (!projects.length) return null
  return (
    <section className="gen-history">
      <h2>{t.history}</h2>
      <ul>
        {projects.map(item => {
          const thumbnail = thumbnailImage(item)
          const count = latestCompletedImages(item).length
          const done = (item.status ?? (count === 24 ? 'completed' : 'active')) === 'completed'
          return (
            <li key={item.id}>
              <button type="button" aria-current={item.id === currentId || undefined} onClick={() => onOpen(item.id)}>
                <span className="make-mat" data-art>{thumbnail?.url ? <StickerThumbnail image={thumbnail} /> : null}</span>
                <span>
                  <b>{projectDisplayName(item)}</b>
                  <small data-done={done || undefined}>{done && <Check aria-hidden="true" />}<span>{done ? t.statusCompleted : t.statusActive}, {count}/{(item.selected_slots?.length ?? 23) + 1}</span></small>
                  <small>{item.day}</small>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function GenerationSkeleton({ label }: { label: string }) {
  return <div role="status" aria-busy="true" className="gen-skeleton"><span className="sr-only">{label}</span><div className="make-mat gen-canvas" aria-hidden="true" /><div aria-hidden="true"><i /><i /><i /></div></div>
}
