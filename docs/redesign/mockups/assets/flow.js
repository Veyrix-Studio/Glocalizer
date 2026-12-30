// 랜딩 "이모티콘 작업 과정": 스크롤하면 다음 카드가 앞 카드 위로 올라와 쌓인다.
// 고정은 CSS(position: sticky)가 하고, 여기서는 뒤로 간 카드의 크기와 지금 보이는 설명만 바꾼다.
// 정사각형 영상은 기존 랜딩 파일을 그대로 쓴다. 문구 추천은 기존에도 영상이 없어 같은 형식의 그림으로 맞췄다.
const vid = n => `<video muted loop playsinline preload="none" poster="assets/landing/${n}-poster.jpg"><source src="assets/landing/${n}.webm" type="video/webm"><source src="assets/landing/${n}.mp4" type="video/mp4"></video>`
const SUGGEST = ['안녕!', '반가워!', '나 왔어!']
const FLOW = [
  ['gen', '이모티콘 생성', '캐릭터와 표정 설명으로 이모티콘을 생성합니다.', '생성 시작하기', () => vid('Gen')],
  ['local', '다국어 현지화', '한국어 문구를 영어·일본어·중국어로 현지화합니다.', '현지화 시작하기', () => vid('Local')],
  ['say', 'AI 문구 추천', '문구 없는 이모티콘도 AI가 표정과 동작을 분석해 한국어 문구를 추천합니다.', '문구 추천받기', () => `<div class="fl-say"><div class="fl-pic"><img src="${A('hero-blank')}" alt=""><span class="txt" hidden><em></em></span></div><div class="fl-opts">${SUGGEST.map(t => `<span class="fl-row">${t}</span>`).join('')}</div></div>`],
  ['check', '출시 전 검토', 'OGQ 규격과 이미지·문구를 확인합니다.', '검토 시작하기', () => vid('Check')],
]
const flow = () => `<section class="ls fl2" data-work><div class="lh"><h2>이모티콘 작업 과정</h2><p>필요한 단계부터 시작할 수 있습니다.</p>
    <div class="fl-nav" role="group" aria-label="작업 과정 단계">${FLOW.map((f, i) => `<button type="button" data-flow="${i}" aria-pressed="${!i}">${f[1]}</button>`).join('')}</div></div>
  <div class="fl-list">${FLOW.map(([k, t, d, a, art], i) => `<article data-k="${k}" style="--i:${i}"><div class="fl-card"><div class="fl-in" aria-hidden="true">${art()}</div></div><div class="fl-text"><h3>${t}</h3><p>${d}</p><a href="#" class="go">${a}${I('arrow-right')}</a></div></article>`).join('')}</div></section>`

function playFlow(el) {
  const items = [...el.querySelectorAll('article')], cards = items.map(x => x.querySelector('.fl-card')), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let on = -1, timers = []
  el.classList.toggle('calm', calm)
  const act = i => { if (i === on) return; on = i; timers.forEach(clearTimeout); timers = []
    items.forEach((x, n) => x.classList.toggle('now', n === i)); el.querySelectorAll('[data-flow]').forEach((x, n) => x.setAttribute('aria-pressed', n === i))
    items.forEach((x, n) => { const v = x.querySelector('video'); if (v) n === i && !calm && !still ? v.play().catch(() => {}) : v.pause() })
    if (items[i].dataset.k === 'say') { const q = [...items[i].querySelectorAll('.fl-row')], tx = items[i].querySelector('.txt'), pick = n => { q.forEach((x, m) => x.classList.toggle('on', m === n)); if (n >= 0) fill(tx, SUGGEST[n]); tx.hidden = n < 0 }
      pick(-1); if (calm || still) return; SUGGEST.forEach((_, n) => timers.push(setTimeout(() => pick(n), 700 + n * 1300))); timers.push(setTimeout(() => pick(0), 4600)) } }
  // 동작 줄이기에서는 모든 카드를 고른 상태로 펼쳐 둔다.
  const calmAll = () => { if (el.dataset.done) return; el.dataset.done = 1; items.forEach((_, i) => act(i)); items.forEach(x => x.classList.add('now')) }
  const place = () => { if (!el.isConnected) return removeEventListener('scroll', place)
    const k = el.getBoundingClientRect().width / el.offsetWidth || 1, wide = getComputedStyle(items[0]).display === 'contents', bar = document.querySelector('.review').getBoundingClientRect().height, box = i => (wide ? cards[i] : items[i])
    const h = box(0).offsetHeight, room = (innerHeight - bar) / k; el.style.setProperty('--st', `${Math.round(bar / k + wide ? Math.max(24, (room - h) / 2) : Math.min(76, Math.max(12, (room - h) / 2)))}px`)
    if (calm) return calmAll()
    // 카드가 화면보다 길면 쌓지 않고 그냥 이어서 보여 준다.
    el.classList.toggle('flat', h > room - 24)
    const top = parseFloat(getComputedStyle(box(0)).top), step = (wide ? 0 : 10)
    // 다음 카드가 앞 카드를 얼마나 덮었는지 0에서 1로 센다.
    const cover = cards.map((_, i) => { if (!i) return 1; const r = box(i).getBoundingClientRect(); return Math.min(1, Math.max(0, 1 - (r.top / k - top - step * i) / h)) })
    cards.forEach((c, i) => { const d = Math.min(3, cover.slice(i + 1).reduce((a, b) => a + b, 0)); c.style.setProperty('--d', d.toFixed(3)) })
    act(cover.reduce((a, c, i) => c > .55 ? i : a, 0)) }
  el.go = i => { const b = getComputedStyle(items[0]).display === 'contents' ? cards : items, k = el.getBoundingClientRect().width / el.offsetWidth, gap = b[0].offsetHeight + parseFloat(getComputedStyle(el).getPropertyValue('--gap')), start = el.querySelector('.fl-list').getBoundingClientRect().top + scrollY - parseFloat(el.style.getPropertyValue('--st')) * k
    scrollTo({ top: start + i * gap * k, behavior: calm ? 'auto' : 'smooth' }) }
  el.addEventListener('focusin', e => { const i = items.findIndex(x => x.contains(e.target)); if (i >= 0 && i !== on && !calm) el.go(i) })
  addEventListener('scroll', place, { passive: true }); new ResizeObserver(place).observe(el); place()
}
