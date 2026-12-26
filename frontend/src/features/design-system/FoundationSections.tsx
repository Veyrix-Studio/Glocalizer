import { useLayoutEffect, useState } from 'react'
import { useTheme } from '../../store/ThemeContext'
import { Issue, Section } from './parts'
import {
  breakpoints, colorTokens, fluidFontSizes, fontSizes, fontWeights, hexColors, layoutUse, looseRadii, maxWidths, normalizeHex, radiusTokens, shadows,
} from './usage'

const TOKEN_ROLE: Record<string, string> = {
  '--color-brand': '브랜드 초록. 선택 테두리, 진행 표시',
  '--color-brand-dark': '초록 글자',
  '--color-action': '주요 버튼 배경',
  '--color-brand-soft': '선택된 항목의 연한 배경',
  '--color-ink': '본문 글자',
  '--color-sub': '보조 글자',
  '--color-surface': '면 구분용 회색',
  '--color-card': '카드 배경',
  '--color-line': '테두리',
  '--ui-page': '페이지 배경',
  '--ui-line': '테두리',
  '--ui-muted': '면 구분용 회색',
  '--studio-line': '테두리',
  '--studio-paper': '대시보드 배경',
  '--studio-canvas': '에디터 작업 배경',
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
  const shared = groups.filter(group => group.names.length > 1)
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
              {group.names.length > 1 && <p className="ds-flag">이름 {group.names.length}개가 같은 색</p>}
            </div>
          </li>
        ))}
      </ul>
      <Issue>
        같은 색에 이름이 여러 개 붙은 경우가 {shared.length}묶음입니다. 글자는 대비 4.5:1 이상이어야 읽기 쉬운데, <b>--color-brand</b>는 라이트 모드에서 글자색으로 쓰기에 부족합니다. 다크 모드에서는 <b>--color-action</b>으로 쓴 글자(링크, 현재 작업 단계)도 기준에 못 미칩니다.
      </Issue>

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
  const heavy = fontWeights.filter(weight => Number(weight.value) >= 700).reduce((sum, weight) => sum + weight.count, 0)
  const total = fontWeights.reduce((sum, weight) => sum + weight.count, 0)
  const small = fontSizes.filter(size => Number(size.value) < 12).reduce((sum, size) => sum + size.count, 0)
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
      <Issue>1~2px 차이로 나뉜 크기가 많습니다. 12px보다 작은 글자도 {small}번 쓰입니다. 화면 폭에 따라 변하는 제목 크기는 {fluidFontSizes.length}종이 따로 있습니다.</Issue>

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
      <Issue>굵기를 지정한 곳의 {Math.round(heavy / total * 100)}%가 700 이상입니다. 대부분이 굵으면 제목과 본문의 차이가 잘 보이지 않습니다.</Issue>
    </Section>
  )
}

const LAYOUTS = [
  { name: 'layout-wide', width: 1400, use: '헤더, 랜딩' },
  { name: 'layout-doc', width: 960, use: '문서형 페이지' },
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
      <Issue>토큰은 4종인데 직접 적은 값이 {looseRadii.length}종 더 있습니다. 원형은 스위치나 프로필 사진처럼 필요한 곳도 포함합니다.</Issue>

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
      <Issue>정해 둔 폭은 3종인데, 화면에서 직접 적은 최대 폭이 {maxWidths.length}종 더 있습니다.</Issue>

      <h3>화면 크기 기준점 {breakpoints.length}종</h3>
      <ul className="ds-inline">{breakpoints.map(point => <li key={point.value} title={point.files.join('\n')}><b>{point.value}px</b> {point.count}번</li>)}</ul>
      <Issue>CSS 파일마다 기준점이 달라서, 같은 화면 폭에서도 구역마다 배치가 바뀌는 시점이 다릅니다.</Issue>
    </Section>
  )
}
