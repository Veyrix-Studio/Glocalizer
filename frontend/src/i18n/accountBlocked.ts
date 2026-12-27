import type { SiteLang } from './translations'

interface BlockedCopy { title: string; support: string; close: string; until: (date: string) => string; indefinite: string }

export const accountBlockedCopy: Record<SiteLang, BlockedCopy> = {
  ko: {
    title: '이용이 제한된 계정이에요',
    support: '고객지원에 문의하기',
    close: '닫기',
    until: date => `이 계정은 ${date}까지 이용할 수 없어요. 궁금한 점은 고객지원으로 문의해주세요.`,
    indefinite: '지금은 이 계정으로 이용할 수 없어요. 궁금한 점은 고객지원으로 문의해주세요.',
  },
  en: {
    title: 'This account is restricted',
    support: 'Contact support',
    close: 'Close',
    until: date => `This account can't be used until ${date}. If you have questions, please contact support.`,
    indefinite: 'This account can\'t be used right now. If you have questions, please contact support.',
  },
  ja: {
    title: '利用が制限されているアカウントです',
    support: 'サポートに問い合わせる',
    close: '閉じる',
    until: date => `このアカウントは${date}まで利用できません。ご不明な点はサポートまでお問い合わせください。`,
    indefinite: '現在、このアカウントは利用できません。ご不明な点はサポートまでお問い合わせください。',
  },
  zh: {
    title: '此账号已被限制使用',
    support: '联系客服',
    close: '关闭',
    until: date => `此账号在${date}之前无法使用。如有疑问，请联系客服。`,
    indefinite: '此账号目前无法使用。如有疑问，请联系客服。',
  },
}

export function accountBlockedMessage(lang: SiteLang, until: string | null): string {
  const copy = accountBlockedCopy[lang]
  if (!until) return copy.indefinite
  return copy.until(new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(until)))
}
