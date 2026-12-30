import type { CloudProject } from './api'
import type { GenerationProject } from './generationApi'
import type { LibraryProject } from './projectLibrary'

export type AlertKind = 'running' | 'ready' | 'attention' | 'completed'
export interface ProjectAlert {
  /** 작업과 그 상태를 함께 가리킨다. 같은 작업이라도 상태가 바뀌면 새 소식이다. */
  id: string
  project: LibraryProject
  kind: AlertKind
  at: number
}

const LISTED = 8

function latestImages(project: GenerationProject) {
  return [...new Map(project.images.map(image => [image.slot, image])).values()]
}

/** 만들기로 고른 이미지 수. 대표 이미지 1개에 고른 칸 수를 더한다(downloadGenerationSet과 같은 계산). */
export function generationTotal(project: GenerationProject): number {
  return (project.selected_slots?.length ?? 23) + 1
}

/** 새로 만들지 못한 이미지 수. 다시 만들어 성공한 칸은 세지 않는다. */
export function failedImageCount(project: LibraryProject): number {
  return project.kind === 'generation' ? latestImages(project.source as GenerationProject).filter(image => image.status === 'failed').length : 0
}

/** 서버가 보내 주는 작업 목록에서 알 수 있는 소식만 만든다. 진행 숫자는 생성 작업에만 있다. */
export function projectAlerts(projects: LibraryProject[]): ProjectAlert[] {
  return projects.flatMap((project): ProjectAlert[] => {
    const cloud = project.kind === 'localization' ? project.source as CloudProject : null
    const generation = cloud ? null : project.source as GenerationProject
    const at = Date.parse((cloud ? cloud.updatedAt : generation?.completed_at) || project.createdAt) || 0
    const alert = (kind: AlertKind, version = '') => [{ id: `${project.key}:${kind}${version}`, project, kind, at }]
    if (project.status === 'completed') return alert('completed')
    if (project.status === 'running') return alert('running')
    if (project.needsAttention) return alert('attention', `:${failedImageCount(project)}`)
    if (project.status === 'editing') return alert('ready', generation ? `:${project.imageCount}` : '')
    return []
  })
}

export function isUnread(alert: ProjectAlert, read: ReadonlySet<string>): boolean {
  return (alert.kind === 'ready' || alert.kind === 'attention') && !read.has(alert.id)
}

/** 진행 중인 것, 읽지 않은 것, 최근 것 차례로 보여준다. 진행 중이거나 읽지 않은 소식은 줄이지 않는다. */
export function listedAlerts(alerts: ProjectAlert[], read: ReadonlySet<string>): ProjectAlert[] {
  const rank = (alert: ProjectAlert) => alert.kind === 'running' ? 0 : isUnread(alert, read) ? 1 : 2
  const sorted = [...alerts].sort((a, b) => rank(a) - rank(b) || b.at - a.at || a.id.localeCompare(b.id))
  return sorted.filter((alert, index) => index < LISTED || rank(alert) < 2)
}

// 읽은 소식은 이 기기에만, 계정별로 적는다.
const storageKey = (userId: string) => `glocalizer:alerts-read:${userId}`

/** 처음 쓰는 기기면 null. 저장이 막힌 브라우저에서도 null이다. */
export function loadRead(userId: string): string[] | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : null
  } catch { return null }
}

export function saveRead(userId: string, ids: Iterable<string>) {
  try { localStorage.setItem(storageKey(userId), JSON.stringify([...ids])) } catch { /* 이번 방문 동안만 기억한다 */ }
}
