import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react'
import type { QaCopy } from '../../i18n/qa'
import type { QaSeverity } from '../../types/qa'
import { severityHint, severityLabel, type QaVerdict } from './qaReport'

const STYLE: Record<QaSeverity, { icon: typeof CheckCircle2; className: string }> = {
  pass: { icon: CheckCircle2, className: 'border-line bg-surface text-brand-dark' },
  review: { icon: AlertCircle, className: 'border-line bg-surface text-warn' },
  fail: { icon: XCircle, className: 'border-danger/40 bg-surface text-danger' },
}

/** 색만으로 구분하지 않도록 아이콘과 글자(PASS/REVIEW/FAIL)를 항상 같이 보여준다. */
export default function SeverityBadge({ severity, copy, className = '' }: { severity: QaSeverity; copy: QaCopy; className?: string }) {
  const { icon: Icon, className: tone } = STYLE[severity]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold ${tone} ${className}`} title={severityHint(severity, copy)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {severityLabel(severity, copy)}
    </span>
  )
}

/** 판정 또는 "검사 전"(처리 중이라 서버가 아직 검사하지 않는 이미지). */
export function VerdictBadge({ verdict, copy, className = '' }: { verdict: QaVerdict; copy: QaCopy; className?: string }) {
  if (verdict !== 'pending') return <SeverityBadge severity={verdict} copy={copy} className={className} />
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-bold text-sub ${className}`} title={copy.qaPendingHint}>
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      {copy.qaPending}
    </span>
  )
}
