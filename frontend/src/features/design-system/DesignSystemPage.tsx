import { useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import Button from '../../components/Button'
import { useTheme } from '../../store/ThemeContext'
import { ComponentSection, InventorySection, PatternSection } from './ComponentSections'
import { ColorSection, ShapeSection, TypeSection } from './FoundationSections'
import { Section } from './parts'
import { breakpoints, cardStyles, fontSizes, hexColors, rawButtons, selectedStyles, sharedButtons, sharedInputs, allInputs, sparkles, switches } from './usage'
import './design-system.css'

const CONTENTS = [
  ['summary', '요약'],
  ['document', '문서와 다른 점'],
  ['color', '색상'],
  ['type', '글자'],
  ['shape', '모서리, 그림자, 폭'],
  ['components', '공용 컴포넌트'],
  ['patterns', '복사된 패턴'],
  ['inventory', '화면 전용 컴포넌트'],
]

const FINDINGS = [
  { to: 'patterns', topic: '버튼', text: `직접 만든 버튼이 ${rawButtons.total}개로, 공용 버튼 ${sharedButtons.total}개보다 많습니다.` },
  { to: 'patterns', topic: '선택 버튼', text: `같은 초록 조합을 파일 ${selectedStyles.files.length}개에서 ${selectedStyles.total}번 따로 적었습니다.` },
  { to: 'patterns', topic: '카드', text: `테두리와 여백 조합이 ${cardStyles.length}가지입니다.` },
  { to: 'patterns', topic: '스위치', text: `공용 컴포넌트 없이 ${switches.total}곳에 따로 만들었습니다.` },
  { to: 'patterns', topic: '입력창', text: `입력 요소 ${allInputs.total}개 중 ${sharedInputs.total}개만 공용 모양을 씁니다.` },
  { to: 'color', topic: '색상', text: `코드에 직접 적은 색이 ${hexColors.length}종이고, 같은 색에 이름이 여러 개 붙어 있습니다.` },
  { to: 'type', topic: '글자', text: `글자 크기가 ${fontSizes.length}종이고, 굵기를 지정한 곳은 대부분 굵은 글씨입니다.` },
  { to: 'shape', topic: '화면 크기', text: `배치가 바뀌는 기준점이 ${breakpoints.length}종입니다.` },
]

// Design.md는 앱 폴더 밖에 있어 자동으로 읽지 않는다. 문서를 고치면 이 표도 함께 고친다.
const DOCUMENT_GAPS = [
  ['메인 색', '#00C471 하나', '#22c55e와 #15803d 두 가지'],
  ['모서리', '카드 16~24px, 버튼 12px', '카드 8px, 버튼 6px'],
  ['보조 버튼', '회색 배경, 테두리 없음', '회색 배경(secondary)과 테두리(outline)를 함께 사용'],
  ['다크 모드', '만들지 않음', '있음'],
  ['로그인', '만들지 않음', '있음'],
  ['반짝이(✨) 장식', '사용 금지', `Sparkles 아이콘을 파일 ${sparkles.files.length}개에서 사용`],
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
            <h1>디자인 시스템 현황</h1>
            <p>개편 전에 지금 쓰는 모양을 그대로 모았습니다. 새 디자인 제안은 들어 있지 않습니다.</p>
          </div>
          <Button variant="outline" onClick={toggleTheme}>{dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}{dark ? '라이트 모드로 보기' : '다크 모드로 보기'}</Button>
        </header>

        <Section id="summary" title="요약" intro="숫자는 지금 코드에서 바로 센 값이라, 정리할수록 줄어듭니다. 글자를 찾아 세는 방식이어서 실제와 조금 다를 수 있습니다.">
          <ul className="ds-findings">
            {FINDINGS.map(item => <li key={item.topic}><a href={`#${item.to}`}><b>{item.topic}</b><span>{item.text}</span></a></li>)}
          </ul>
        </Section>

        <Section id="document" title="문서와 다른 점" intro="docs/mdFile/Design.md에 적힌 규칙과 실제 코드를 비교했습니다. 개편 방향이 정해지면 문서부터 맞춰야 합니다.">
          <div className="ds-table-wrap" tabIndex={0} role="region" aria-label="문서와 코드 비교표">
            <table className="ds-table">
              <thead><tr><th scope="col">항목</th><th scope="col">문서</th><th scope="col">실제 코드</th></tr></thead>
              <tbody>{DOCUMENT_GAPS.map(([topic, written, actual]) => <tr key={topic}><th scope="row">{topic}</th><td>{written}</td><td>{actual}</td></tr>)}</tbody>
            </table>
          </div>
        </Section>

        <ColorSection />
        <TypeSection />
        <ShapeSection />
        <ComponentSection />
        <PatternSection />
        <InventorySection />
      </div>
    </main>
  )
}
