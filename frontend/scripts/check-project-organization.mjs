import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const user = { id: randomUUID(), email: 'folders@example.test', name: 'Creator', signupMethod: 'email', hasPassword: true }
const folder = randomUUID(), second = randomUUID(), a = randomUUID(), b = randomUUID(), c = randomUUID()
const ak = `localization:${a}`, bk = `generation:${b}`, ck = `localization:${c}`
const errors = []
const state = {
  organization: { version: 0, folders: [{ id: folder, name: '토끼' }, { id: second, name: '곰돌이' }], assignments: { [ak]: folder, [bk]: folder }, views: {} },
  fail: false, posts: [], generationPosts: [], draftPosts: [], generation: [],
}
const cloud = (id, name, day) => ({ id, name, status: 'created', resultReady: false, imageCount: 1, targetLanguages: ['en'], createdAt: `2026-12-${day}T00:00:00Z`, thumbnailUrl: null })
const generated = { id: b, name: 'Rabbit greetings', prompt: 'Rabbit', status: 'completed', confirmed: true, created_at: '2026-12-20T00:00:00Z', images: [{ id: randomUUID(), slot: 0, status: 'completed', caption: '', prompt: '', url: null }], referenceUrl: null }
state.generation = [generated]
const keys = page => page.locator('[data-project-key]').evaluateAll(nodes => nodes.map(node => node.dataset.projectKey))
async function until(check, label) {
  for (let i = 0; i < 100; i++) { if (await check()) return; await new Promise(resolve => setTimeout(resolve, 50)) }
  assert.fail(label)
}
async function setup(width = 1440, lang = 'ko') {
  const context = await browser.newContext({ viewport: { width, height: 980 }, reducedMotion: 'reduce' })
  await context.addInitScript(({ user, lang }) => {
    localStorage.setItem('glocalizer:siteLang', lang)
    localStorage.setItem('glocalizer:authToken', 'organization-fixture')
    localStorage.setItem('glocalizer:authUser', JSON.stringify(user))
  }, { user, lang })
  await context.route('https://**/*', route => route.abort())
  await context.route('**/api/v1/**', async route => {
    const request = route.request(), path = new URL(request.url()).pathname.replace('/api/v1', ''), method = request.method()
    const reply = (data, status = 200) => route.fulfill({ status, json: data })
    if (method === 'OPTIONS') return reply({})
    if (path === '/auth/me') return reply({ user })
    if (path === '/library' && method === 'GET') return reply(state.organization)
    if (path === '/library' && method === 'POST') {
      const input = request.postDataJSON(); state.posts.push(input)
      if (state.fail) return reply({ error: { code: 'INTERNAL_ERROR' } }, 500)
      if (input.version !== state.organization.version) return reply({ error: { code: 'LIBRARY_CONFLICT' } }, 409)
      const data = state.organization
      if (input.action === 'create') data.folders.push({ id: randomUUID(), name: input.name })
      if (input.action === 'rename') data.folders.find(item => item.id === input.folderId).name = input.name
      if (input.action === 'view') data.views[input.scope] = { ...data.views[input.scope], sort: input.sort, ...(input.keys ? { keys: input.keys } : {}) }
      if (input.action === 'move') {
        if (input.folderId) data.assignments[input.key] = input.folderId
        else delete data.assignments[input.key]
      }
      if (input.action === 'delete') {
        data.folders = data.folders.filter(item => item.id !== input.folderId)
        for (const [key, value] of Object.entries(data.assignments)) if (value === input.folderId) delete data.assignments[key]
        delete data.views[input.folderId]
      }
      data.version++
      return reply(data)
    }
    if (path === '/projects') return reply({ projects: [cloud(a, 'Rabbit spring', 19), cloud(c, 'Unfiled project', 21)] })
    if (path === '/generation/projects' && method === 'GET') return reply({ projects: state.generation })
    if (path === '/generation/projects' && method === 'POST') {
      const body = request.postDataJSON(); state.generationPosts.push(body)
      const project = { ...generated, id: randomUUID(), name: 'New rabbit', status: 'active', prompt: body.prompt, images: [], confirmed: false }
      state.generation.push(project)
      if (body.folderId) state.organization.assignments[`generation:${project.id}`] = body.folderId
      state.organization.version++
      return reply(project, 201)
    }
    if (/^\/generation\/projects\/[^/]+$/.test(path)) return reply(state.generation.find(project => project.id === path.split('/').at(-1)))
    if (path.endsWith('/images')) return reply({ id: randomUUID() }, 202)
    if (path === '/generation/config') return reply({ enabled: true })
    if (path === '/projects/drafts' && method === 'POST') {
      const body = request.postDataJSON(); state.draftPosts.push(body)
      return reply({ projectId: randomUUID(), projectToken: 'account', assets: [] }, 201)
    }
    if (path.endsWith('/workspace')) return reply({ projectId: a, projectToken: 'account', resultReady: false, selectedClientIds: [], files: [], results: { assets: [], targetLanguages: [] }, status: { projectId: a, status: 'created', assets: [] } })
    return reply({})
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  return { page, context }
}
const selectFolder = (page, name) => page.locator('.project-folders').getByRole('button', { name, exact: true }).click()
async function action(page, key, name, dialog = false) {
  const card = page.locator(`[data-project-key="${key}"]`)
  await card.locator('.project-card-menu > button').click()
  await card.getByRole('button', { name, exact: true }).click()
  if (dialog) await page.getByRole('dialog').waitFor()
}
async function waitKeys(page, expected) { await until(async () => JSON.stringify(await keys(page)) === JSON.stringify(expected), `Expected order ${expected}`) }
await mkdir('/tmp/glocalizer-project-organization', { recursive: true })
try {
  const { page, context } = await setup()
  await page.goto(base + '/dashboard')
  await waitKeys(page, [ck, bk, ak])
  await selectFolder(page, '토끼')
  await waitKeys(page, [bk, ak])
  await page.getByLabel('프로젝트 검색', { exact: true }).fill('spring')
  await waitKeys(page, [ak])
  await action(page, ak, '순서 변경')
  await waitKeys(page, [bk, ak])
  await until(async () => await page.getByLabel('프로젝트 검색', { exact: true }).inputValue() === '', 'Filters cleared for order editing')
  assert.equal(await page.locator('[data-order-key]').evaluateAll(nodes => nodes.find(node => node === document.activeElement)?.dataset.orderKey), ak)
  await page.getByRole('button', { name: 'Rabbit spring: 앞으로 이동', exact: true }).focus()
  await page.keyboard.press('Enter')
  await waitKeys(page, [ak, bk])
  await page.getByRole('button', { name: '취소', exact: true }).click()
  await waitKeys(page, [ak])
  await until(async () => await page.getByLabel('프로젝트 검색', { exact: true }).inputValue() === 'spring', 'Cancel restores filters')
  assert.equal(state.posts.filter(post => post.action === 'view').length, 0, 'Cancel never writes')
  await action(page, ak, '순서 변경')
  await page.getByRole('button', { name: 'Rabbit spring: 앞으로 이동', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await until(async () => await page.locator('.project-order-bar').count() === 0, 'Order saved')
  assert.deepEqual(state.organization.views[folder], { sort: 'custom', keys: [ak, bk] })
  const device = await setup(320)
  await device.page.goto(base + '/dashboard?folder=' + folder)
  await waitKeys(device.page, [ak, bk])
  assert.equal(await device.page.getByLabel('정렬', { exact: true }).inputValue(), 'custom')
  assert.equal(await device.page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false)
  await device.page.screenshot({ path: '/tmp/glocalizer-project-organization/mobile.png', fullPage: true })
  await action(device.page, ak, '순서 변경')
  await device.page.getByRole('button', { name: 'Rabbit spring: 뒤로 이동', exact: true }).click()
  await waitKeys(device.page, [bk, ak])
  assert.equal(await device.page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, '320px order controls fit')
  await device.page.screenshot({ path: '/tmp/glocalizer-project-organization/mobile-order.png', fullPage: true })
  await device.page.getByRole('button', { name: '취소', exact: true }).click()
  await device.context.close()
  await page.locator('.dashboard-nav').getByRole('button', { name: /^전체/ }).click()
  await waitKeys(page, [ck, bk, ak])
  await action(page, ak, '순서 변경')
  await page.locator(`[data-order-key="${ak}"]`).dragTo(page.locator(`[data-order-key="${ck}"]`))
  await waitKeys(page, [ak, ck, bk])
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await until(() => state.organization.views.all?.keys?.[0] === ak, 'Drag order persisted')
  assert.deepEqual(state.organization.views[folder].keys, [ak, bk], 'Folder order unaffected by global changes')
  await selectFolder(page, '토끼')
  await action(page, ak, '순서 변경')
  state.fail = true
  await page.getByRole('button', { name: 'Rabbit spring: 뒤로 이동', exact: true }).click()
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: '저장하지 못했어요' }).waitFor()
  assert.equal(await page.locator('.project-order-bar').count(), 1, 'Failed save retains draft')
  state.fail = false
  state.organization.version++ // Another device changes the library while this draft is open.
  await page.getByRole('button', { name: '완료', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: '다른 기기' }).waitFor()
  assert.deepEqual(state.organization.views[folder].keys, [ak, bk], 'Stale save cannot overwrite')
  await action(page, ak, '폴더로 이동', true)
  await page.locator('#project-folder').selectOption(second)
  await page.getByRole('dialog').getByRole('button', { name: '저장', exact: true }).click()
  await waitKeys(page, [bk])
  await selectFolder(page, '곰돌이')
  await waitKeys(page, [ak])
  await page.locator('.project-folders').getByRole('button', { name: '폴더 추가', exact: true }).click()
  await page.locator('#folder-name').fill('고양이')
  await page.getByRole('dialog').getByRole('button', { name: '저장', exact: true }).click()
  await until(() => state.organization.folders.some(item => item.name === '고양이'), 'Folder created')
  const bear = page.locator('.folder-row').filter({ hasText: '곰돌이' })
  await bear.locator('.folder-menu > button').click()
  await bear.getByRole('button', { name: '폴더 이름 변경', exact: true }).click()
  await page.locator('#folder-name').fill('곰과 친구들')
  await page.getByRole('dialog').getByRole('button', { name: '저장', exact: true }).click()
  await selectFolder(page, '곰과 친구들')
  const renamed = page.locator('.folder-row').filter({ hasText: '곰과 친구들' })
  await renamed.locator('.folder-menu > button').click()
  await renamed.getByRole('button', { name: '폴더 삭제', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '폴더 삭제', exact: true }).click()
  await until(() => !state.organization.folders.some(item => item.id === second), 'Folder deleted')
  await selectFolder(page, '미분류')
  await waitKeys(page, [ck, ak])
  await selectFolder(page, '토끼')
  await waitKeys(page, [bk])
  await page.reload()
  await waitKeys(page, [bk])
  await page.screenshot({ path: '/tmp/glocalizer-project-organization/desktop.png', fullPage: true })
  // Real generation form must carry the folder until its POST, even after leaving the dashboard.
  await page.locator('.dashboard-starts button').first().click()
  await page.locator('#character-prompt').fill('A rabbit with a red scarf')
  await page.getByRole('button', { name: '대표 캐릭터 만들기', exact: true }).click()
  await until(() => state.generationPosts.length === 1, 'Generation created')
  assert.equal(state.generationPosts[0].folderId, folder)
  await context.close()
  // Real localization upload/autosave path carries the folder in the first draft POST.
  const localize = await setup()
  await localize.page.goto(base + '/dashboard?folder=' + folder)
  await localize.page.locator('.dashboard-starts button').nth(1).click()
  await localize.page.locator('input[type="file"]').setInputFiles({ name: 'rabbit.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jCTkAAAAASUVORK5CYII=', 'base64') })
  await until(() => state.draftPosts.length > 0, 'Localization draft autosaved')
  assert.equal(state.draftPosts[0].folderId, folder)
  await localize.context.close()
  for (const [width, lang] of [[320, 'ko'], [390, 'en'], [768, 'ja'], [1440, 'zh']]) {
    const fixture = await setup(width, lang)
    await fixture.page.goto(base + '/dashboard?folder=' + folder)
    await until(async () => await fixture.page.locator('.project-card').count() > 0, 'Localized folder loaded')
    assert.equal(await fixture.page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${width} ${lang} overflow`)
    await fixture.context.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS: Chrome folder CRUD, move/unfile, filter cancel, button and drag reorder, independent scope persistence, second device restore, failure/retry, conflict, generation/localization auto-filing, mobile and four locales.')
} finally { await browser.close() }
