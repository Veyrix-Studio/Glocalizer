import type { EditorController } from './useEditor'

/** 이모티콘 뒤 바탕을 바꿔 보는 단추. 보기 전용이라 저장과 내보내기에는 쓰지 않는다. */
export default function PreviewBackgroundControl({ editor }: { editor: EditorController }) {
  const { previewBackground, setPreviewBackground, e } = editor
  return (
    <div className="grid grid-cols-3 gap-1">
      {([['transparent', e.previewBgTransparent], ['light', e.previewBgLight], ['dark', e.previewBgDark]] as const).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={previewBackground === value}
          onClick={() => setPreviewBackground(value)}
          className={`min-h-11 rounded-control text-sm font-bold transition-colors ${previewBackground === value ? 'bg-surface text-ink' : 'text-sub hover:bg-surface'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
