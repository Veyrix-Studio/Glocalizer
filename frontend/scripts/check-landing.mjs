import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { chromium } from 'playwright'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const dir = '/tmp/glocalizer-restyle-qa', errors = [], consoleErrors = []
await fs.mkdir(dir, { recursive: true })
const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:5173'
const sticker = 'data:image/webp;base64,' + (await fs.readFile(new URL('../src/assets/landing/hello-ko.webp', import.meta.url))).toString('base64')
const LANGS = ['ko', 'en', 'ja', 'zh']
const ROUTES = ['/generate', '/localize', '/caption-suggest', '/review']
const STEP_TITLES = {
  ko: ['이모티콘 생성', '다국어 현지화', 'AI 문구 추천', '출시 전 검토'],
  en: ['Sticker creation', 'Caption localization', 'AI caption suggestions', 'Pre-release review'],
  ja: ['スタンプ生成', '多言語ローカライズ', 'AI文言の提案', '公開前チェック'],
  zh: ['表情生成', '多语言本地化', 'AI文案推荐', '发布前检查'],
}
const HEADLINES = ['이모티콘을만드세요', '어울리는 문구를AI로 추천받으세요', '이모티콘을현지화하세요', '이모티콘을검토하세요']

async function setup({ width = 1440, height = 1024, lang = 'ko', motion = 'no-preference', state = 'success', dark = false } = {}) {
  let ogqState = state
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion })
  await context.addInitScript(({ lang, dark }) => { localStorage.setItem('glocalizer:siteLang', lang); if (dark) localStorage.setItem('glocalizer:theme', 'dark') }, { lang, dark })
  await context.route('https://**/*', route => route.abort())
  await context.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/ogq/stickers')) return route.fulfill({ status: ogqState === 'failure' ? 503 : 200, json: { stickers: ogqState === 'success' ? Array.from({ length: 12 }, (_, i) => ({ assetId: 'sticker-' + i, title: 'Sticker ' + i, thumbnailUrl: sticker })) : [] } })
    if (path.endsWith('/generation/config')) return route.fulfill({ json: { enabled: true } })
    if (path.endsWith('/auth/me')) return route.fulfill({ status: 401, json: { error: { message: 'Not signed in' } } })
    return route.fulfill({ json: { projects: [] } })
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && !message.text().includes('Failed to load resource')) consoleErrors.push(message.text()) })
  await page.goto(base + '/', { waitUntil: 'networkidle' })
  await page.locator('.landing-page').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  return { context, page, setOgqState: value => { ogqState = value } }
}

async function overflow(page, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'page overflow ' + label)
  const bad = await page.locator('main h1, main h2, main h3, main p, main a, main button, header').evaluateAll(nodes => nodes
    .filter(n => !n.closest('.creator-voices-list, .hero-window [aria-hidden="true"]') && n.getClientRects().length)
    .filter(n => { const r = n.getBoundingClientRect(); return r.left < -.5 || r.right > innerWidth + .5 || (getComputedStyle(n).display !== 'inline' && !n.querySelector('.sr-only') && n.scrollWidth > n.clientWidth + 1) })
    .map(n => ({ text: n.textContent.slice(0, 60), rect: n.getBoundingClientRect().toJSON(), scroll: n.scrollWidth, client: n.clientWidth })))
  assert.deepEqual(bad, [], 'text bounds ' + label)
}

/** 작업 과정의 index번째 카드가 앞에 오는 위치로 간다. */
async function showStep(page, index) {
  await page.evaluate(index => {
    const flow = document.querySelector('.landing-flow'), list = flow.querySelector('.landing-flow-list')
    const item = innerWidth > 1000 ? list.querySelector('.landing-flow-card') : list.firstElementChild
    scrollTo({ top: list.getBoundingClientRect().top + scrollY - parseFloat(flow.style.getPropertyValue('--flow-top')) + index * (item.offsetHeight + parseFloat(getComputedStyle(flow).getPropertyValue('--flow-gap'))), behavior: 'instant' })
  }, index)
  await page.waitForFunction(index => [...document.querySelectorAll('.landing-flow-list > article')].findIndex(n => n.dataset.active === 'true') === index, index)
  await page.waitForTimeout(300)
}
/** 데모 제목은 고른 기능을 한 박자 뒤에 따라온다. */
const waitHeadline = (page, text) => page.waitForFunction(text => document.querySelector('.landing-hero-title[data-on="true"]').textContent === text, text)
const headline = page => page.locator('.landing-hero-title[data-on="true"]').evaluateAll(nodes => nodes.map(n => n.textContent))

let cases = 0
try {
  for (const width of process.env.LANDING_SKIP_MATRIX === '1' ? [] : (process.env.VIEWPORT_WIDTHS ?? '320,360,390,768,820,1024,1280,1440').split(',').map(Number)) for (const lang of LANGS) {
    const { page, context } = await setup({ width, height: width < 600 ? 844 : 1024, lang })
    const label = `${width} ${lang}`
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    assert.equal(await page.locator('h1').count(), 1)
    assert.equal((await headline(page)).length, 1, `${label}: one visible headline`)
    const header = await page.locator('header.site-header').boundingBox(), title = await page.locator('h1').boundingBox()
    assert.ok(title.y >= header.height, `${label}: headline clears the header`)
    // 데모 창은 첫 화면에서 바로 보이기 시작한다.
    assert.ok((await page.locator('.hero-window').boundingBox()).y < page.viewportSize().height - 200, `${label}: demo in first view`)
    await overflow(page, label)
    await page.screenshot({ path: `${dir}/matrix-hero-${width}-${lang}.png` })

    assert.deepEqual(await page.locator('.landing-flow-list h3').allInnerTexts(), STEP_TITLES[lang])
    assert.deepEqual(await page.locator('.landing-flow-text a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href'))), ROUTES)
    assert.equal(await page.locator('.landing-flow-card video').count(), 3)
    assert.equal(await page.locator('.landing-flow').getAttribute('data-still'), 'false', `${label}: cards stack`)
    for (let i = 0; i < 4; i++) {
      await showStep(page, i)
      await overflow(page, `${label} step ${i}`)
      const box = await page.evaluate(i => {
        const item = document.querySelectorAll('.landing-flow-list > article')[i], rect = n => n.getBoundingClientRect().toJSON()
        const link = item.querySelector('a'), r = link.getBoundingClientRect()
        return { card: rect(item.querySelector('.landing-flow-card')), text: rect(item.querySelector('.landing-flow-text')), header: document.querySelector('header').getBoundingClientRect().bottom, height: innerHeight, opacity: getComputedStyle(item.querySelector('.landing-flow-text')).opacity, hit: link.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) }
      }, i)
      const detail = JSON.stringify({ label, i, ...box })
      assert.ok(box.card.top >= box.header - 1 && box.card.bottom <= box.height + 1, 'card in view ' + detail)
      assert.ok(box.text.top >= box.header - 1 && box.text.bottom <= box.height + 1, 'text in view ' + detail)
      assert.equal(box.opacity, '1', detail)
      assert.ok(box.hit, 'step link is clickable and not under the bottom button ' + detail)
    }
    assert.equal(await page.locator('.creator-voice-card').count(), 7)
    // 작업 과정, 작가 피드백, 갤러리, 마지막 순서로 이어진다.
    assert.deepEqual(await page.locator('main > section').evaluateAll(nodes => nodes.map(n => ['landing-hero', 'landing-flow', 'creator-voices', 'ogq-gallery', 'landing-ending'].find(name => n.classList.contains(name)))), ['landing-hero', 'landing-flow', 'creator-voices', 'ogq-gallery', 'landing-ending'])
    await page.locator('.landing-ending').scrollIntoViewIfNeeded()
    await overflow(page, `${label} final`)
    assert.equal(await page.locator('.landing-ending img').count(), 6)
    assert.equal(await page.locator('footer.landing-footer-compact').count(), 1)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.locator('.landing-hero-more').click()
    await page.waitForFunction(() => { const y = document.querySelector('.landing-flow').getBoundingClientRect().top; return y >= -2 && y <= document.querySelector('header').offsetHeight + 2 })
    await page.locator('.landing-ending-cta').click()
    await page.waitForURL('**/dashboard')
    await context.close()
    cases++
    console.log('matrix passed', label)
  }

  if (process.env.LANDING_ONLY_MATRIX !== '1') {
  // 데모: 제목이 네 기능을 모두 말하고, 바뀌어도 크기가 같다. 멈춤, 고르기, 화면 밖에서 멈추기가 된다.
  for (const width of [390, 1440]) {
    const { page, context } = await setup({ width })
    const seen = new Set(), sizes = new Set()
    for (let i = 0; i < 66 && seen.size < 4; i++) {
      for (const text of await headline(page)) seen.add(text)
      sizes.add(await page.evaluate(() => { const h = document.querySelector('h1'), w = document.querySelector('.hero-window'); return [h.offsetWidth, h.offsetHeight, w.offsetWidth, w.offsetHeight].join('/') }))
      await page.waitForTimeout(350)
    }
    assert.deepEqual([...seen].sort(), [...HEADLINES].sort())
    assert.equal(sizes.size, 1, 'headline and demo dimensions stay fixed')
    const buttons = page.locator('.hero-window-nav button')
    assert.equal(await buttons.count(), 4)
    await page.locator('.hero-window-bar button').click()
    await page.waitForTimeout(400)
    for (let i = 0; i < 4; i++) {
      await buttons.nth(i).click()
      await waitHeadline(page, HEADLINES[i])
      assert.equal(await buttons.nth(i).getAttribute('aria-pressed'), 'true')
    }
    const state = () => page.locator('.hero-window').evaluate(n => n.dataset.view + n.dataset.solo + document.querySelector('.landing-hero-title[data-on="true"]').textContent)
    const paused = await state()
    await page.waitForTimeout(3200)
    assert.equal(await state(), paused, 'paused demo stays still')
    await page.locator('.hero-window-bar button').click()
    await page.waitForFunction(() => document.querySelector('.hero-window').dataset.view === 'done')
    await page.locator('.landing-ending').scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    const away = await state()
    await page.waitForTimeout(4200)
    assert.equal(await state(), away, 'demo stops off screen')
    await context.close()
  }

  // 작업 과정: 단계 이름을 누르면 그 카드로 가고, 키보드로 링크에 가도 카드가 따라온다. 영상은 멈출 수 있다.
  {
    const { page, context } = await setup()
    await page.locator('.landing-flow-nav button').nth(1).click()
    await page.waitForFunction(() => document.querySelectorAll('.landing-flow-nav button')[1].getAttribute('aria-pressed') === 'true')
    await page.waitForFunction(() => !document.querySelectorAll('.landing-flow-card video')[1].paused)
    await page.locator('.landing-flow-pause:not([hidden])').click()
    await page.waitForFunction(() => [...document.querySelectorAll('.landing-flow-card video')].every(video => video.paused))
    await page.locator('.landing-flow-text a').nth(1).focus()
    await page.keyboard.press('Tab')
    await page.waitForFunction(() => document.activeElement.getAttribute('href') === '/caption-suggest' && document.querySelectorAll('.landing-flow-nav button')[2].getAttribute('aria-pressed') === 'true')
    await context.close()
  }

  for (const width of [390, 1440]) for (const lang of LANGS) {
    const { page, context } = await setup({ width, lang, motion: 'reduce' })
    const before = await headline(page)
    assert.equal(await page.locator('.hero-window-text').isVisible(), true, 'still demo shows a finished translation')
    assert.equal(await page.locator('.hero-window-bar button').count(), 0)
    assert.equal(await page.locator('.landing-flow-card video').count(), 0)
    assert.equal(await page.locator('.landing-flow-text a').count(), 4)
    assert.equal(await page.locator('.landing-flow').getAttribute('data-still'), 'true')
    await overflow(page, `reduced ${width} ${lang}`)
    await page.waitForTimeout(1500)
    assert.deepEqual(await headline(page), before)
    await page.locator('.hero-window-nav button').nth(3).click()
    await page.waitForFunction(before => document.querySelector('.landing-hero-title[data-on="true"]').textContent !== before, before[0])
    await context.close()
  }

  for (const state of ['success', 'empty', 'failure']) {
    const { page, context, setOgqState } = await setup({ state })
    if (state !== 'success') {
      await page.locator('.ogq-gallery-error').waitFor()
      setOgqState('success')
      await page.locator('.ogq-gallery-error button').click()
    }
    await page.locator('.ogq-gallery-card img').first().waitFor()
    assert.equal(await page.locator('.ogq-gallery-card img').count(), 12)
    await page.locator('.ogq-gallery').scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${dir}/ogq-${state}.png` })
    await context.close()
  }

  // 화면이 카드보다 낮으면 쌓지 않는다.
  for (const [width, height] of [[768, 400], [1100, 540], [1280, 480], [1366, 625]]) {
    const { page, context } = await setup({ width, height })
    // 작아진 카드가 다시 쌓을 만해 보여 배치가 프레임마다 뒤바뀌면 안 된다.
    const changes = await page.evaluate(async () => { const flow = document.querySelector('.landing-flow'); let count = 0; const watch = new MutationObserver(list => { count += list.length }); watch.observe(flow, { attributes: true, attributeFilter: ['data-still'] }); await new Promise(done => setTimeout(done, 500)); watch.disconnect(); return count })
    assert.equal(changes, 0, `${width}x${height}: layout is stable`)
    assert.equal(await page.locator('.landing-flow').getAttribute('data-still'), 'true')
    assert.equal(await page.locator('.landing-flow-text a').count(), 4)
    await overflow(page, 'short viewport')
    await context.close()
  }

  // 휴대폰 하단 버튼: 첫 화면 버튼이 사라지면 나타나고, 마지막 버튼이 보이면 물러난다. 버튼 밖은 뒤 내용이 눌린다.
  for (const [width, height] of [[320, 568], [390, 664], [767, 1024], [768, 1024]]) {
    const { page, context } = await setup({ width, height })
    const bar = page.locator('[data-sticky-cta]'), phone = width < 768
    assert.equal(await bar.isVisible(), false, `${width}: hidden at the top`)
    await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('[data-sticky-cta]').dataset.stickyCta === 'true')
    await page.waitForTimeout(400)
    assert.equal(await bar.isVisible(), phone, `${width}: shown on phones only`)
    if (phone) {
      const hit = await bar.evaluate(node => { const link = node.querySelector('a'), r = link.getBoundingClientRect(), at = y => document.elementFromPoint(innerWidth / 2, y); return { button: link.contains(at(r.top + r.height / 2)), above: node.contains(at(r.top - 16)), bottom: innerHeight - r.bottom } })
      assert.deepEqual([hit.button, hit.above], [true, false]); assert.ok(hit.bottom >= 12)
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-sticky-cta]')).visibility === 'hidden')
      await page.locator('.creator-voices').evaluate(node => node.scrollIntoView({ behavior: 'instant' }))
      await bar.locator('a').click()
      await page.waitForURL('**/dashboard')
    }
    await context.close()
  }

  // 작가 피드백은 화살표와 키보드로 넘긴다.
  {
    const { page, context } = await setup()
    const list = page.locator('.creator-voices-list')
    await list.scrollIntoViewIfNeeded()
    assert.equal(await page.locator('.creator-voices-arrow').first().isDisabled(), true)
    await page.locator('.creator-voices-arrow').last().click()
    await page.waitForFunction(() => document.querySelector('.creator-voices-list').scrollLeft > 300)
    assert.equal(await page.locator('.creator-voices-arrow').first().isDisabled(), false)
    await context.close()
  }

  // 헤더, 첫 화면 버튼, 작업 과정 링크, 언어 바꾸기
  {
    const { page, context } = await setup({ width: 390 })
    for (const lang of ['en', 'ja', 'zh', 'ko']) {
      await page.locator('footer .language-picker select').selectOption(lang)
      assert.equal(await page.locator('html').getAttribute('lang'), lang)
      await overflow(page, 'switch ' + lang)
    }
    for (const [selector, path] of [['.landing-hero-actions > button:first-child', '/dashboard'], ['#site-mobile-menu a[href="/service"]', '/service'], ['#site-mobile-menu a[href="/login"]', '/login'], ['.landing-flow-text a[href="/generate"]', '/login?next=%2Fgenerate%3F']]) {
      await page.goto(base + '/', { waitUntil: 'networkidle' })
      if (selector.startsWith('#site-mobile-menu')) await page.locator('.site-mobile-menu > button').click()
      await page.locator(selector).first().click()
      await page.waitForURL(url => url.pathname + url.search === path)
    }
    for (const path of ROUTES.slice(1)) {
      await page.goto(base + '/', { waitUntil: 'networkidle' })
      await page.locator(`.landing-flow-text a[href="${path}"]`).click()
      await page.waitForURL('**' + path)
    }
    await context.close()
  }

  }

  assert.deepEqual(errors, [])
  assert.deepEqual(consoleErrors, [])
  await fs.writeFile(dir + '/checks.json', JSON.stringify({ responsiveLocaleCases: cases, workflowStepChecks: cases * 4, reducedMotionCases: 8, ogqStates: 3, runtimeErrors: errors, consoleErrors }, null, 2))
  console.log(`PASS: ${cases} viewport/locale cases, ${cases * 4} workflow steps; demo, pause, 8 reduced-motion cases, OGQ states and navigation.`)
} finally { await browser.close() }
