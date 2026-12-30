import { NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import NavMenu, { MobileMenu } from './NavMenu'
import AccountMenu from './AccountMenu'
import NoticeBanner from './NoticeBanner'
import Notifications from './Notifications'
import { useSiteLang } from '../i18n/LanguageContext'
import { experienceCopy } from '../i18n/experience'
import { useAuth } from '../store/AuthContext'

/**
 * 모든 화면의 헤더. 로그인하면 소개용 가운데 메뉴 대신 알림과 프로필만 둔다.
 * 서비스 소개, 가격, 언어 선택은 프로필 메뉴에 있다.
 */
export default function Header() {
  const { t, lang } = useSiteLang()
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  return (
    <header className="site-header" data-signed-in={isAuthenticated || undefined}>
      <a className="skip-link" href="#main-content">{experienceCopy[lang].skip}</a>
      <NoticeBanner />
      <div className="layout-wide site-header-inner">
        <div className="site-header-logo"><Logo /></div>
        {!isAuthenticated && <NavMenu />}
        <div className="site-header-actions">
          {isAuthenticated ? <><Notifications /><AccountMenu /></> : <>
            {pathname !== '/login' && <NavLink to="/login" className="site-login">{t.navLogin}</NavLink>}
            <MobileMenu />
          </>}
        </div>
      </div>
    </header>
  )
}
