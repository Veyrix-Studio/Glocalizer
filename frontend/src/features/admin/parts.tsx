import type { ReactNode } from 'react'
import Button from '../../components/Button'
import StateNotice from '../../components/StateNotice'
import type { Paged } from './adminApi'
import { number } from './format'

export function DataState({ loading, error, hasData, onRetry, children }: { loading: boolean; error: string | null; hasData: boolean; onRetry: () => void; children: ReactNode }) {
  if (error) return <StateNotice error action={<Button size="sm" variant="outline" onClick={onRetry}>다시 시도</Button>}>{error}</StateNotice>
  if (!hasData) return <p role="status" className="adm-note">불러오고 있어요.</p>
  return <div className="adm-data" aria-busy={loading}>{children}</div>
}

export function Pager({ page, pageSize, total, disabled, onPage }: Paged & { disabled: boolean; onPage: (page: number) => void }) {
  const last = Math.max(1, Math.ceil(total / pageSize))
  return (
    <nav className="adm-pager" aria-label="쪽 이동">
      <p>전체 {number.format(total)}개, {number.format(page)} / {number.format(last)}쪽</p>
      <div>
        <Button size="sm" variant="outline" disabled={disabled || page <= 1} onClick={() => onPage(Math.min(page - 1, last))}>이전</Button>
        <Button size="sm" variant="outline" disabled={disabled || page >= last} onClick={() => onPage(page + 1)}>다음</Button>
      </div>
    </nav>
  )
}
