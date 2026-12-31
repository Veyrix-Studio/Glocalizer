import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { libraryRequest } from '../lib/api'
import { EMPTY_ORGANIZATION, type LibraryCommand, type Organization } from '../lib/projectOrganization'
import { useAuth } from './AuthContext'

interface State {
  data: Organization
  ready: boolean
  failed: boolean
  saving: boolean
  refresh: () => Promise<void>
  change: (command: LibraryCommand, version?: number) => Promise<void>
}
const Context = createContext<State | null>(null)
export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { token, user } = useAuth()
  const { pathname } = useLocation()
  const [snapshot, setSnapshot] = useState<{ owner: string; data: Organization } | null>(null)
  const [failed, setFailed] = useState(false)
  const [savingIdentity, setSavingIdentity] = useState<string | null>(null)
  const owner = user?.id ?? ''
  const identity = `${owner}:${token ?? ''}`
  const identityRef = useRef(identity)
  identityRef.current = identity
  const lock = useRef<string | null>(null)
  const latest = useRef<Organization>(EMPTY_ORGANIZATION)
  const saving = savingIdentity === identity
  const ready = snapshot?.owner === identity
  const data = ready ? snapshot.data : EMPTY_ORGANIZATION
  latest.current = data
  const accept = useCallback((next: Organization) => {
    if (identityRef.current !== identity) return
    setSnapshot(current => current?.owner === identity && current.data.version > next.version ? current : { owner: identity, data: next })
    setFailed(false)
  }, [identity])
  const refresh = useCallback(async () => {
    if (!token || !owner) return
    try { accept(await libraryRequest<Organization>()) }
    catch { if (identityRef.current === identity) setFailed(true) }
  }, [token, owner, accept, identity])
  useEffect(() => {
    setFailed(false)
    void refresh()
    if (!token || !owner) return
    const visible = () => { if (document.visibilityState === 'visible') void refresh() }
    window.addEventListener('focus', visible)
    const timer = window.setInterval(visible, pathname === '/dashboard' ? 10000 : 30000)
    return () => { window.removeEventListener('focus', visible); window.clearInterval(timer) }
  }, [refresh, token, owner, pathname])
  const change = async (command: LibraryCommand, version = latest.current.version) => {
    if (!ready || lock.current === identity || !token) throw new Error('Organization unavailable')
    lock.current = identity
    setSavingIdentity(identity)
    try {
      const next = await libraryRequest<Organization>({ ...command, version })
      if (identityRef.current !== identity) throw new Error('Account changed')
      accept(next)
    } catch (error) { await refresh(); throw error }
    finally {
      if (lock.current === identity) lock.current = null
      setSavingIdentity(current => current === identity ? null : current)
    }
  }
  return <Context.Provider value={{ data, ready, failed, saving, refresh, change }}>{children}</Context.Provider>
}
export function useOrganization() {
  const value = useContext(Context)
  if (!value) throw new Error('OrganizationProvider required')
  return value
}
