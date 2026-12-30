// 로그인 옆 그림. 햄스터 이모티콘을 작은 타일로 나누고, 말풍선 문구만 네 언어로 바꾼다.
// 전체를 매번 다시 그리지 않고 색이 달라진 타일만 칠한다.
export const GREETINGS = ['안녕!', 'Hi!', 'やあ!', '你好!']

const GAP = '#0c0e11'
const SKY = ['#0c0e11', '#141b23', '#1b2733', '#283a4a', '#41596d']
const LAND = ['#12241a', '#183323', '#1f4a30', '#2a663f']
const SPARK = ['#ffe08a', '#ffc2d4', '#8fe0ad', '#eef4f8']
const FRAME_MS = 66
const HOLD_MS = 3600
const INTRO_MS = 4600
/** 원본 그림(672×547)에서 말풍선 안쪽의 가운데, 글자 크기, 쓸 수 있는 너비. */
const ART = { width: 672, height: 547, x: 340, y: 112, size: 124, room: 262 }

type Tiles = Array<string | undefined>
interface Spark { x: number; y: number; w: number; h: number; color: string; start: number; length: number }

// 위치마다 늘 같은 값을 주는 무작위 수와, 그것을 부드럽게 이은 지형
const noise = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)
const soft = (x: number, y: number) => {
  const X = Math.floor(x), Y = Math.floor(y), u = ease(x - X), v = ease(y - Y)
  return mix(mix(noise(X, Y), noise(X + 1, Y), u), mix(noise(X, Y + 1), noise(X + 1, Y + 1), u), v)
}
const terrain = (x: number, y: number) => soft(x, y) * .55 + soft(x * 2.1 + 9, y * 2.1) * .28 + soft(x * 5 + 3, y * 5) * .17

export interface Mosaic { play: () => void; pause: () => void; resize: () => void; destroy: () => void }

/** first: 처음에 보여줄 인사말의 순서. still이면 다 그려진 한 장면에서 시작하고 반짝임도 넣지 않는다. */
export function createMosaic(canvas: HTMLCanvasElement, image: HTMLImageElement, options: { first: number; still: boolean; font: string }): Mosaic | null {
  const context = canvas.getContext('2d')
  if (!context) return null
  const g = context
  let size = 6, columns = 0, rows = 0
  let base: string[] = [], pictures: Tiles[] = [], shown: Tiles = []
  let current = options.first, previous = options.still ? options.first : -1
  let since = performance.now(), last = 0, frame = 0, playing = false
  let sparks: Spark[] = []
  let pointer: [number, number] | null = null

  const spark = (wait: number): Spark => ({
    x: Math.floor(Math.random() * columns), y: Math.floor(Math.random() * rows),
    w: 2 + Math.floor(Math.random() * 3), h: 2 + Math.floor(Math.random() * 3),
    color: SPARK[Math.floor(Math.random() * SPARK.length)], start: performance.now() + wait, length: 1800 + Math.random() * 2600,
  })

  function build() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) { base = []; return }
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    size = width < 700 && height < 400 ? 4 : 6
    columns = Math.ceil(width / size); rows = Math.ceil(height / size)
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)

    const wide = width / height > 1.2
    const artWidth = Math.min(columns * (wide ? .8 : .9), rows * (wide ? .94 : .72) * ART.width / ART.height)
    const artHeight = artWidth * ART.height / ART.width
    const left = (columns - artWidth) / 2, top = wide ? rows - artHeight - 1 : (rows - artHeight) * .56
    const hill = top + artHeight * .86, k = size / 6
    base = Array.from({ length: columns * rows }, (_, i) => {
      const x = i % columns, y = Math.floor(i / columns), n = terrain(x * k / 17 + 4, y * k / 17)
      const edge = hill + (soft(x * k / 22 + 7, 3) - .5) * 26 * k
      if (y > edge) return LAND[Math.min(3, Math.max(0, Math.floor((n - .22) * 7)))]
      return SKY[n < .47 ? 0 : n < .54 ? 1 : n < .62 ? 2 : n < .7 ? 3 : 4]
    })

    // 타일 하나를 6×6 점으로 그려 평균 색을 구한다.
    const K = 6, q = artWidth * K / ART.width
    const sheet = document.createElement('canvas')
    sheet.width = columns * K; sheet.height = rows * K
    const s = sheet.getContext('2d', { willReadFrequently: true })
    if (!s) { base = []; return }
    s.imageSmoothingQuality = 'high'
    pictures = GREETINGS.map(text => {
      s.clearRect(0, 0, sheet.width, sheet.height)
      s.drawImage(image, left * K, top * K, artWidth * K, artHeight * K)
      s.font = `800 100px ${options.font}`
      s.font = `800 ${Math.min(ART.size, 100 * ART.room / s.measureText(text).width) * q}px ${options.font}`
      s.fillStyle = '#17110e'; s.textAlign = 'center'; s.textBaseline = 'alphabetic'
      const m = s.measureText(text)
      s.fillText(text, left * K + ART.x * q, top * K + ART.y * q + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
      const pixels = s.getImageData(0, 0, sheet.width, sheet.height).data
      const tiles: Tiles = new Array(columns * rows)
      for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
        let red = 0, green = 0, blue = 0, alpha = 0
        for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
          const o = ((y * K + j) * sheet.width + x * K + i) * 4, a = pixels[o + 3]
          red += pixels[o] * a; green += pixels[o + 1] * a; blue += pixels[o + 2] * a; alpha += a
        }
        if (alpha < K * K * 255 * .45) continue
        red /= alpha; green /= alpha; blue /= alpha
        tiles[y * columns + x] = red + green + blue < 250 ? GAP : `rgb(${Math.round(red)},${Math.round(green)},${Math.round(blue)})`
      }
      return tiles
    })
    shown = new Array(columns * rows)
    sparks = options.still ? [] : Array.from({ length: Math.round(columns * rows / 900) + 3 }, (_, i) => spark(i * 370))
    g.fillStyle = GAP; g.fillRect(0, 0, width, height)
    draw(performance.now())
  }

  function draw(now: number) {
    if (!base.length) return
    const next: Tiles = base.slice(), picture = pictures[current], before = previous < 0 ? null : pictures[previous]
    sparks.forEach((item, index) => {
      const p = (now - item.start) / item.length
      if (p > 1) sparks[index] = spark(Math.random() * 1200)
      else if (p > 0 && ((p > .12 && p < .82) || Math.floor(now / 90) % 2)) {
        for (let y = item.y; y < Math.min(rows, item.y + item.h); y++) for (let x = item.x; x < Math.min(columns, item.x + item.w); x++) next[y * columns + x] = item.color
      }
    })
    if (pointer) {
      const [px, py] = pointer
      for (let y = Math.max(0, py - 6); y < Math.min(rows, py + 7); y++) for (let x = Math.max(0, px - 6); x < Math.min(columns, px + 7); x++) {
        const distance = Math.hypot(x - px, y - py) + noise(x, y) * 2
        if (distance > 6.5) continue
        const i = y * columns + x, set = SKY.includes(base[i]) ? SKY : LAND
        next[i] = set[Math.min(set.length - 1, set.indexOf(base[i]) + (distance < 3.5 ? 2 : 1))]
      }
    }
    for (let i = 0; i < next.length; i++) {
      const x = i % columns, y = Math.floor(i / columns)
      let color = picture[i]
      const old = before ? before[i] : undefined
      if (previous !== current && old !== color) {
        const at = before ? x * 9 + noise(x, y) * 260 : (rows - y) * 9 + noise(x, y) * 500
        const elapsed = now - since - at
        color = elapsed < 0 ? old : elapsed < 130 ? SPARK[before ? 2 : (x + y) % 4] : color
      }
      if (color) next[i] = color
      const fill = next[i]
      if (fill && shown[i] !== fill) { shown[i] = fill; g.fillStyle = fill; g.fillRect(x * size, y * size, size - 1, size - 1) }
    }
  }

  const loop = (now: number) => {
    if (!playing) return
    if (now - last > FRAME_MS) {
      last = now
      if (now - since > (previous < 0 ? INTRO_MS : HOLD_MS)) { previous = current; current = (current + 1) % GREETINGS.length; since = now }
      draw(now)
    }
    frame = requestAnimationFrame(loop)
  }

  const onMove = (event: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    pointer = [Math.floor((event.clientX - r.left) / r.width * columns), Math.floor((event.clientY - r.top) / r.height * rows)]
    if (!playing) draw(performance.now())
  }
  const onLeave = () => { pointer = null; if (!playing) draw(performance.now()) }
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerleave', onLeave)

  return {
    play() {
      if (playing) return
      playing = true
      // 다시 재생할 때 오래 기다리지 않고 곧 다음 인사말로 넘어간다.
      if (last) since = performance.now() - HOLD_MS + 600
      frame = requestAnimationFrame(loop)
    },
    pause() { playing = false; cancelAnimationFrame(frame) },
    resize: build,
    destroy() {
      playing = false
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
    },
  }
}
