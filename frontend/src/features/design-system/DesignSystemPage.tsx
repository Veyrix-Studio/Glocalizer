import { useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import Button from '../../components/Button'
import { useTheme } from '../../store/ThemeContext'
import { ComponentSection, InventorySection } from './ComponentSections'
import { ColorSection, ShapeSection, TypeSection } from './FoundationSections'
import './design-system.css'

const CONTENTS = [
  ['color', '색상'],
  ['type', '글자'],
  ['shape', '모서리, 그림자, 폭'],
  ['components', '공용 컴포넌트'],
  ['inventory', '화면 전용 컴포넌트'],
]

/** 개발 서버 전용(/design-system). 지금 쓰는 색·글자·컴포넌트를 모아 보여주며, 운영 빌드에는 들어가지 않는다. */
export default function DesignSystemPage() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'

  // 지연 로드된 페이지라 브라우저가 주소의 #위치로 이동할 때는 아직 구역이 없다. 그린 뒤에 한 번 옮긴다.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])

  return (
    <main id="main-content" tabIndex={-1} className="ds-page">
      <nav className="ds-contents" aria-label="디자인 시스템 목차">
        <ul>{CONTENTS.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
      </nav>
      <div className="ds-main">
        <header className="ds-header">
          <div>
            <h1>디자인 시스템</h1>
            <p>지금 서비스 코드에 들어 있는 모양입니다. 숫자는 코드에서 바로 셉니다. 규칙은 저장소 맨 위의 DESIGN.md에 있습니다.</p>
          </div>
          <Button variant="outline" size="sm" onClick={toggleTheme}>{dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}<span>{dark ? '라이트 모드로 보기' : '다크 모드로 보기'}</span></Button>
        </header>
        <ColorSection />
        <TypeSection />
        <ShapeSection />
        <ComponentSection />
        <InventorySection />
      </div>
    </main>
  )
}
