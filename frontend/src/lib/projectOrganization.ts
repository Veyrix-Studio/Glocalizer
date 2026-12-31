import type { LibraryProject } from './projectLibrary'

export type ProjectSort = 'newest' | 'oldest' | 'name' | 'custom'
export interface ProjectFolder { id: string; name: string }
export interface LibraryView { sort: ProjectSort; keys?: string[] }
export interface Organization { version: number; folders: ProjectFolder[]; assignments: Record<string, string>; views: Record<string, LibraryView> }
export const EMPTY_ORGANIZATION: Organization = { version: 0, folders: [], assignments: {}, views: {} }
export type LibraryCommand =
  | { action: 'create'; name: string }
  | { action: 'rename'; folderId: string; name: string }
  | { action: 'delete'; folderId: string }
  | { action: 'move'; key: string; folderId: string | null }
  | { action: 'view'; scope: string; sort: ProjectSort; keys?: string[] }

export function inFolder(project: LibraryProject, scope: string, assignments: Organization['assignments']) {
  return scope === 'all' || (scope === 'unfiled' ? !assignments[project.key] : assignments[project.key] === scope)
}

export function customOrder(projects: LibraryProject[], keys: string[] = []) {
  const positions = new Map(keys.map((key, index) => [key, index]))
  // New projects precede the saved order; their existing newest-first order is stable.
  return [...projects].sort((a, b) => (positions.get(a.key) ?? -1) - (positions.get(b.key) ?? -1))
}

export function moveProject(keys: string[], from: string, to: string) {
  const start = keys.indexOf(from), end = keys.indexOf(to)
  if (start < 0 || end < 0 || start === end) return keys
  const next = [...keys]
  next.splice(start, 1)
  next.splice(end, 0, from)
  return next
}
