import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { usePopover } from '../hooks/usePopover'
import { alertsCopy } from '../i18n/alerts'
import { legalUi } from '../i18n/legalUi'
import { useSiteLang } from '../i18n/LanguageContext'
import type { Dict } from '../i18n/translations'
import { buttonClass } from './buttonClass'
import { LanguageChoice } from './LanguagePicker'

const WORKSPACE_ROUTES = ['/dashboard', '/generate', '/localize', '/caption-suggest', '/review', '/editor', '/result', '/archive', '/account']
type MenuName = 'workspace' | 'service'
interface MenuGroup { name: MenuName; label: string; path: string; active: boolean; current: 'location' | 'page'; links: Array<{ to: string; label: string; external?: boolean }> }

function menuGroups(t: Dict, pathname: string): MenuGroup[] {
  return [
    { name: 'workspace', label: t.navWorkspace, path: '/dashboard', active: WORKSPACE_ROUTES.includes(pathname), current: 'location', links: [
      { to: '/generate', label: t.hubGenerate },
      { to: '/localize', label: t.hubLocalize },
      { to: '/caption-suggest', label: t.hubCaption },
      { to: '/review', label: t.hubReview },
    ] },
    { name: 'service', label: t.navService, path: '/service', active: pathname === '/service', current: 'page', links: [
      { to: '/service#service-workflow', label: t.navServiceHowTo },
      { to: 'https://github.com/Veyrix-Studio/Glocalizer', label: t.navServiceGithub, external: true },
      { to: 'https://www.instagram.com/glocalizer__ogq/', label: 'Glocalizer Instagram', external: true },
    ] },
  ]
}

function MenuLinks({ group, onVisit }: { group: MenuGroup; onVisit: () => void }) {
  return group.links.map(({ to, label, external }) => external
    ? <a key={to} href={to} target="_blank" rel="noreferrer" className="site-pop-item" onClick={onVisit}>{label}<ArrowUpRight aria-hidden="true" /></a>
    : <Link key={to} to={to} className="site-pop-item" onClick={onVisit}>{label}</Link>)
}

/** 로그인 전 헤더의 가운데 메뉴. 680px 이하에서는 MobileMenu가 대신한다. */
export default function NavMenu() {
  const { t, lang } = useSiteLang()
  const { pathname, key } = useLocation()
  const [openMenu, setOpenMenu] = useState<MenuName | null>(null)
  const openedOnHover = useRef(false)
  const closeMenu = () => setOpenMenu(null)
  const ref = usePopover<HTMLElement>(openMenu !== null, closeMenu)

  useEffect(() => setOpenMenu(null), [key])

  const visitPage = (path: string) => {
    closeMenu()
    if (pathname === path) window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }
  const openOnHover = (event: ReactPointerEvent, name: MenuName) => {
    if (event.pointerType !== 'mouse') return
    openedOnHover.current = true
    setOpenMenu(name)
  }
  const openWithKeyboard = (event: ReactKeyboardEvent<HTMLElement>, name: MenuName) => {
    if (event.key !== 'ArrowDown') return
    event.preventDefault()
    openedOnHover.current = false
    setOpenMenu(name)
    requestAnimationFrame(() => document.querySelector<HTMLAnchorElement>(`#${name}-nav-panel a`)?.focus())
  }
  const closeOtherMenu = (name: MenuName) => setOpenMenu(current => current && current !== name ? null : current)

  return (
    <nav ref={ref} aria-label={legalUi[lang].navigation} className="site-nav">
      {menuGroups(t, pathname).map(group => {
        const { name, label, path, active, current } = group
        const open = openMenu === name
        return (
          <div
            key={name}
            className="site-nav-entry"
            onPointerEnter={event => openOnHover(event, name)}
            onPointerLeave={event => { if (event.pointerType === 'mouse' && openedOnHover.current) closeMenu() }}
          >
            <Link
              to={path}
              className={`site-nav-trigger${active ? ' is-active' : ''}`}
              aria-current={active ? current : undefined}
              onClick={() => visitPage(path)}
              onFocus={() => closeOtherMenu(name)}
              onKeyDown={event => openWithKeyboard(event, name)}
            >{label}</Link>
            <button
              type="button"
              className="site-nav-toggle"
              aria-label={`${label} ${t.navSubmenu}`}
              aria-expanded={open}
              aria-controls={`${name}-nav-panel`}
              onFocus={() => closeOtherMenu(name)}
              onClick={() => {
                // 마우스를 올려 이미 열린 메뉴는 눌러도 닫히지 않고 그대로 열어 둔다.
                setOpenMenu(open && !openedOnHover.current ? null : name)
                openedOnHover.current = false
              }}
              onKeyDown={event => openWithKeyboard(event, name)}
            ><ChevronDown aria-hidden="true" /></button>
            <div id={`${name}-nav-panel`} className={`site-nav-panel${open ? ' is-open' : ''}`} aria-hidden={!open} inert={!open}>
              <MenuLinks group={group} onVisit={closeMenu} />
            </div>
          </div>
        )
      })}
      <Link
        to="/pricing"
        className={`site-nav-item${pathname === '/pricing' ? ' is-active' : ''}`}
        aria-current={pathname === '/pricing' ? 'page' : undefined}
        onClick={() => visitPage('/pricing')}
        onFocus={closeMenu}
      >{t.navPrice}</Link>
    </nav>
  )
}

/** 휴대폰에서 가운데 메뉴와 로그인, 언어 선택을 한곳에 모은다. */
export function MobileMenu() {
  const { t, lang } = useSiteLang()
  const { pathname, key } = useLocation()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const visitPage = (path: string) => {
    close()
    if (pathname === path) window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }
  const ref = usePopover<HTMLDivElement>(open, close)
  useEffect(() => setOpen(false), [key])

  return (
    <div ref={ref} className="site-pop-anchor site-mobile-menu">
      <button type="button" className="site-icon-button" aria-label={alertsCopy[lang].menu} aria-expanded={open} aria-controls="site-mobile-menu" onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      {open && (
        <nav id="site-mobile-menu" className="site-pop site-mobile-panel" aria-label={legalUi[lang].navigation}>
          {pathname !== '/login' && <Link to="/login" className={buttonClass('primary', 'md', 'w-full')} onClick={close}>{t.navLogin}</Link>}
          {menuGroups(t, pathname).map(group => (
            <section key={group.name}>
              <Link to={group.path} className="site-pop-item site-pop-title" aria-current={group.active ? group.current : undefined} onClick={() => visitPage(group.path)}>{group.label}</Link>
              <MenuLinks group={group} onVisit={close} />
            </section>
          ))}
          <section>
            <Link to="/pricing" className="site-pop-item site-pop-title" aria-current={pathname === '/pricing' ? 'page' : undefined} onClick={() => visitPage('/pricing')}>{t.navPrice}</Link>
          </section>
          <LanguageChoice />
        </nav>
      )}
    </div>
  )
}
