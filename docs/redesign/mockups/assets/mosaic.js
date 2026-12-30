// 로그인 왼쪽 그림. 햄스터 이모티콘을 작은 타일로 나누고, 말풍선 문구만 네 언어로 바뀐다.
// 전체를 매번 다시 그리지 않고 색이 달라진 타일만 칠한다.
const MSAY = ['안녕!', 'Hi!', 'やあ!', '你好!']
const MPAL = {
  night: { gap: '#0c0e11', sky: ['#0c0e11', '#141b23', '#1b2733', '#283a4a', '#41596d'], land: ['#12241a', '#183323', '#1f4a30', '#2a663f'], spark: ['#ffe08a', '#ffc2d4', '#8fe0ad', '#eef4f8'] },
  day: { gap: '#f6fbff', sky: ['#e3f2fd', '#d3eafb', '#c1e1f9', '#acd6f5', '#fbfeff'], land: ['#c9e9bb', '#b2dfa4', '#98d28c', '#7dc375'], spark: ['#ffd65c', '#ffb3c8', '#4fbf7a', '#ffffff'] },
}
const mosaic = () => state.la === 'none' ? '' : `<div class="mz" data-la="${state.la}"><canvas role="img" aria-label="네 나라 말로 인사하는 햄스터"></canvas><button type="button" class="ib" data-play aria-label="움직임 멈추기">${PAUSE}</button></div>`

// 위치마다 늘 같은 값을 주는 무작위 수와, 그것을 부드럽게 이은 지형
const mrand = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const msoft = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), e = t => t * t * (3 - 2 * t), u = e(x - X), v = e(y - Y), m = (a, b, t) => a + (b - a) * t
  return m(m(mrand(X, Y), mrand(X + 1, Y), u), m(mrand(X, Y + 1), mrand(X + 1, Y + 1), u), v) }
const mland = (x, y) => msoft(x, y) * .55 + msoft(x * 2.1 + 9, y * 2.1) * .28 + msoft(x * 5 + 3, y * 5) * .17

function playMosaic(el) {
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), P = MPAL[el.dataset.la], img = new Image()
  const still = state.hi !== undefined || matchMedia('(prefers-reduced-motion: reduce)').matches
  let S, C, R, base, says, shown, said = +(state.hi ?? 0), was = -1, since = 0, sparks = [], mouse = null, last = 0
  function build() {
    const w = el.offsetWidth, h = el.offsetHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return
    S = w < 700 && h < 400 ? 4 : 6; C = Math.ceil(w / S); R = Math.ceil(h / S); cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0)
    const wide = w / h > 1.2, iw = Math.min(C * (wide ? .8 : .9), (R * (wide ? .94 : .72)) * 672 / 547), ih = iw * 547 / 672, ix = (C - iw) / 2, iy = wide ? R - ih - 1 : (R - ih) * .56, hill = iy + ih * .86
    base = Array.from({ length: C * R }, (_, i) => { const x = i % C, y = i / C | 0, k = S / 6, n = mland(x * k / 17 + 4, y * k / 17), edge = hill + (msoft(x * k / 22 + 7, 3) - .5) * 26 * k
      if (y > edge) return P.land[Math.min(3, Math.max(0, Math.floor((n - .22) * 7)))]
      return P.sky[n < .47 ? 0 : n < .54 ? 1 : n < .62 ? 2 : n < .7 ? 3 : 4] })
    says = MSAY.map(t => { const K = 6, big = new OffscreenCanvas(C * K, R * K), b = big.getContext('2d'), q = iw * K / 672
      b.imageSmoothingQuality = 'high'; b.drawImage(img, ix * K, iy * K, iw * K, ih * K)
      const font = z => `800 ${z}px ${getComputedStyle(el).fontFamily}`; b.font = font(100); const z = Math.min(124, 100 * 262 / b.measureText(t).width) * q
      b.font = font(z); b.fillStyle = '#17110e'; b.textAlign = 'center'; b.textBaseline = 'alphabetic'; const m = b.measureText(t); b.fillText(t, ix * K + 340 * q, iy * K + 112 * q + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
      const px = b.getImageData(0, 0, C * K, R * K).data, out = new Array(C * R)
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { let r = 0, G = 0, B = 0, a = 0
        for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const o = ((y * K + j) * C * K + x * K + i) * 4, A1 = px[o + 3]; r += px[o] * A1; G += px[o + 1] * A1; B += px[o + 2] * A1; a += A1 }
        if (a < K * K * 255 * .45) continue; r /= a; G /= a; B /= a
        out[y * C + x] = el.dataset.la === 'night' && r + G + B < 250 ? P.gap : `rgb(${r | 0},${G | 0},${B | 0})` }
      return out })
    shown = new Array(C * R); sparks = Array.from({ length: Math.round(C * R / 900) + 3 }, (_, i) => spark(i * 370))
    g.fillStyle = P.gap; g.fillRect(0, 0, w, h); draw(performance.now(), true)
  }
  const spark = (wait = 0) => ({ x: Math.random() * C | 0, y: Math.random() * R | 0, w: 2 + Math.random() * 3 | 0, h: 2 + Math.random() * 3 | 0, c: P.spark[Math.random() * 4 | 0], t: performance.now() + wait, len: 1800 + Math.random() * 2600 })
  function draw(now, all) {
    if (!says) return // 숨겨진 화면에서는 아직 그릴 것이 없다
    const next = base.slice(), pic = says[said], old = was < 0 ? null : says[was]
    if (!still) sparks.forEach((s, i) => { const p = (now - s.t) / s.len; if (p > 1) sparks[i] = spark(Math.random() * 1200); else if (p > 0 && (p > .12 && p < .82 || Math.floor(now / 90) % 2)) for (let y = s.y; y < Math.min(R, s.y + s.h); y++) for (let x = s.x; x < Math.min(C, s.x + s.w); x++) next[y * C + x] = s.c })
    if (mouse) for (let y = Math.max(0, mouse[1] - 6); y < Math.min(R, mouse[1] + 7); y++) for (let x = Math.max(0, mouse[0] - 6); x < Math.min(C, mouse[0] + 7); x++) { const i = y * C + x, r = Math.hypot(x - mouse[0], y - mouse[1]) + mrand(x, y) * 2; if (r > 6.5) continue
      const set = P.sky.includes(base[i]) ? P.sky : P.land; next[i] = set[Math.min(set.length - 1, set.indexOf(base[i]) + (r < 3.5 ? 2 : 1))] }
    for (let i = 0; i < next.length; i++) { const x = i % C, y = i / C | 0; let c = pic[i]
      if (!still) { const at = old ? x * 9 + mrand(x, y) * 260 : (R - y) * 9 + mrand(x, y) * 500, dt = now - since - at, before = old ? old[i] : undefined
        if (before !== c) c = dt < 0 ? before : dt < 130 ? P.spark[old ? 2 : (x + y) % 4] : c }
      if (c) next[i] = c
      if (all || shown[i] !== next[i]) { shown[i] = next[i]; g.fillStyle = next[i]; g.fillRect(x * S, y * S, S - 1, S - 1) } }
  }
  const loop = now => { if (!cv.isConnected || !el.on) return; if (now - last > 66) { last = now; if (now - since > (was < 0 ? 4600 : 3600)) { was = said; said = (said + 1) % 4; since = now } draw(now) } requestAnimationFrame(loop) }
  el.toggle = on => { const b = el.querySelector('[data-play]'); b.innerHTML = on ? PAUSE : PLAY; b.setAttribute('aria-label', on ? '움직임 멈추기' : '움직임 재생'); if (on && !el.on) { el.on = true; since = performance.now() - (was < 0 && !last ? 0 : 3000); requestAnimationFrame(loop) } el.on = on }
  el.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse = [(e.clientX - r.left) / r.width * C | 0, (e.clientY - r.top) / r.height * R | 0]; if (!el.on && says) draw(performance.now()) })
  el.addEventListener('pointerleave', () => { mouse = null; if (!el.on && says) draw(performance.now()) })
  img.onload = async () => { await document.fonts.ready; since = performance.now(); build(); new ResizeObserver(build).observe(el); el.dataset.ready = 1; if (still) el.toggle(false); else el.toggle(true) }
  img.src = A('hero-blank')
}
