import type { accountCopy } from '../../i18n/account'
import type { SiteLang } from '../../i18n/translations'
import { RequestError, requestErrorMessage } from '../../lib/requestError'

/** 서버 메시지는 한국어라, 인증코드 오류는 화면 언어 문구로 바꿔 보여 준다. */
export function verificationErrorMessage(error: unknown, lang: SiteLang, t: ReturnType<typeof accountCopy>, fallback: string) {
  if (error instanceof RequestError) {
    if (error.code === 'VERIFICATION_CODE_INVALID') return t.accountCodeInvalid
    if (error.code === 'VERIFICATION_CODE_EXPIRED') return t.accountCodeExpired
    if (error.code === 'VERIFICATION_CODE_REQUIRED') return t.accountCodeRequired
  }
  return requestErrorMessage(error, lang, fallback)
}
