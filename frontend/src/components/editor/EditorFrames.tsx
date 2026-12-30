import { AlertTriangle, Check, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { EditorController } from './useEditor'

export default function EditorFrames({ editor }: { editor: EditorController }) {
  const { items, currentIdx, current, doneIds, e, w, selectItem, deleteItem } = editor
  const listRef = useRef<HTMLDivElement>(null)
  const done = items.filter(item => doneIds.includes(item.id)).length

  // 이전·다음으로 옮겨도 고른 이모티콘이 목록에 보이게 한다. 페이지는 움직이지 않게 목록만 넘긴다.
  useEffect(() => {
    const list = listRef.current
    const frame = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!list || !frame) return
    const box = list.getBoundingClientRect(), item = frame.getBoundingClientRect()
    const past = (start: number, end: number, from: number, to: number) => start < from ? start - from : end > to ? end - to : 0
    const left = past(item.left - 48, item.right + 48, box.left, box.right), top = past(item.top - 48, item.bottom + 48, box.top, box.bottom)
    if (left || top) list.scrollBy({ left, top })
  }, [current.id])

  return (
    <aside className="ed-rail" aria-label={e.frames}>
      <div className="ed-rail-head">
        <p>{e.doneCount.replace('{n}', String(items.length)).replace('{d}', String(done))}</p>
        <span className="ui-progress" aria-hidden="true"><i style={{ width: `${done / items.length * 100}%` }} /></span>
      </div>
      <button type="button" className="ed-icon ed-delete" onClick={() => deleteItem(Math.min(currentIdx, items.length - 1))} aria-label={`${current.name}: ${e.deleteEmoji}`} title={e.deleteEmoji}><Trash2 aria-hidden="true" /></button>
      <div ref={listRef} className="ed-frames">
        {items.map((item, idx) => {
          const active = idx === currentIdx, finished = doneIds.includes(item.id), review = item.analysis?.needsManualCleanup
          const status = review ? w.cleanupAction : finished ? e.statusDone : active ? e.statusEditing : e.statusWait
          return (
            <button key={item.id} type="button" className="ed-frame" aria-pressed={active} aria-label={`${item.name}, ${status}`} title={`${item.name}, ${status}`} onClick={() => selectItem(idx)}>
              {item.url ? <img src={item.url} loading="lazy" decoding="async" alt="" /> : <span aria-hidden="true">{item.emoji}</span>}
              {review ? <i className="is-warn"><AlertTriangle aria-hidden="true" /></i> : finished && <i><Check aria-hidden="true" /></i>}
            </button>
          )
        })}
      </div>
    </aside>
  )
}
