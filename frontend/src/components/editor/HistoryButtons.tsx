import { Redo2, Undo2 } from 'lucide-react'
import type { EditorController } from './useEditor'

/** 실행 취소와 다시 실행. 넓은 화면은 위쪽 줄에, 휴대폰은 캔버스 도구 줄에 둔다. */
export default function HistoryButtons({ editor, className }: { editor: EditorController; className: string }) {
  const { e, past, future, undo, redo } = editor
  return (
    <div className={`ed-history ${className}`}>
      <button type="button" className="ed-icon" onClick={undo} disabled={past.length === 0} aria-label={e.undo} title={`${e.undo} (⌘/Ctrl+Z)`}><Undo2 aria-hidden="true" /></button>
      <button type="button" className="ed-icon" onClick={redo} disabled={future.length === 0} aria-label={e.redo} title={`${e.redo} (⌘/Ctrl+Shift+Z)`}><Redo2 aria-hidden="true" /></button>
    </div>
  )
}
