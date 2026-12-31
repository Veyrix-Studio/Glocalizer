import { useSearchParams } from 'react-router-dom'

export const PROJECT_KINDS = ['all', 'localization', 'generation'] as const
export const PROJECT_STATUSES = ['all', 'active', 'draft', 'running', 'editing', 'completed', 'attention'] as const
export const PROJECT_SORTS = ['newest', 'oldest', 'name', 'custom'] as const
type FilterKey = 'q' | 'kind' | 'status' | 'sort' | 'folder'

/** 작업 목록의 검색과 조건. 주소에 남겨서 새로고침하거나 뒤로 가도 그대로다. */
export function useProjectFilters() {
  const [params, setParams] = useSearchParams()
  const folder = params.get('folder') ?? 'all'
  const requestedSort = params.get('sort')
  const q = params.get('q') ?? ''
  const kind = PROJECT_KINDS.find(value => value === params.get('kind')) ?? 'all'
  const status = PROJECT_STATUSES.find(value => value === params.get('status')) ?? 'all'
  const sort = PROJECT_SORTS.find(value => value === params.get('sort')) ?? 'newest'

  const set = (changes: Partial<Record<FilterKey, string>>) => {
    setParams(current => {
      const next = new URLSearchParams(current)
      for (const [key, value] of Object.entries(changes)) {
        if (!value || value === 'all' || (key === 'sort' && value === 'newest')) next.delete(key)
        else next.set(key, value)
      }
      return next
    }, { replace: true })
  }
  const clear = () => set({ q: '', kind: '', status: '', sort: '' })

  return { folder, requestedSort, q, kind, status, sort, filtered: Boolean(q || kind !== 'all' || status !== 'all' || sort !== 'newest'), set, clear }
}
