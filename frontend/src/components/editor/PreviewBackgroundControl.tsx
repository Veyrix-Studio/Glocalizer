import { Segment } from './controls'
import type { EditorController } from './useEditor'

/** 이모티콘 뒤 바탕을 바꿔 보는 단추. 보기 전용이라 저장과 내보내기에는 쓰지 않는다. */
export default function PreviewBackgroundControl({ editor }: { editor: EditorController }) {
  const { previewBackground, setPreviewBackground, e } = editor
  return <Segment stacked label={e.darkCheckTitle} value={previewBackground} options={[['transparent', e.previewBgTransparent], ['light', e.previewBgLight], ['dark', e.previewBgDark]]} onPick={setPreviewBackground} />
}
