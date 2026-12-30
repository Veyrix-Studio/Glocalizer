// 랜딩 첫 화면: 앱 창 하나에서 생성부터 검토까지 이어서 보여 주는 제품 데모
const WPH = [['생성', 'smile-plus', '만드세요'], ['문구 추천', 'message-square-text', 'AI로 추천받으세요', '어울리는 문구를'], ['현지화', 'globe', '현지화하세요'], ['검토', 'shield-check', '검토하세요']]
const SAY = '손을 흔들며 반갑게 인사하는 햄스터'
const WSTEP = [
  { p: 0, view: 'home', ms: 1100 },
  { p: 0, view: 'home', ms: 3000, type: true, at: '.wgo' },
  { p: 0, view: 'work', ms: 1500, wait: true },
  { p: 0, view: 'work', ms: 1300, solo: true },
  { p: 1, view: 'work', ms: 2300, opts: ['안녕!', '반가워!', '나 왔어!'], at: '.q' },
  { p: 2, view: 'work', ms: 2300, lang: '영어', from: '안녕!', at: '.q' },
  { p: 2, view: 'work', ms: 2300, lang: '일본어', from: 'Hi there!', at: '[data-l="일본어"]' },
  { p: 3, view: 'work', ms: 2600, check: true },
  { p: 3, view: 'done', ms: 3600 },
]
const recent = [['hello-ko', '한국어 인사 모음', '완료', 'done'], ['hello-en', '영어 인사 모음', '번역하는 중', ''], ['hello-ja', '일본어 인사 모음', '2개 확인 필요', 'warn']]
const spin = '<i class="wspin"></i>'
const appWindow = () => `<div class="wbox"><div class="win" data-view="home">
  <div class="ws"><div class="wl" aria-hidden="true"><img src="${A('logo')}" alt="">Glocalizer</div>
    <div class="wn" role="group" aria-label="데모에서 볼 기능">${WPH.map(([t, i], n) => `<button type="button" data-jump="${n}" title="${t}" aria-label="${t}" aria-pressed="${n === 0}">${I(i)}<span>${t}</span></button>`).join('')}</div>
    <div class="wk2" aria-hidden="true"><small>작업</small><p class="new"><span>인사하는 햄스터</span>${spin}${I('check')}</p><p><span>영어 인사 모음</span></p><p><span>일본어 인사 모음</span></p><p class="end">${I('archive')}<span>보관함</span></p></div></div>
  <div class="wm"><div class="wt"><b aria-hidden="true"></b><button type="button" class="ib" data-play aria-label="데모 멈추기">${PAUSE}</button></div><div class="wh" aria-hidden="true"><h3>어떤 이모티콘을 만들까요?</h3><div class="wi"><span data-type></span><em>표정과 동작을 적어 주세요</em><b class="wgo">만들기</b></div>
      <div class="wr">${recent.map(([f, t, st, c]) => `<div><b>${t}</b><small class="${c}">${st}</small><span class="mat"><img src="${A(f)}" alt=""></span></div>`).join('')}</div></div>
    <div class="ww" aria-hidden="true"><div class="wc"><div class="dv"><img src="${A('hero-blank')}" alt=""><span class="txt"><em></em><u></u><u></u><u></u><u></u></span></div><span class="wwait">${spin}그리는 중</span></div><div class="wp"></div></div>
    <div class="wd" aria-hidden="true">${HELLO.map(([f, l]) => `<div><span class="mat"><img src="${A(f)}" alt=""></span><b>${l}</b><small>${I('check')}규격 통과</small></div>`).join('')}</div></div>
  <svg class="cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6.2 1.6L9.6 18z"/></svg></div></div>`

function winStep(el, n) {
  const s = WSTEP[n], $ = q => el.querySelector(q), cur = $('.cur'), list = s.lang ? DEMO[s.lang] : s.opts, root = el.closest('.screen')
  clearTimeout(el.press); clearInterval(el.typing)
  Object.assign(el.dataset, { view: s.view, wait: !!s.wait, solo: !!(s.wait || s.solo), started: n > 1, end: s.view === 'done' })
  el.querySelectorAll('[data-jump]').forEach((x, i) => x.setAttribute('aria-pressed', i === s.p))
  $('.wt b').textContent = { home: '새 이모티콘', work: '인사하는 햄스터', done: '3개 언어 검토 완료' }[s.view]
  root.querySelector('[data-noun]').textContent = WPH[s.p][3] ?? '이모티콘을'
  const verb = root.querySelector('[data-verb]'); if (verb.textContent !== WPH[s.p][2]) { verb.textContent = WPH[s.p][2]; if (!still) verb.animate([{ opacity: 0, transform: 'translateY(.18em)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
  // 입력창에 한 글자씩 적는다.
  const type = $('[data-type]'); type.textContent = s.type ? (still ? SAY : '') : ''
  if (s.type && !still) { let i = 0; el.typing = setInterval(() => { type.textContent = SAY.slice(0, ++i); if (i >= SAY.length) clearInterval(el.typing) }, 75) }
  const pane = $('.wp'), langs = on => `<div class="seg">${Object.keys(DEMO).map(l => `<span data-l="${l}" class="${l === on ? 'on' : ''}">${l}</span>`).join('')}</div>`
  const rows = (t, on) => t.map((x, i) => `<div class="q ${on && i === 0 ? 'on' : ''}">${x}</div>`).join('')
  const first = s.lang === '일본어' ? '영어' : s.lang
  if (list) pane.innerHTML = `<small>${s.lang ? '번역 고르기' : '어울리는 문구'}</small>${s.lang ? langs(first) : ''}${rows(s.lang ? DEMO[first] : list, s.lang === '일본어')}`
  else if (s.check) pane.innerHTML = `<small>OGQ 규격</small>${ok('이미지 크기', '740×640')}${ok('파일 용량', '1MB 이하')}${ok('투명 배경', 'PNG')}`
  else pane.innerHTML = ''
  const txt = $('.txt'); txt.hidden = !(list || s.check); txt.classList.toggle('mk', !!list)
  fill(txt, s.check ? 'こんにちは！' : s.from ?? '')
  const done = () => { if (!list) return; if (s.lang) { pane.querySelectorAll('.q').forEach((x, i) => { x.textContent = list[i] }); pane.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x.dataset.l === s.lang)) } pane.querySelector('.q').classList.add('on'); fill(txt, list[0]) }
  const go = () => { const t = s.at && $(s.at); cur.classList.toggle('seen', !!t && !still); if (!t) return
    const k = el.getBoundingClientRect().width / el.offsetWidth, a = el.getBoundingClientRect(), b = t.getBoundingClientRect()
    cur.style.transform = `translate(${(b.left - a.left + b.width * .6) / k}px,${(b.top - a.top + b.height * .55) / k}px)` }
  if (still) { go(); return done() }
  if (!s.at) return cur.classList.remove('seen')
  el.press = setTimeout(() => { go(); el.press = setTimeout(() => { cur.classList.add('tap'); setTimeout(() => cur.classList.remove('tap'), 180); done() }, 620) }, s.type ? 1900 : 350)
}
function playWin(el) {
  let n = +(state.step ?? (still ? 5 : 0)); winStep(el, n)
  const next = () => { if (!el.isConnected) return; n = (n + 1) % WSTEP.length; winStep(el, n); el.timer = setTimeout(next, WSTEP[n].ms) }
  el.toggle = on => { clearTimeout(el.timer); const b = el.querySelector('[data-play]'); b.innerHTML = on ? PAUSE : PLAY; b.setAttribute('aria-label', on ? '데모 멈추기' : '데모 재생'); el.on = on; if (!on) { clearTimeout(el.press); clearInterval(el.typing) } if (on) el.timer = setTimeout(next, WSTEP[n].ms) }
  el.jump = p => { n = WSTEP.findIndex(s => s.p === p); winStep(el, n); el.toggle(el.on) }
  el.toggle(!still)
}
