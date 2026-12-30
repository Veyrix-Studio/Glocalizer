import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// Run against a local Vite server. Uses bundled Chromium unless CHROME_PATH is set.
const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const errors = []
const names = {
  ko: ['개인정보처리방침', '서비스 이용약관'],
  en: ['Privacy Policy', 'Terms of Service'],
  ja: ['プライバシーポリシー', '利用規約'],
  zh: ['隐私政策', '服务条款'],
}
try {
  for (const width of (process.env.VIEWPORT_WIDTHS ?? '320,375,768,1280').split(',').map(Number)) {
    for (const lang of Object.keys(names)) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 768, isMobile: width < 768 })
      await context.addInitScript(lang => localStorage.setItem('glocalizer:siteLang', lang), lang)
      const page = await context.newPage()
      page.on('pageerror', error => errors.push(error.message))
      for (const [index, path] of ['/privacy', '/terms', '/service'].entries()) {
        await page.goto(base + path, { waitUntil: 'networkidle' })
        if (index < 2) await page.getByRole('heading', { name: names[lang][index], exact: true }).waitFor()
        else await page.locator('.service-page h1').waitFor()
        assert.equal(await page.locator('html').getAttribute('lang'), lang)
        assert.equal(await page.locator('header').count(), 1)
        assert.equal((await page.locator('header').boundingBox()).height, width > 680 ? 72 : 60)
        const phone = width <= 680
        assert.equal(await page.locator('.site-nav').isVisible(), !phone)
        assert.equal(await page.locator('.site-mobile-menu').isVisible(), phone)
        assert.deepEqual(await page.locator('#workspace-nav-panel a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href'))), ['/generate', '/localize', '/caption-suggest', '/review'])
        assert.equal(await page.locator('.site-nav-entry > a[href="/dashboard"]').count(), 1)
        assert.equal(await page.locator('.site-nav-entry > a[href="/service"]').count(), 1)
        assert.deepEqual(await page.locator('#service-nav-panel a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href'))), ['/service#service-workflow', 'https://github.com/Veyrix-Studio/Glocalizer', 'https://www.instagram.com/glocalizer__ogq/'])
        assert.equal(await page.locator('.site-nav-toggle[aria-controls]').count(), 2)
        assert.equal(await page.locator('header a[href="/login"]').count(), 1)
        if (path === '/service') assert.equal(await page.locator('header .site-nav-trigger[aria-current="page"]').count(), 1)

        assert.ok((await page.title()).endsWith(' | Glocalizer'))
        if (index < 2) {
          assert.equal(await page.locator('h1').innerText(), names[lang][index])
          assert.equal(await page.title(), `${names[lang][index]} | Glocalizer`)
          assert.equal(await page.locator('main section').count(), index === 0 ? 8 : 10)
          const links = page.locator('main a[href^="#legal-section-"]')
          assert.equal(await links.count(), index === 0 ? 8 : 10)
          for (const href of await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))) {
            assert.equal(await page.locator(href).count(), 1)
          }
          await links.last().click()
          assert.ok(new URL(page.url()).hash.startsWith('#legal-section-'))
          assert.equal(await page.locator('main a[href^="mailto:"]').count(), 1)
        } else {
          assert.equal(await page.locator('main article').count(), 5)
          // 기능마다 자기 화면으로 가는 링크가 하나씩 있다.
          for (const [href, count] of [['/generate', 1], ['/localize', 1], ['/caption-suggest', 1], ['/review', 1], ['/archive', 1]]) {
            assert.equal(await page.locator(`main a[href="${href}"]`).count(), count)
          }
          assert.equal(await page.locator('details').count(), 6)
          await page.locator('summary').first().click()
          assert.equal(await page.locator('details[open]').count(), 1)
          if (phone) {
            // 휴대폰에서는 햄버거 메뉴 하나에 하위 링크, 로그인, 언어가 모두 있다.
            const toggle = page.locator('.site-mobile-menu > button')
            await toggle.tap()
            assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
            for (const href of ['/dashboard', '/generate', '/localize', '/caption-suggest', '/review', '/service', '/service#service-workflow', '/pricing', '/login']) {
              assert.ok(await page.locator(`#site-mobile-menu a[href="${href}"]`).first().isVisible(), href)
            }
            assert.equal(await page.locator('#site-mobile-menu .language-choice button').count(), 4)
            await page.keyboard.press('Escape')
            assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
          } else for (const name of ['workspace', 'service']) {
            const toggle = page.locator(`button[aria-controls="${name}-nav-panel"]`)
            await (width < 768 ? toggle.tap() : toggle.click())
            assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
            await page.locator(`#${name}-nav-panel a`).first().waitFor({ state: 'visible' })
            await (width < 768 ? toggle.tap() : toggle.click())
            assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
          }
          // SPA hash links must scroll on first and repeated visits, below the sticky header.
          for (let visit = 0; visit < 2; visit++) {
            await page.evaluate(() => scrollTo(0, 0))
            await page.locator(phone ? '.site-mobile-menu > button' : 'button[aria-controls="service-nav-panel"]').click()
            await page.locator(`${phone ? '#site-mobile-menu' : '#service-nav-panel'} a[href="/service#service-workflow"]`).click()
            await page.waitForFunction(() => {
              const heading = document.getElementById('service-workflow')
              const header = document.querySelector('header')
              return heading && header && heading.getBoundingClientRect().top >= header.getBoundingClientRect().bottom && heading.getBoundingClientRect().top < header.getBoundingClientRect().bottom + 50
            })
            assert.equal(await page.locator('.site-nav-toggle[aria-expanded="true"]').count(), 0)
          }
          if (phone) await page.locator('.site-mobile-menu > button').click()
          await page.locator(phone ? '#site-mobile-menu a[href="/service"]' : '.site-nav-entry > a[href="/service"]').click()
          await page.waitForFunction(() => scrollY === 0)
        }
        assert.equal(await page.locator('footer a[href="/privacy"]').innerText(), names[lang][0])
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${path} ${lang} ${width}`)
        if (lang !== 'ko') {
          assert.equal(await page.locator('body').evaluate(node => /[가-힣]/.test(node.innerText.replaceAll('한국어', ''))), false)
          assert.equal(await page.locator('[aria-label]').evaluateAll(nodes => nodes.some(node => /[가-힣]/.test(node.getAttribute('aria-label')))), false)
        }
      }
      await context.close()
    }
  }
  const page = await browser.newPage()
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base + '/privacy', { waitUntil: 'networkidle' })
  for (const lang of ['en', 'ja', 'zh', 'ko']) {
    await page.locator('footer .language-picker select').selectOption(lang)
    assert.equal(await page.locator('h1').innerText(), names[lang][0])
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: names[lang][0], exact: true }).waitFor()
    assert.equal(await page.locator('h1').innerText(), names[lang][0])
  }
  await page.locator('main a[href="/terms"]').click()
  await page.getByRole('heading', { name: names.ko[1], exact: true }).waitFor()
  await page.close()

  const blocked = await browser.newContext()
  await blocked.addInitScript(() => {
    Object.defineProperty(Storage.prototype, 'getItem', { value() { throw new DOMException('Blocked', 'SecurityError') } })
    Object.defineProperty(Storage.prototype, 'setItem', { value() { throw new DOMException('Blocked', 'SecurityError') } })
  })
  const blockedPage = await blocked.newPage()
  blockedPage.on('pageerror', error => errors.push(error.message))
  await blockedPage.goto(base + '/privacy', { waitUntil: 'networkidle' })
  await blockedPage.getByRole('heading', { name: names.ko[0], exact: true }).waitFor()
  await blockedPage.locator('footer .language-picker select').selectOption('en')
  assert.equal(await blockedPage.locator('h1').innerText(), names.en[0])
  assert.deepEqual(errors, [])
  console.log('PASS: 48 locale/route/viewport cases, all language switches and persistence, touch submenu controls, repeated workflow anchor navigation, TOC/FAQ navigation, localized metadata/accessibility, blocked storage, and no runtime errors.')
} finally {
  await browser.close()
}
