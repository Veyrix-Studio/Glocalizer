// 화면 코드를 내려받지 못하면 한 번 더 받고, 그래도 안 되면 페이지를 새로 연다.
// 브라우저가 실패한 import를 기억해 두면 다시 불러도 같은 실패라서 새로고침이 필요하다.
import { isChunkLoadError, isCssLoadError } from './monitoringRules.ts'

const RELOADED_AT = 'glocalizer:chunk-reloaded-at'
// 새로 열고도 못 받으면 새로고침을 반복하지 않고 오류 화면을 보여 준다.
const RELOAD_GAP_MS = 60_000

interface Browser {
  online: () => boolean
  hasUnsavedWork: () => boolean
  now: () => number
  storage: () => Pick<Storage, 'getItem' | 'setItem'>
  reload: () => void
}

const realBrowser: Browser = {
  online: () => navigator.onLine,
  // 저장 중인 곳은 beforeunload를 막아 둔다. 같은 신호를 보내 확인하면 확인창 없이 알 수 있다.
  hasUnsavedWork: () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })),
  now: () => Date.now(),
  storage: () => window.sessionStorage,
  reload: () => window.location.reload(),
}

/** 새로고침해도 되면 시각을 적고 true. 적을 수 없으면 반복을 막을 수 없어 false. */
function claimReload(browser: Browser): boolean {
  try {
    const storage = browser.storage()
    if (browser.now() - Number(storage.getItem(RELOADED_AT) ?? 0) < RELOAD_GAP_MS) return false
    storage.setItem(RELOADED_AT, String(browser.now()))
    return true
  } catch {
    return false
  }
}

export async function loadPage<T>(load: () => Promise<T>, browser: Browser = realBrowser): Promise<T> {
  let failure: unknown
  try {
    return await load()
  } catch (error) {
    if (!isChunkLoadError(error)) throw error
    failure = error
  }
  // Vite는 실패한 CSS도 받은 것으로 적어 둬, 다시 부르면 스타일 없이 성공한다. 바로 새로 연다.
  if (!isCssLoadError(failure)) {
    try {
      return await load()
    } catch (error) {
      failure = error
    }
  }
  if (!browser.online() || browser.hasUnsavedWork() || !claimReload(browser)) throw failure
  browser.reload()
  // 새로 열리는 동안 오류 화면 대신 불러오는 화면을 유지한다.
  return new Promise<never>(() => {})
}
