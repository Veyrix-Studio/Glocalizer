export const number = new Intl.NumberFormat('ko')
export const won = (amount: number) => `${number.format(amount)}원`

const dateTime = new Intl.DateTimeFormat('ko', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' })
const dateOnly = new Intl.DateTimeFormat('ko', { dateStyle: 'medium', timeZone: 'Asia/Seoul' })
export const formatDateTime = (value: string | null) => (value ? dateTime.format(new Date(value)) : '-')
export const formatDate = (value: string) => dateOnly.format(new Date(value))

/** '2026-12-28' → '12월 28일' */
export function dayLabel(date: string) {
  const [, month, day] = date.split('-').map(Number)
  return `${month}월 ${day}일`
}

const PLAN_NAMES: Record<string, string> = { creator: '크리에이터' }
export const planName = (plan: string) => PLAN_NAMES[plan] ?? plan
