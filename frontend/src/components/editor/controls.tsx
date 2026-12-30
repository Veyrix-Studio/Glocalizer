import { ChevronDown, Plus } from 'lucide-react'
import { useId, useState, type ReactNode, type Ref } from 'react'

export function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={on} onClick={onToggle} className="ed-switch"><i aria-hidden="true" /></button>
}

interface SegmentProps<T> {
  label: string
  options: ReadonlyArray<readonly [T, string]>
  value: T | null
  onPick: (value: T) => void
  /** 이름표를 위에 두고 칸을 끝까지 넓힌다. 칸이 많거나 글자가 길 때 쓴다. */
  stacked?: boolean
}

/** 둘에서 넷 중 하나를 바로 바꾸는 전환 단추 */
export function Segment<T extends string | number | boolean>({ label, options, value, onPick, stacked = false }: SegmentProps<T>) {
  const id = useId()
  return (
    <div className={`ed-row${stacked ? ' is-stacked' : ''}`}>
      <span id={id}>{label}</span>
      <div className="ed-segment" role="group" aria-labelledby={id}>
        {options.map(([key, text]) => <button key={String(key)} type="button" aria-pressed={value === key} onClick={() => onPick(key)}>{text}</button>)}
      </div>
    </div>
  )
}

/** 접었다 펴는 설정 묶음. onToggle을 주면 화살표 대신 스위치가 나오고, 켰을 때만 내용이 보인다. */
export function Fold({ title, on, onToggle, hint, children, sectionRef }: {
  title: string
  on?: boolean
  onToggle?: () => void
  hint?: ReactNode
  children: ReactNode
  sectionRef?: Ref<HTMLElement>
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const shown = onToggle ? Boolean(on) : open
  return (
    <section ref={sectionRef} className="ed-fold">
      {onToggle
        ? <header><h3>{title}</h3><Toggle label={title} on={Boolean(on)} onToggle={onToggle} /></header>
        : <h3><button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{title}<ChevronDown aria-hidden="true" /></button></h3>}
      {hint && <p className="ed-help">{hint}</p>}
      {shown && <div id={id} className="ed-fold-body">{children}</div>}
    </section>
  )
}

interface ColorRowProps {
  label: string
  value: string
  presets: string[]
  onBegin: () => void
  onLive: (color: string) => void
  onPick: (color: string) => void
  pickColorTitle: string
}

/** 미리 고른 색과 직접 고르기 */
export function ColorRow({ label, value, presets, onBegin, onLive, onPick, pickColorTitle }: ColorRowProps) {
  const isCustom = !presets.includes(value)
  return (
    <div className="ed-colors" role="group" aria-label={label}>
      {presets.map(c => (
        <button key={c} type="button" onClick={() => onPick(c)} aria-label={`${pickColorTitle} ${c}`} aria-pressed={value === c}>
          <i style={{ backgroundColor: c }} />
        </button>
      ))}
      <label title={pickColorTitle} onPointerDown={onBegin} data-on={isCustom || undefined}>
        <i style={isCustom ? { backgroundColor: value } : undefined}>{!isCustom && <Plus aria-hidden="true" />}</i>
        <input type="color" aria-label={`${label}: ${pickColorTitle}`} value={value} onChange={e => onLive(e.target.value)} />
      </label>
    </div>
  )
}

interface RangeRowProps {
  label: string
  min: number
  max: number
  value: number
  suffix?: string
  onBegin: () => void
  onLive: (v: number) => void
}

export function RangeRow({ label, min, max, value, suffix = '', onBegin, onLive }: RangeRowProps) {
  const clampValue = (v: number) => Math.max(min, Math.min(max, v))
  // 타이핑 중 임시 문자열 (포커스 아닐 땐 null → 슬라이더 값과 동기화)
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? String(value)
  return (
    <div className="ed-row ed-range">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={`${value}${suffix}`}
        min={min}
        max={max}
        value={value}
        onPointerDown={onBegin}
        onChange={e => onLive(Number(e.target.value))}
      />
      {/* 값 직접 입력 — 슬라이더로 못 맞추는 정확한 값을 타이핑 */}
      <label className="ed-number">
        <input
          type="number"
          aria-label={label}
          min={min}
          max={max}
          value={shown}
          onFocus={() => {
            onBegin()
            setDraft(String(value))
          }}
          onChange={e => {
            setDraft(e.target.value)
            const n = Number(e.target.value)
            if (e.target.value !== '' && e.target.value !== '-' && !Number.isNaN(n)) {
              onLive(clampValue(n))
            }
          }}
          onBlur={() => {
            const n = Number(draft)
            onLive(Number.isNaN(n) || draft === '' ? min : clampValue(n))
            setDraft(null)
          }}
        />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </label>
    </div>
  )
}
