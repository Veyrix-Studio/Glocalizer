import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { useSiteLang } from '../../i18n/LanguageContext'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { searchUsers, type UserOption } from './adminApi'
import { SIGNUP_METHODS, userLabel } from './format'

const SEARCH_DELAY_MS = 250

const unavailable = (user: UserOption) => (user.admin ? '관리자' : user.blocked ? '이미 차단됨' : null)

/** 이름이나 이메일로 찾아 한 명을 고르는 목록. 검색어를 비우면 최근 가입자가 나온다. */
export default function UserPicker({ id, value, disabled, onChange }: { id: string; value: UserOption | null; disabled: boolean; onChange: (user: UserOption | null) => void }) {
  const { token } = useAuth()
  const { lang } = useSiteLang()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [users, setUsers] = useState<UserOption[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [active, setActive] = useState(-1)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!open || !token) return
    const controller = new AbortController()
    setUsers(null)
    setError(null)
    setActive(-1)
    const timer = window.setTimeout(() => {
      searchUsers(query.trim(), token, controller.signal).then(
        next => { if (!controller.signal.aborted) setUsers(next) },
        (cause: unknown) => { if (!controller.signal.aborted) setError(requestErrorMessage(cause, lang, '사용자를 찾지 못했어요.')) },
      )
    }, query ? SEARCH_DELAY_MS : 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [open, query, token, lang])

  useEffect(() => { listRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }) }, [active])

  const choose = (user: UserOption) => {
    if (unavailable(user)) return
    onChange(user)
    setQuery('')
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return // 한글 조합 중의 Enter는 글자를 확정할 뿐이다
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return setOpen(true)
      if (!users) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      let next = active + step
      while (users[next] && unavailable(users[next])) next += step
      if (users[next]) setActive(next)
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (users?.[active]) choose(users[active])
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
    }
  }

  return (
    <div className="adm-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setQuery('') } }}>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        placeholder="이름이나 이메일로 찾기"
        maxLength={100}
        disabled={disabled}
        value={open ? query : value ? userLabel(value) : ''}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={event => { setQuery(event.target.value); setOpen(true) }}
        onKeyDown={onKeyDown}
      />
      <ChevronDown aria-hidden="true" />
      {open && (
        <div className="adm-options">
          {error ? <p role="alert" className="adm-note">{error}</p>
            : !users ? <p role="status" className="adm-note">찾고 있어요.</p>
            : users.length === 0 ? <p role="status" className="adm-note">맞는 사용자가 없어요.</p> : null}
          <ul id={listId} ref={listRef} role="listbox" aria-label="사용자">
            {users?.map((user, index) => {
              const blockedReason = unavailable(user)
              return (
                // 누르는 동안 입력칸의 포커스를 지켜야 목록이 먼저 닫히지 않는다.
                <li key={user.id} id={`${listId}-${index}`} role="option" aria-selected={user.id === value?.id} aria-disabled={Boolean(blockedReason)} data-active={index === active || undefined} onPointerDown={event => event.preventDefault()} onClick={() => choose(user)}>
                  <strong>{user.name ?? '이름 없음'}</strong>
                  <span>{user.email ?? `이메일 없음 (${user.id})`}, {SIGNUP_METHODS[user.signupMethod] ?? user.signupMethod} 가입</span>
                  {blockedReason && <em>{blockedReason}</em>}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
