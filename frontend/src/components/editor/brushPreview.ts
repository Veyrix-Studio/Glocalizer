/** 브러시 지우기 마스크 해상도(정사각형, px). 실제 이미지 크기·비율과 무관한 고정값. */
export const BRUSH_MASK_RESOLUTION = 512
/** 체커보드 타일 한 칸 크기(마스크 해상도 기준) — styles/ui.css의 .checkerboard(20px 타일)와
 *  거의 같은 비율로 보이도록 미리보기 캔버스 표시 크기(~340px) 대비로 잡았다. */
const CHECKERBOARD_TILE_SIZE = BRUSH_MASK_RESOLUTION / 16
let checkerboardTile: HTMLCanvasElement | null = null
export function getCheckerboardPattern(ctx: CanvasRenderingContext2D): CanvasPattern {
  if (!checkerboardTile) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = CHECKERBOARD_TILE_SIZE
    const tileCtx = tile.getContext('2d')!
    const half = CHECKERBOARD_TILE_SIZE / 2
    tileCtx.fillStyle = '#ffffff'
    tileCtx.fillRect(0, 0, CHECKERBOARD_TILE_SIZE, CHECKERBOARD_TILE_SIZE)
    tileCtx.fillStyle = '#e9ecef'
    tileCtx.fillRect(0, 0, half, half)
    tileCtx.fillRect(half, half, half, half)
    checkerboardTile = tile
  }
  return ctx.createPattern(checkerboardTile, 'repeat')!
}
/** 브러시로 칠한 영역을 실제 지우기 모드(투명/단색)와 같은 모양으로 화면에 즉시 보여준다 —
 *  사각형 도구가 이미 하는 것과 동일하게, "빨간 하이라이트"가 아니라 실제 결과를 그대로 미리 보여준다. */
export function paintBrushPreview(previewCtx: CanvasRenderingContext2D, maskSource: CanvasImageSource, mode: 'transparent' | 'solid', color: string) {
  const { width, height } = previewCtx.canvas
  previewCtx.clearRect(0, 0, width, height)
  previewCtx.drawImage(maskSource, 0, 0, width, height)
  previewCtx.globalCompositeOperation = 'source-in'
  previewCtx.fillStyle = mode === 'transparent' ? getCheckerboardPattern(previewCtx) : color
  previewCtx.fillRect(0, 0, width, height)
  previewCtx.globalCompositeOperation = 'source-over'
}
