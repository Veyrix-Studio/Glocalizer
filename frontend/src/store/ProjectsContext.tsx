import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { cloudCopy } from '../i18n/cloud'
import { useSiteLang } from '../i18n/LanguageContext'
import { listCloudProjects, type CloudProject } from '../lib/api'
import { generationRequest, type GenerationProject } from '../lib/generationApi'
import { isUnread, loadRead, projectAlerts, saveRead, type ProjectAlert } from '../lib/projectAlerts'
import { libraryProjects, type LibraryProject, type ProjectKind } from '../lib/projectLibrary'
import { requestErrorMessage } from '../lib/requestError'
import { useAuth } from './AuthContext'
import { useUploads } from './uploads'

interface ProjectsState {
  projects: LibraryProject[]
  loading: boolean
  failed: ProjectKind[]
  refresh: () => void
  /** 서버에 이미 반영한 변경을 다시 받기 전에 화면에 먼저 옮긴다. */
  applyRename: (project: LibraryProject, name: string) => void
  applyDelete: (project: LibraryProject) => void
  /** 지금 여는 중인 작업의 key. */
  opening: string | null
  open: (project: LibraryProject) => Promise<void>
  alerts: ProjectAlert[]
  read: ReadonlySet<string>
  unread: number
  markAllRead: () => void
}

const ProjectsContext = createContext<ProjectsState | null>(null)

// 작업 목록을 보여주는 화면은 자주, 알림 점만 보이는 나머지 화면은 드물게 새로 받는다.
const LIBRARY_PATHS = ['/dashboard', '/archive']
const LIBRARY_POLL_MS = 10_000
const BACKGROUND_POLL_MS = 30_000
const BACKGROUND_STALE_MS = 60_000

/** 작업 목록을 한곳에서 받아 대시보드, 보관함, 헤더의 알림이 함께 쓴다. */
export function ProjectsProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth()
  const { lang } = useSiteLang()
  const { openCloudProject, flushCloudWork, projectStatus, resultReady } = useUploads()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const userId = user?.id
  const inLibrary = LIBRARY_PATHS.includes(pathname)

  const [localized, setLocalized] = useState<CloudProject[]>([])
  const [generated, setGenerated] = useState<GenerationProject[]>([])
  const [loading, setLoading] = useState(Boolean(token))
  const [failed, setFailed] = useState<ProjectKind[]>([])
  const [tick, setTick] = useState(0)
  const [opening, setOpening] = useState<string | null>(null)
  const [read, setRead] = useState<ReadonlySet<string>>(new Set())
  // 저장이 막힌 브라우저에서도 이번 방문 동안은 읽은 소식을 기억한다.
  const readThisVisit = useRef<{ userId: string; ids: ReadonlySet<string> } | null>(null)
  const requestedAt = useRef(0)
  const inFlight = useRef(false)
  const returnedAt = useRef(0)
  const openLock = useRef(false)
  const tokenRef = useRef(token)
  tokenRef.current = token

  const refresh = useCallback(() => setTick(value => value + 1), [])

  const rememberRead = useCallback((owner: string, ids: ReadonlySet<string>) => {
    readThisVisit.current = { userId: owner, ids }
    setRead(ids)
    saveRead(owner, ids)
  }, [])

  useEffect(() => {
    setLocalized([])
    setGenerated([])
    // 목록을 다 받기 전이나 한쪽이 실패했을 때도 전에 읽은 소식은 읽은 것으로 둔다.
    const known = userId ? loadRead(userId) : null
    readThisVisit.current = userId && known ? { userId, ids: new Set(known) } : null
    setRead(new Set(known ?? []))
  }, [userId])

  useEffect(() => {
    let active = true
    if (!token || !userId) { setFailed([]); setLoading(false); return }
    setLoading(true)
    requestedAt.current = Date.now()
    inFlight.current = true
    void Promise.allSettled([listCloudProjects(), generationRequest<{ projects: GenerationProject[] }>(token, '/projects')])
      .then(([cloud, generation]) => {
        if (!active) return
        // 받지 못한 쪽은 전에 받은 목록을 그대로 둔다. 비우면 카드가 사라지고 진행 중인 작업도 더 확인하지 않는다.
        if (cloud.status === 'fulfilled') setLocalized(cloud.value.projects ?? [])
        if (generation.status === 'fulfilled') setGenerated(generation.value.projects ?? [])
        setFailed([...(cloud.status === 'rejected' ? ['localization' as const] : []), ...(generation.status === 'rejected' ? ['generation' as const] : [])])
        if (cloud.status === 'fulfilled' && generation.status === 'fulfilled') {
          // 이 기기에서 처음이면 예전 작업이 한꺼번에 새 소식으로 뜨지 않게 모두 읽은 것으로 시작한다.
          const ids = projectAlerts(libraryProjects(cloud.value.projects ?? [], generation.value.projects ?? [])).map(alert => alert.id)
          const visit = readThisVisit.current
          const known = loadRead(userId) ?? (visit?.userId === userId ? [...visit.ids] : null)
          rememberRead(userId, new Set(known ? ids.filter(id => known.includes(id)) : ids))
        }
      }).finally(() => { if (active) { inFlight.current = false; setLoading(false) } })
    return () => { active = false }
  }, [token, userId, tick, rememberRead])

  // 지금 작업의 상태가 받아 둔 목록과 다르면 한 번 새로 받는다. 저장된 작업을 다시 열었을 뿐이면 목록과 같아서 받지 않는다.
  const workId = projectStatus?.projectId
  const workStatus = projectStatus?.status
  const checkedWork = useRef('')
  useEffect(() => {
    if (!token || loading || !workId) return
    const listed = localized.find(project => project.id === workId)
    if (listed?.status === workStatus && listed?.resultReady === resultReady) return
    const work = `${workId}:${workStatus}:${resultReady}`
    if (checkedWork.current === work) return
    checkedWork.current = work
    refresh()
  }, [token, loading, localized, workId, workStatus, resultReady, refresh])

  // 화면을 옮기거나 다시 돌아왔을 때. 목록 화면이 아니면 오래된 값일 때만 새로 받는다.
  useEffect(() => {
    if (!token) return
    const refreshIfNeeded = (onReturn: boolean) => {
      const age = Date.now() - requestedAt.current
      if (inLibrary ? onReturn || age > 1000 : age > BACKGROUND_STALE_MS) refresh()
    }
    refreshIfNeeded(false)
    const onVisible = () => {
      // 창으로 돌아오면 focus와 visibilitychange가 잇달아 온다. 한 번만 받는다.
      if (document.visibilityState !== 'visible' || Date.now() - returnedAt.current < 1000) return
      returnedAt.current = Date.now()
      refreshIfNeeded(true)
    }
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    return () => { window.removeEventListener('focus', onVisible); document.removeEventListener('visibilitychange', onVisible) }
  }, [token, pathname, inLibrary, refresh])

  const projects = useMemo(() => libraryProjects(localized, generated), [localized, generated])
  const running = projects.some(project => !project.archived && project.status === 'running')

  // Read-only polling follows running jobs without repeating any creation requests.
  useEffect(() => {
    if (!token || !running) return
    const interval = window.setInterval(() => {
      // 받는 중에 다시 부르면 앞 결과를 버리게 된다. 느린 연결에서는 목록이 영영 바뀌지 않는다.
      if (document.visibilityState === 'visible' && !inFlight.current) refresh()
    }, inLibrary ? LIBRARY_POLL_MS : BACKGROUND_POLL_MS)
    return () => window.clearInterval(interval)
  }, [token, running, inLibrary, refresh])

  const alerts = useMemo(() => projectAlerts(projects), [projects])
  const unread = alerts.filter(alert => isUnread(alert, read)).length

  const markRead = useCallback((ids: string[]) => {
    if (!userId || !ids.length) return
    const visit = readThisVisit.current
    if (visit?.userId === userId) rememberRead(userId, new Set([...visit.ids, ...loadRead(userId) ?? [], ...ids])) // 다른 탭에서 읽은 것도 지킨다
    // 처음 쓰는 기기에서 목록을 아직 다 받지 못했다. 저장하면 나머지가 모두 새 소식이 되므로 화면에만 반영한다.
    else setRead(current => new Set([...current, ...ids]))
  }, [userId, rememberRead])
  const markAllRead = useCallback(() => markRead(alerts.map(alert => alert.id)), [alerts, markRead])

  const open = useCallback(async (project: LibraryProject) => {
    if (openLock.current) return
    openLock.current = true
    setOpening(project.key)
    try {
      await flushCloudWork()
      if (tokenRef.current !== token) return
      navigate(project.kind === 'localization' ? await openCloudProject(project.id) : `/generate?project=${encodeURIComponent(project.id)}`)
      markRead(alerts.filter(alert => alert.project.key === project.key).map(alert => alert.id))
    } catch (error) { toast(requestErrorMessage(error, lang, cloudCopy(lang).cloudListFailed)) }
    finally { openLock.current = false; setOpening(null) }
  }, [alerts, flushCloudWork, lang, markRead, navigate, openCloudProject, toast, token])

  const applyRename = useCallback((project: LibraryProject, name: string) => {
    if (project.kind === 'localization') setLocalized(current => current.map(item => item.id === project.id ? { ...item, name } : item))
    else setGenerated(current => current.map(item => item.id === project.id ? { ...item, name: name || null } : item))
  }, [])
  const applyDelete = useCallback((project: LibraryProject) => {
    if (project.kind === 'localization') setLocalized(current => current.filter(item => item.id !== project.id))
    else setGenerated(current => current.filter(item => item.id !== project.id))
  }, [])

  const value = useMemo<ProjectsState>(
    () => ({ projects, loading, failed, refresh, applyRename, applyDelete, opening, open, alerts, read, unread, markAllRead }),
    [projects, loading, failed, refresh, applyRename, applyDelete, opening, open, alerts, read, unread, markAllRead],
  )
  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
}

export function useProjects(): ProjectsState {
  const context = useContext(ProjectsContext)
  if (!context) throw new Error('useProjects must be used within ProjectsProvider')
  return context
}
