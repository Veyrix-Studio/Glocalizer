import { Check, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import Button from '../Button'
import type { EditorController } from './useEditor'

export default function EditorFrames({ editor }: { editor: EditorController }) {
  const {
    items,
    currentIdx,
    doneIds,
    e,
    w,
    selectItem,
    goNext,
    goPrev,
    deleteItem,
  } = editor

  return (
    <aside className="studio-editor-frames flex flex-col border-b border-line xl:border-b-0 xl:border-r">
      <p className="px-4 pb-2 pt-3 text-xs font-bold text-sub xl:pt-4">
        {e.emojiLabel} {items.length}{e.countUnit} · {e.doneLabel} {doneIds.length}{e.countUnit}
      </p>
      <div className="flex gap-1.5 overflow-x-auto px-2 pb-2 xl:flex-1 xl:flex-col xl:overflow-x-visible xl:overflow-y-auto xl:pb-0">
        {items.map((item, idx) => {
          const active = idx === currentIdx
          const done = doneIds.includes(item.id)
          return (
            <div
              key={item.id}
              role="button"
              aria-label={item.name}
              aria-pressed={active}
              tabIndex={0}
              onClick={() => selectItem(idx)}
              onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); selectItem(idx) } }}
              className={`group flex w-48 shrink-0 cursor-pointer items-center gap-3 rounded-panel border-2 px-3 py-2.5 text-left transition-colors xl:mb-1.5 xl:w-auto xl:shrink ${
                active ? 'border-brand bg-card' : 'border-transparent hover:bg-surface'
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-mat text-xl">
                {item.url ? (
                  <img src={item.url} loading="lazy" decoding="async" alt="" className="h-full w-full object-contain" />
                ) : (
                  item.emoji
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span title={item.name}
                className="block truncate text-[13px] font-bold">
                  {item.name}
                </span>
                <span
                  className={`block truncate text-[12px] font-semibold ${
                    done ? 'text-brand-dark' : active ? 'text-warn' : 'text-sub'
                  }`}
                >
                  {item.analysis?.needsManualCleanup ? w.cleanupAction : done ? e.statusDone : active ? e.statusEditing : e.statusWait}
                </span>
              </span>
              {done && (
                <Check className="h-4 w-4 shrink-0 text-brand-dark" strokeWidth={3} />
              )}
              <button
                type="button"
                onClick={event => {
                  event.stopPropagation()
                  deleteItem(idx)
                }}
                aria-label={`${item.name}: ${e.deleteEmoji}`}
                title={e.deleteEmoji}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-sub transition-colors hover:bg-hover hover:text-[#EF4444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
      {/* 이전 / 다음 (데스크톱) */}
      <div className="hidden gap-2 border-t border-line p-2.5 xl:flex">
        <Button
          variant="secondary"
          size="xs"
          onClick={goPrev}
          disabled={currentIdx === 0}
          className="flex-1 gap-1 whitespace-nowrap"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" /> {e.prev}
        </Button>
        <Button
          size="xs"
          onClick={goNext}
          disabled={currentIdx === items.length - 1}
          className="flex-1 gap-1 whitespace-nowrap"
        >
          {e.next} <ChevronRight className="h-4 w-4 shrink-0" />
        </Button>
      </div>
    </aside>
  )
}
