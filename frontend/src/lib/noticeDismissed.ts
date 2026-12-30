// 닫은 공지의 번호. 예전 고정 공지를 닫으면 '1'이 저장됐고 그 공지가 1번이라 키를 그대로 쓴다. index.html도 같은 키를 읽는다.
const DISMISSED_KEY = 'glocalizer:notice:dev-period'

export function loadDismissedNotice(): string | null {
  try { return localStorage.getItem(DISMISSED_KEY) } catch { return null }
}

export function saveDismissedNotice(version: number) {
  try { localStorage.setItem(DISMISSED_KEY, String(version)) } catch { /* 저장이 막혀 있어도 이번 방문에서는 닫힌다 */ }
}
