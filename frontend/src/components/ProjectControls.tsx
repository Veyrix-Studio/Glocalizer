import { organizationCopy } from '../i18n/organization'
import type { ProjectSort } from '../lib/projectOrganization'
import { ChevronDown, RefreshCw, Search } from 'lucide-react'
import type { useProjectFilters } from '../hooks/useProjectFilters'
import { PROJECT_SORTS } from '../hooks/useProjectFilters'
import { cloudCopy } from '../i18n/cloud'
import { experienceCopy } from '../i18n/experience'
import { useSiteLang } from '../i18n/LanguageContext'
import { studioCopy } from '../i18n/studio'
import { useProjects } from '../store/ProjectsContext'
import Button from './Button'
import StateNotice from './StateNotice'

type Filters = ReturnType<typeof useProjectFilters>

/** 이름 검색, 정렬, 새로고침 */
export function ProjectTools({ filters, sort = filters.sort, onSort, disabled = false }: { filters: Filters; sort?: ProjectSort; onSort?: (sort: ProjectSort) => void; disabled?: boolean }) {
  const { lang } = useSiteLang()
  const { loading, refresh } = useProjects()
  const copy = experienceCopy[lang]
  return (
    <fieldset className="project-tools" disabled={disabled}>
      <label className="project-search">
        <Search aria-hidden="true" />
        <input type="search" aria-label={copy.search} placeholder={studioCopy[lang].search} value={filters.q} onChange={event => filters.set({ q: event.target.value })} />
      </label>
      <label className="project-sort">
        <select aria-label={copy.sort} value={sort} onChange={event => onSort ? onSort(event.target.value as ProjectSort) : filters.set({ sort: event.target.value })}>
          {PROJECT_SORTS.filter(value => onSort || value !== 'custom').map(value => <option key={value} value={value}>{value === 'custom' ? organizationCopy[lang].custom : copy[value]}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
      <button type="button" className="site-icon-button" aria-label={copy.refresh} disabled={loading} onClick={refresh}><RefreshCw className={loading ? 'animate-spin' : ''} aria-hidden="true" /></button>
    </fieldset>
  )
}

/** 몇 개를 찾았는지와 조건 초기화. 조건이 없으면 화면 읽기 프로그램에만 알린다. */
export function ProjectSummary({ filters, count, running }: { filters: Filters; count: number; running: number }) {
  const { lang } = useSiteLang()
  const { loading, projects } = useProjects()
  const copy = experienceCopy[lang]
  return (
    <div className={filters.filtered ? 'project-summary' : 'sr-only'}>
      <p role="status">
        {loading && !projects.length ? cloudCopy(lang).cloudLoading : copy.results.replace('{n}', String(count))}
        {running > 0 && <span className="sr-only"> {copy.inProgress.replace('{n}', String(running))}</span>}
      </p>
      {filters.filtered && <button type="button" onClick={filters.clear}>{copy.reset}</button>}
    </div>
  )
}

/** 현지화와 생성 가운데 한쪽만 불러오지 못했을 때 */
export function PartialFailure() {
  const { lang } = useSiteLang()
  const { projects, failed, loading, refresh } = useProjects()
  const copy = experienceCopy[lang]
  // 보여줄 작업이 하나도 없으면 목록 자리의 큰 안내가 대신한다.
  if (!failed.length || (failed.length === 2 && !projects.length)) return null
  return (
    <StateNotice error className="mt-5" action={<Button variant="outline" size="sm" disabled={loading} onClick={refresh}>{copy.retry}</Button>}>
      <p>{copy.partialFailure}</p>
      <p className="mt-1 text-sm text-sub">{failed.map(kind => copy[kind]).join(', ')}</p>
    </StateNotice>
  )
}
