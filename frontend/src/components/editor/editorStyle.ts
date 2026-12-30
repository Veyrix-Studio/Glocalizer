import { FONT_NAMES, clampWeight, type DemoItem } from '../../data/demo'
import type { TextOverlay } from '../../lib/exportImage'
import { DEFAULT_STYLE, EDITOR_PREVIEW_SIZE, styleFromNormalizedBox, type NormalizedRect, type Style } from '../../lib/style'
import { autoFitText, layoutMetricFor } from '../../lib/autoFit'

/** 자동 크기 맞춤에 쓸 대표(best) 번역 문구 */
function bestSuggestionText(suggestions?: Array<{ text: string; best?: boolean }>): string {
  return suggestions?.find(s => s.best)?.text ?? suggestions?.[0]?.text ?? ''
}

const LAST_FONT_KEY = 'glocalizer:lastFont'

/** 직접 고른 폰트를 기억해, AI 추천이 없는 새 영역(직접 추가한 캡션 등)의 기본값으로 쓴다.
 *  AI가 이미 추천한 폰트는 건드리지 않는다 — 추천이 없을 때만 일반 기본값 대신 이걸 쓴다. */
export function rememberFont(font: string): void {
  try { localStorage.setItem(LAST_FONT_KEY, font) } catch { /* 저장소가 막힌 환경에서는 그냥 기억하지 않는다 */ }
}

function lastUsedFont(): string | undefined {
  try {
    const saved = localStorage.getItem(LAST_FONT_KEY)
    return saved && FONT_NAMES.includes(saved) ? saved : undefined
  } catch { return undefined }
}

/** 박스 안에 들어올 때까지 글자 크기를 줄이고, 넘침 측정값(layoutMetrics)을 같이 계산한다.
 *  size/layoutMetrics만 바꾸는 패치를 돌려준다 — 나머지 스타일(색상·굵기 등)은 그대로 둔다. */
export function computeAutoFit(style: Style, text: string, normalizedBox: NormalizedRect): { patch: Partial<Style>; fits: boolean } {
  const box = { widthPx: normalizedBox.width * EDITOR_PREVIEW_SIZE, heightPx: normalizedBox.height * EDITOR_PREVIEW_SIZE }
  const result = autoFitText(text, box, {
    fontSpecFor: size => `${style.weight} ${size}px '${style.font}', sans-serif`,
  })
  return { patch: { size: result.fontSizePx, layoutMetrics: layoutMetricFor(result, box) }, fits: result.fits }
}

/** 감지 box로 초기 스타일을 만들되, AI 추천 폰트·정렬·외곽선·그림자를 자동 적용
 *  (굵기는 폰트가 지원하는 값으로 보정). 전부 처음 스타일에만 적용되고, 저장된 스타일이
 *  있으면 이 함수는 호출되지 않아 사용자가 이미 고친 값을 덮어쓰지 않는다. */
export function initialStyleFor(
  box: NormalizedRect,
  textColor: { r: number; g: number; b: number } | null | undefined,
  suggestions?: Array<{ text: string; best?: boolean }>,
  recommendedFont?: string,
  recommendedAlignment?: 'left' | 'center' | 'right',
  strokeRecommended?: boolean,
  shadowRecommended?: boolean,
): Style {
  const base = styleFromNormalizedBox(box, textColor, bestSuggestionText(suggestions))
  const font = recommendedFont ?? lastUsedFont()
  const fontApplied = font ? { ...base, font, weight: clampWeight(font, base.weight) } : base
  return {
    ...fontApplied,
    ...(recommendedAlignment ? { alignH: recommendedAlignment, x: ALIGN_X[recommendedAlignment] } : {}),
    ...(strokeRecommended ? { strokeOn: true } : {}),
    ...(shadowRecommended ? { shadowOn: true } : {}),
  }
}

/** "자동 처리 결과" 비교 탭에 쓸, 저장된 사용자 수정 없이 AI 추천값만으로 계산한 pristine
 *  스타일. textOverlaysForItem과 같은 구조로 region을 순회하지만 savedStyles를 전혀 보지
 *  않는다 — 자동저장이 거의 즉시 savedStyles를 채우기 때문에, 그걸 보면 "자동"과 "수정"이
 *  항상 같아 보이게 된다. */
export function pristineOverlaysForItem(item: DemoItem): TextOverlay[] {
  const primaryRegionId = item.analysis?.regionId ?? null
  const regions = item.textRegions?.length
    ? item.textRegions
    : [{
        id: primaryRegionId ?? item.id,
        suggestions: item.suggestions,
        normalizedBox: item.analysis?.normalizedBox ?? null,
        textColor: item.analysis?.textColor ?? null,
        recommendedFont: item.recommendedFont,
        recommendedAlignment: item.recommendedAlignment,
        strokeRecommended: item.strokeRecommended,
        shadowRecommended: item.shadowRecommended,
      }]
  return regions.map(region => ({
    regionId: region.id,
    suggestions: region.suggestions,
    normalizedBox: region.normalizedBox,
    style: region.normalizedBox
      ? initialStyleFor(region.normalizedBox, region.textColor, region.suggestions, region.recommendedFont, region.recommendedAlignment, region.strokeRecommended, region.shadowRecommended)
      : DEFAULT_STYLE,
  }))
}

/** 자동 처리 결과 대비 사용자가 실제로 손댄 영역인지 — 글자·크기·위치·폰트만 비교한다
 *  (그림자·외곽선 같은 꾸밈 속성은 자동 추천이 적용된 것도 "변경"으로 보일 수 있어 뺐다). */
export function isRegionChanged(pristine: Style, current: Style): boolean {
  return pristine.customText !== current.customText
    || Math.round(pristine.size) !== Math.round(current.size)
    || Math.round(pristine.x) !== Math.round(current.x)
    || Math.round(pristine.y) !== Math.round(current.y)
    || pristine.font !== current.font
}

// 단일 굵기 폰트에도 사용자가 굵기를 커스텀할 수 있게 하는 표준 굵기(미지원 굵기는 브라우저 합성 볼드).
export const CUSTOM_WEIGHTS = [
  { label: 'Regular', value: 400 },
  { label: 'Medium', value: 500 },
  { label: 'Bold', value: 700 },
  { label: 'Black', value: 900 },
] as const

export const ALIGN_X = { left: -95, center: 0, right: 95 } as const
export const ALIGN_Y = { top: -105, middle: 0, bottom: 105 } as const
