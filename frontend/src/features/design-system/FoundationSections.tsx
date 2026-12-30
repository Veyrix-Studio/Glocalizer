import { useLayoutEffect, useState } from 'react'
import { useTheme } from '../../store/ThemeContext'
import { Issue, Section } from './parts'
import {
  breakpoints, colorTokens, fluidFontSizes, fontSizes, fontWeights, hexColors, layoutUse, looseRadii, maxWidths, normalizeHex, radiusTokens, shadows,
} from './usage'

const TOKEN_ROLE: Record<string, string> = {
  '--color-ink': '제목과 본문 글자',
  '--color-sub': '보조 글자',
  '--color-card': '화면 바탕',
  '--color-raised': '떠 있는 면',
  '--color-surface': '안내 상자, 칩',
  '--color-mat': '이모티콘 받침',
  '--color-hover': '마우스를 올린 상태',
  '--color-track': '전환 단추의 홈',
  '--color-thumb': '전환 단추의 손잡이',
  '--color-line': '테두리',
  '--color-action': '주요 버튼 배경',
  '--color-on-action': '주요 버튼 글자',
  '--color-brand': '선택 테두리, 진행 막대',
  '--color-brand-dark': '완료 글자와 체크',
  '--color-warn': '확인이 필요한 곳',
  '--color-danger': '삭제와 오류',
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(start => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/** 지금 테마에서 실제로 적용된 토큰 값을 읽고, 값이 같은 것끼리 묶는다. */
function useTokenGroups() {
  const { theme } = useTheme()
  const [groups, setGroups] = useState<{ value: string; names: string[] }[]>([])
  useLayoutEffect(() => {
    const style = getComputedStyle(document.documentElement)
    const byValue = new Map<string, string[]>()
    for (const name of colorTokens) {
      const value = normalizeHex(style.getPropertyValue(name))
      if (value) byValue.set(value, [...(byValue.get(value) ?? []), name])
    }
    setGroups([...byValue].map(([value, names]) => ({ value, names })))
  }, [theme])
  return groups
}

export function ColorSection() {
  const groups = useTokenGroups()
  const card = groups.find(group => group.names.includes('--color-card'))?.value ?? '#ffffff'
  const tokenValues = new Set(groups.map(group => group.value))
  const top = hexColors.slice(0, 32)

  return (
    <Section id="color" title="색상" intro="이름이 붙은 색(토큰)과, 이름 없이 코드에 직접 적은 색입니다. 위쪽의 테마 버튼을 누르면 다크 모드 값으로 바뀝니다.">
      <h3>토큰</h3>
      <ul className="ds-tokens">
        {groups.map(group => (
          <li key={group.value}>
            <span className="ds-swatch" style={{ backgroundColor: group.value }} />
            <div>
              <p className="ds-token-value">{group.value}<span>카드 배경과 대비 {contrast(group.value, card).toFixed(1)}:1</span></p>
              <ul>{group.names.map(name => <li key={name}><b>{name}</b> {TOKEN_ROLE[name] ?? ''}</li>)}</ul>
              
            </div>
          </li>
        ))}
      </ul>
      <Issue><b>--color-brand</b>는 테두리와 막대에만 씁니다. 글자에는 대비가 더 높은 <b>--color-brand-dark</b>를 씁니다.</Issue>

      <h3>직접 적은 색 {hexColors.length}종</h3>
      <p className="ds-note">많이 쓰인 {top.length}종입니다. 카카오·네이버 로고 색이나 에디터의 글자색 견본처럼 토큰이 필요 없는 색도 들어 있습니다.</p>
      <ul className="ds-hexes">
        {top.map(color => (
          <li key={color.value} title={color.files.join('\n')}>
            <span className="ds-swatch" style={{ backgroundColor: color.value }} />
            <b>{color.value}</b>
            <span>{color.count}번{tokenValues.has(color.value) ? ', 같은 색 토큰 있음' : ''}</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function TypeSection() {
  return (
    <Section id="type" title="글자" intro="화면 글꼴은 Pretendard 하나입니다. 아래는 코드에서 실제로 쓰는 크기와 굵기입니다.">
      <h3>크기 {fontSizes.length}종</h3>
      <ul className="ds-type">
        {fontSizes.map(size => (
          <li key={size.value}>
            <span className="ds-type-size">{size.value}px</span>
            <span className="ds-type-count">{size.count}번</span>
            <span className="ds-type-sample" style={{ fontSize: `${size.value}px` }}>이모티콘 문구를 현지 말로</span>
          </li>
        ))}
      </ul>
      <p className="ds-note">화면 폭에 따라 변하는 제목 크기 {fluidFontSizes.length}종은 따로 있습니다. 14px보다 작은 글자는 DESIGN.md에 적은 곳에만 씁니다.</p>

      <h3>굵기 {fontWeights.length}종</h3>
      <ul className="ds-type">
        {fontWeights.map(weight => (
          <li key={weight.value}>
            <span className="ds-type-size">{weight.value}</span>
            <span className="ds-type-count">{weight.count}번</span>
            <span className="ds-type-sample" style={{ fontSize: '20px', fontWeight: Number(weight.value) }}>이모티콘 문구를 현지 말로</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

const LAYOUTS = [
  { name: 'layout-wide', width: 1400, use: '헤더, 랜딩' },
  { name: 'layout-app', width: 880, use: '작업 화면' },
]

export function ShapeSection() {
  return (
    <Section id="shape" title="모서리, 그림자, 폭" intro="상자의 둥글기와 그림자, 페이지 폭과 화면 크기 기준점입니다.">
      <h3>모서리 토큰</h3>
      <ul className="ds-shapes">
        {radiusTokens.map(token => (
          <li key={token.name}><span style={{ borderRadius: `var(--radius-${token.name})` }} /><b>--radius-{token.name}</b><small>{token.count}번</small></li>
        ))}
      </ul>
      <h3>토큰을 안 쓴 모서리</h3>
      <ul className="ds-shapes">
        {looseRadii.map(radius => (
          <li key={radius.value} title={radius.files.join('\n')}><span style={{ borderRadius: radius.value === '원형' ? '50%' : radius.value }} /><b>{radius.value}</b><small>{radius.count}번</small></li>
        ))}
      </ul>

      <h3>그림자 {shadows.length}종</h3>
      <ul className="ds-shapes ds-shadows">
        {shadows.map(shadow => (
          <li key={shadow.value} title={shadow.files.join('\n')}>
            {shadow.value.startsWith('shadow-') ? <span className={shadow.value} /> : <span style={{ boxShadow: shadow.value }} />}
            <small>{shadow.value}</small><small>{shadow.count}번</small>
          </li>
        ))}
      </ul>

      <h3>페이지 폭</h3>
      <ul className="ds-widths">
        {LAYOUTS.map(layout => (
          <li key={layout.name}><span style={{ width: `${layout.width / 14}%` }}>{layout.width}px</span><p><b>{layout.name}</b> {layout.use}, {layoutUse(layout.name) > 0 ? `${layoutUse(layout.name)}번` : <span className="ds-flag">쓰는 곳 없음</span>}</p></li>
        ))}
      </ul>
      <p className="ds-note">화면에서 직접 적은 최대 폭은 {maxWidths.length}종입니다.</p>

      <h3>화면 크기 기준점 {breakpoints.length}종</h3>
      <ul className="ds-inline">{breakpoints.map(point => <li key={point.value} title={point.files.join('\n')}><b>{point.value}px</b> {point.count}번</li>)}</ul>
    </Section>
  )
}
