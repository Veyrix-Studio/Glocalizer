import { useNavigate } from 'react-router-dom'
import { PROJECT_KINDS, useProjectFilters } from '../hooks/useProjectFilters'
import { cloudCopy } from '../i18n/cloud'
import { experienceCopy } from '../i18n/experience'
import { useSiteLang } from '../i18n/LanguageContext'
import { studioCopy } from '../i18n/studio'
import { filterProjects } from '../lib/projectLibrary'
import { useProjects } from '../store/ProjectsContext'
import Button from './Button'
import { PartialFailure, ProjectSummary, ProjectTools } from './ProjectControls'
import ProjectGrid, { ProjectsLoading, ProjectsMessage } from './ProjectGrid'

/** 보관함의 완료한 작업 목록 */
export default function ProjectLibrary() {
  const { t, lang } = useSiteLang()
  const tCloud = cloudCopy(lang)
  const copy = experienceCopy[lang]
  const navigate = useNavigate()
  const filters = useProjectFilters()
  const { projects, loading, failed, refresh } = useProjects()
  const { q, kind, status, sort } = filters
  const visible = filterProjects(projects, { archive: true, q, kind, status, sort }, lang)

  return (
    <div className="project-library">
      <div className="project-library-bar">
        <div className="project-kinds" role="group" aria-label={copy.kind}>
          {PROJECT_KINDS.map(value => <button key={value} type="button" aria-pressed={kind === value} onClick={() => filters.set({ kind: value })}>{copy[value]}</button>)}
        </div>
        <ProjectTools filters={filters} />
      </div>
      <PartialFailure />
      <ProjectSummary filters={filters} count={visible.length} running={0} />
      {loading && !projects.length ? <ProjectsLoading />
        : failed.length === 2 && !projects.length ? <ProjectsMessage role="alert" title={tCloud.cloudListFailed} hint={studioCopy[lang].failedHint} action={<Button variant="outline" onClick={refresh}>{copy.retry}</Button>} />
          : visible.length ? <ProjectGrid projects={visible} />
            : filters.filtered ? <ProjectsMessage title={copy.noMatches} action={<Button variant="outline" onClick={filters.clear}>{copy.reset}</Button>} />
              : <ProjectsMessage title={tCloud.cloudEmptyArchive} action={<Button variant="outline" onClick={() => navigate('/dashboard')}>{t.navWorkspace}</Button>} />}
    </div>
  )
}
