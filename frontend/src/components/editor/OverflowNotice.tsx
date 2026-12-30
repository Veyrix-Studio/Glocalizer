import { AlertTriangle } from 'lucide-react'
import { overlayLayout } from './overlayLayout'
import type { EditorController } from './useEditor'

/** 글자가 원래 자리에서 벗어났다는 안내. 캔버스의 표시는 마우스를 올려야 읽히므로 터치 화면을 위해 글로도 보여 준다. */
export default function OverflowNotice({ editor }: { editor: EditorController }) {
  const { canvasOverlays, activeRegion, e } = editor
  const overlay = canvasOverlays.find(candidate => candidate.regionId === activeRegion.id)
  if (!overlay || !overlayLayout(overlay).overflows) return null
  return <p className="ed-help is-warn"><AlertTriangle aria-hidden="true" />{e.hintTextOverflowsOriginalArea}</p>
}
