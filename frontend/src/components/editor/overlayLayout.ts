import type { TextOverlay } from '../../lib/exportImage'
import { EDITOR_PREVIEW_SIZE, isTextOverflowingOriginalArea, resolveText } from '../../lib/style'
import { createCanvasMeasurer, wrapTextToWidth } from '../../lib/textWrap'

/** 캔버스에 놓을 글자의 줄바꿈과, 원래 문구 자리에서 많이 벗어났는지를 함께 계산한다. */
export function overlayLayout(overlay: TextOverlay): { text: string; overflows: boolean } {
  // 번역문이 원문보다 길어져도 캐릭터 쪽으로 가로로 삐져나가지 않도록, 원본
  // 박스 너비(에디터 기준 340px 좌표계 — styleFromNormalizedBox와 동일한 단위)를
  // 넘기 전에 줄바꿈한다. 실제 다운로드(exportImage.ts)와 같은 결과를 보여주려고
  // 같은 wrapTextToWidth를 쓴다.
  const measure = createCanvasMeasurer(`${overlay.style.weight} ${overlay.style.size}px '${overlay.style.font}', sans-serif`)
  const maxLineWidth = overlay.normalizedBox ? overlay.normalizedBox.width * EDITOR_PREVIEW_SIZE : Infinity
  const text = wrapTextToWidth(resolveText(overlay.style, overlay.suggestions), measure, maxLineWidth)
  if (!overlay.normalizedBox) return { text, overflows: false }

  // 캐릭터 윤곽 데이터가 없어서, 원래 캡션이 있던 자리를 안전 영역 근사치로 쓴다
  // (자세한 이유는 lib/style.ts의 isTextOverflowingOriginalArea 주석 참고).
  const lines = text.split('\n')
  return {
    text,
    overflows: isTextOverflowingOriginalArea(
      { x: overlay.style.x, y: overlay.style.y },
      { width: Math.max(0, ...lines.map(line => measure(line))), height: overlay.style.size * 1.15 * lines.length },
      overlay.normalizedBox,
    ),
  }
}
