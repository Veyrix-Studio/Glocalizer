import type { ReactNode, Ref } from 'react'
import { accountCopy } from '../i18n/account'
import { useSiteLang } from '../i18n/LanguageContext'
import Button from './Button'

/** 설정 화면의 한 구역. 상자 없이 위쪽 선으로 나눈다. action은 제목 오른쪽에 놓이는 단추나 스위치. */
export function AccountCard({ title, description, action, children, sectionRef }: { title: string; description?: ReactNode; action?: ReactNode; children?: ReactNode; sectionRef?: Ref<HTMLElement> }) {
  return (
    <section ref={sectionRef} className="account-section" aria-label={title}>
      <header>
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

export function CardSkeleton({ label, rows = 2 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className="account-skeleton">
      {Array.from({ length: rows }, (_, index) => <span key={index} />)}
    </div>
  )
}

export function CardLoadFailed({ onRetry, message }: { onRetry: () => void; message?: string }) {
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  return (
    <div role="alert" className="account-failed">
      <span>{message ?? t.accountLoadFailed}</span>
      <Button type="button" onClick={onRetry} variant="outline" size="sm">{t.accountSessionsRetry}</Button>
    </div>
  )
}
