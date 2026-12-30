export type LoginMethod = 'google' | 'naver' | 'kakao' | 'email'

// 이 기기에서 마지막으로 성공한 로그인 방법의 이름만 적는다. 이메일이나 계정 정보는 넣지 않는다.
const KEY = 'glocalizer:lastLogin'

export function rememberLoginMethod(method: LoginMethod) {
  try { localStorage.setItem(KEY, method) } catch { /* 표시만 못 할 뿐 로그인에는 영향이 없다 */ }
}

export function lastLoginMethod(): LoginMethod | null {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'google' || value === 'naver' || value === 'kakao' || value === 'email' ? value : null
  } catch { return null }
}

export function forgetLoginMethod() {
  try { localStorage.removeItem(KEY) } catch { /* 지울 것이 없다 */ }
}
