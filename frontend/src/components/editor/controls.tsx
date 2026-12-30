import { useState } from 'react'

export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm font-extrabold">{children}</h3>
}

export function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      role="switch"
      aria-label={label}
      aria-checked={on}
      onClick={onToggle}
      className="flex h-11 w-11 items-center justify-center"
    >
      <span aria-hidden="true" className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${on ? 'justify-end bg-brand' : 'justify-start bg-line'}`}><span className="h-5 w-5 rounded-full bg-white" /></span>
    </button>
  )
}

interface ColorRowProps {
  value: string
  presets: string[]
  onBegin: () => void
  onLive: (color: string) => void
  onPick: (color: string) => void
  pickColorTitle: string
}

/** 프리셋 스와치 + 스펙트럼 커스텀 피커 */
export function ColorRow({ value, presets, onBegin, onLive, onPick, pickColorTitle }: ColorRowProps) {
  const isCustom = !presets.includes(value)
  return (
    <div className="flex flex-wrap gap-2">
      {presets.map(c => (
        <button
          key={c}
          onClick={() => onPick(c)}
          aria-label={`${pickColorTitle} ${c}`}
          aria-pressed={value === c}
          className={`h-11 w-11 rounded-full border-2 transition-shadow ${
            value === c
              ? 'border-brand shadow-[0_0_0_3px_rgba(34,197,94,0.25)]'
              : c.toUpperCase() === '#FFFFFF'
                ? 'border-line'
                : 'border-transparent'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}
      <label
        title={pickColorTitle}
        onPointerDown={onBegin}
        className={`relative h-11 w-11 cursor-pointer rounded-full border-2 ${
          isCustom
            ? 'border-brand shadow-[0_0_0_3px_rgba(34,197,94,0.25)]'
            : 'border-line'
        }`}
        style={{
          background:
            'conic-gradient(#ef4444, #f59e0b, #facc15, #22c55e, #3b82f6, #8b5cf6, #ef4444)',
        }}
      >
        {isCustom && (
          <span
            className="absolute inset-1 rounded-full border border-white"
            style={{ backgroundColor: value }}
          />
        )}
        <input
          type="color"
          aria-label={pickColorTitle}
          value={value}
          onChange={e => onLive(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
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
    <div className="flex items-center gap-3">
      <span className="w-12 shrink-0 text-xs font-semibold text-sub">{label}</span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={`${value}${suffix}`}
        min={min}
        max={max}
        value={value}
        onPointerDown={onBegin}
        onChange={e => onLive(Number(e.target.value))}
        className="accent-ink min-w-0 flex-1"
      />
      {/* 값 직접 입력 — 슬라이더로 못 맞추는 정확한 값을 타이핑 */}
      <div className="flex h-8 w-[62px] shrink-0 items-center rounded-lg border-2 border-line bg-card px-1.5 focus-within:border-ink">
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
          className="w-full min-w-0 bg-transparent text-right text-sm font-bold text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {suffix && (
          <span className="pl-0.5 text-xs font-bold text-ink">{suffix}</span>
        )}
      </div>
    </div>
  )
}
