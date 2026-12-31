// 화면 코드를 내려받지 못했을 때의 재시도·새로고침 규칙을 확인한다. Node가 타입만 지우고 .ts를 바로 읽는다.
import assert from 'node:assert/strict'
import { loadPage } from '../src/lib/chunkRetry.ts'

const chunkError = () => new TypeError('Failed to fetch dynamically imported module: https://x/a.js')
const cssError = () => new Error('Unable to preload CSS for /assets/a.css')

function fakeBrowser({ online = true, unsaved = false, storage, now = 1_000_000 } = {}) {
  const saved = new Map()
  const browser = {
    reloads: 0,
    time: now,
    online: () => online,
    hasUnsavedWork: () => unsaved,
    now: () => browser.time,
    storage: storage ?? (() => ({ getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) })),
    reload: () => { browser.reloads += 1 },
  }
  return browser
}

/** 앞에서부터 하나씩 실패하고, 실패가 떨어지면 'page'를 돌려주는 불러오기. */
function loader(...errors) {
  const load = () => {
    load.calls += 1
    const error = errors.shift()
    return error ? Promise.reject(error) : Promise.resolve('page')
  }
  load.calls = 0
  return load
}

/** 새로고침을 기다리는 동안에는 끝나지 않아야 한다. */
const pending = async (promise) => (await Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve('pending'), 20))])) === 'pending'

let browser = fakeBrowser()
let load = loader()
assert.equal(await loadPage(load, browser), 'page')
assert.equal(load.calls, 1)

load = loader(chunkError())
assert.equal(await loadPage(load, browser), 'page', '한 번 실패하면 다시 받는다')
assert.equal(load.calls, 2)
assert.equal(browser.reloads, 0)

assert.ok(await pending(loadPage(loader(chunkError(), chunkError()), browser)), '두 번 실패하면 새로고침을 기다린다')
assert.equal(browser.reloads, 1)

browser.time += 30_000
await assert.rejects(loadPage(loader(chunkError(), chunkError()), browser), TypeError, '방금 새로고침했으면 오류 화면으로 넘긴다')
assert.equal(browser.reloads, 1)

browser.time += 60_000
assert.ok(await pending(loadPage(loader(chunkError(), chunkError()), browser)), '시간이 지나면 다시 새로고침할 수 있다')
assert.equal(browser.reloads, 2)

// Vite는 실패한 CSS도 받은 것으로 적어 둬, 다시 부르면 스타일 없이 성공한다.
browser = fakeBrowser()
load = loader(cssError())
assert.ok(await pending(loadPage(load, browser)), 'CSS 실패는 다시 부르지 않고 새로고침한다')
assert.equal(load.calls, 1)
assert.equal(browser.reloads, 1)

browser = fakeBrowser({ online: false })
await assert.rejects(loadPage(loader(chunkError(), chunkError()), browser), TypeError, '연결이 끊기면 새로고침하지 않는다')
assert.equal(browser.reloads, 0)

// 새로고침하면 저장 중인 작업이 끊긴다. 확인창에서 취소하면 불러오는 화면에 멈추기도 한다.
browser = fakeBrowser({ unsaved: true })
await assert.rejects(loadPage(loader(chunkError(), chunkError()), browser), TypeError, '저장 안 된 작업이 있으면 새로고침하지 않는다')
assert.equal(browser.reloads, 0)

browser = fakeBrowser({ storage: () => { throw new Error('blocked') } })
await assert.rejects(loadPage(loader(chunkError(), chunkError()), browser), TypeError, '기록할 수 없으면 새로고침을 반복하지 않게 그만둔다')
assert.equal(browser.reloads, 0)

browser = fakeBrowser()
load = loader(new ReferenceError('x is not defined'))
await assert.rejects(loadPage(load, browser), ReferenceError, '코드 자체의 오류는 그대로 던진다')
assert.equal(load.calls, 1)
assert.equal(browser.reloads, 0)

console.log('chunk retry check passed')
