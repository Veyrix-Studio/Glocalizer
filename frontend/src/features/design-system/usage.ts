/** 개발 서버에서 소스 파일을 그대로 읽어, 스타일이 실제로 몇 번 쓰였는지 센다.
 *  문자열을 찾는 방식이라 대략적인 수다. 이 페이지와 폰트 정의 파일은 세지 않는다. */
const rawFiles = import.meta.glob<string>(
  ['/src/**/*.{tsx,ts,css}', '!/src/features/design-system/**', '!/src/fonts/**'],
  { query: '?raw', import: 'default', eager: true },
)

// 주석에 적힌 PR 번호(#215)나 예시 코드가 집계에 섞이지 않게 지운다.
// 앞에 공백이 있을 때만 주석으로 봐서 'https://'와 'image/*'는 그대로 남긴다.
const stripComments = (source: string) => source
  .replace(/(^|[\s{;}])\/\*[\s\S]*?\*\//g, '$1')
  .replace(/(^|\s)\/\/.*$/gm, '$1')

export interface SourceFile { path: string; text: string }
export interface FileCount { path: string; count: number }
export interface Usage { total: number; files: FileCount[] }
export interface Tally { value: string; count: number; files: string[] }

export const sources: SourceFile[] = Object.entries(rawFiles)
  .map(([path, text]) => ({ path: path.replace('/src/', ''), text: stripComments(text) }))

const isTsx = (file: SourceFile) => file.path.endsWith('.tsx')
const isCss = (file: SourceFile) => file.path.endsWith('.css')

export function countIn(pattern: RegExp, files: SourceFile[] = sources): Usage {
  const counted = files
    .map(file => ({ path: file.path, count: file.text.match(pattern)?.length ?? 0 }))
    .filter(file => file.count > 0)
    .sort((a, b) => b.count - a.count)
  return { total: counted.reduce((sum, file) => sum + file.count, 0), files: counted }
}

/** 찾은 문자열을 key로 묶어 많이 쓰인 순으로 돌려준다. key가 null이면 세지 않는다. */
export function tally(pattern: RegExp, files: SourceFile[], key: (match: RegExpMatchArray) => string | null): Tally[] {
  const found = new Map<string, { count: number; files: Set<string> }>()
  for (const file of files) {
    for (const match of file.text.matchAll(pattern)) {
      const value = key(match)
      if (value === null) continue
      const entry = found.get(value) ?? { count: 0, files: new Set<string>() }
      entry.count += 1
      entry.files.add(file.path)
      found.set(value, entry)
    }
  }
  return [...found].map(([value, entry]) => ({ value, count: entry.count, files: [...entry.files] })).sort((a, b) => b.count - a.count)
}

function merge(...lists: Tally[][]): Tally[] {
  const merged = new Map<string, Tally>()
  for (const item of lists.flat()) {
    const entry = merged.get(item.value)
    merged.set(item.value, entry
      ? { value: item.value, count: entry.count + item.count, files: [...new Set([...entry.files, ...item.files])] }
      : item)
  }
  return [...merged.values()].sort((a, b) => b.count - a.count)
}

export const tsxFiles = sources.filter(isTsx)
export const cssFiles = sources.filter(isCss)

export function normalizeHex(value: string): string {
  const hex = value.trim().toLowerCase()
  return /^#[0-9a-f]{3}$/.test(hex) ? `#${[...hex.slice(1)].map(char => char + char).join('')}` : hex
}

/* ── 색 ── */
export const hexColors = tally(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?![\w-])/gi, sources, match => normalizeHex(match[0]))
export const colorTokens = tally(/(--(?:color|ui|studio)-[a-z-]+)\s*:/g, cssFiles, match => match[1]).map(token => token.value).sort()

/* ── 글자 ── */
const TEXT_PX: Record<string, string> = { xs: '12', sm: '14', base: '16', lg: '18', xl: '20', '2xl': '24', '3xl': '30', '4xl': '36', '5xl': '48' }
export const fontSizes = merge(
  tally(/\btext-(xs|sm|base|lg|xl|[2-5]xl)\b/g, tsxFiles, match => TEXT_PX[match[1]]),
  tally(/\btext-\[(\d+)px\]/g, tsxFiles, match => match[1]),
  tally(/font-size:\s*(\d+)px/g, cssFiles, match => match[1]),
).sort((a, b) => Number(a.value) - Number(b.value))
export const fluidFontSizes = tally(/font-size:\s*(clamp\([^;}]+\))/g, cssFiles, match => match[1].replace(/\s+/g, ''))

const WEIGHTS: Record<string, string> = { normal: '400', medium: '500', semibold: '600', bold: '700', extrabold: '800', black: '900' }
export const fontWeights = merge(
  tally(/\bfont-(normal|medium|semibold|bold|extrabold|black)\b/g, tsxFiles, match => WEIGHTS[match[1]]),
  tally(/font-weight:\s*(\d{3})\s*[;}]/g, cssFiles, match => match[1]),
).sort((a, b) => Number(a.value) - Number(b.value))

/* ── 모서리·그림자·폭 ── */
const ROUNDED_PX: Record<string, string> = { control: '6px', panel: '8px', dialog: '12px', badge: '4px', '': '4px', sm: '4px', md: '6px', lg: '8px', full: '원형' }
const roundedValue = (name: string) => ROUNDED_PX[name] ?? name.replace(/^\[|\]$/g, '')
const RADIUS_TOKENS = ['control', 'panel', 'dialog', 'badge']
export const radiusTokens = RADIUS_TOKENS.map(name => ({
  name,
  count: countIn(new RegExp(`\\brounded-${name}\\b`, 'g'), tsxFiles).total + countIn(new RegExp(`var\\(--radius-${name}\\)`, 'g'), cssFiles).total,
}))
// 기기 목업에 쓰는 %·cqw 값은 화면 크기에 비례하는 그림이라 뺀다.
export const looseRadii = merge(
  tally(/\brounded(?:-(sm|md|lg|full|\[\d+px\]))?(?=[\s"'`])/g, tsxFiles, match => roundedValue(match[1] ?? '')),
  tally(/border-radius:\s*(\d+px|50%)\s*[;}]/g, cssFiles, match => (match[1] === '50%' || parseInt(match[1]) >= 99 ? '원형' : match[1])),
)
// 밑줄(inset), 배경 채우기(vmax), 기기 목업(cqw)으로 쓴 box-shadow는 그림자가 아니라서 뺀다.
export const shadows = merge(
  tally(/\bshadow-(sm|md|lg)\b/g, tsxFiles, match => `shadow-${match[1]}`),
  tally(/box-shadow:\s*([^;}]+)/g, cssFiles, match => (/^none|^inset|vmax|cqw/.test(match[1]) ? null : match[1].trim().replace(/\s+/g, ' '))),
)
export const breakpoints = tally(/\((?:min|max)-width:\s*(\d+)px\)/g, cssFiles, match => match[1]).sort((a, b) => Number(a.value) - Number(b.value))
export const layoutUse = (name: string) => countIn(new RegExp(`\\b${name}\\b`, 'g'), tsxFiles).total
export const maxWidths = tally(/\bmax-w-(\[\d+px\]|\d?[a-z]+)/g, tsxFiles, match => `max-w-${match[1]}`)

/* ── 컴포넌트 ── */
const baseName = (path: string) => path.split('/').at(-1)!.replace('.tsx', '')
export const jsxUse = (name: string) => countIn(new RegExp(`<${name}\\b`, 'g'), tsxFiles)
/** 이 컴포넌트를 가져다 쓰는 파일 이름. 지연 로드(import('./X'))도 포함한다. */
export const importers = (name: string) => tsxFiles.filter(file => file.text.includes(`/${name}'`)).map(file => baseName(file.path))
export const componentFiles = tsxFiles
  .map(file => file.path)
  .filter(path => /^(components|features)\//.test(path))
  .map(path => ({ path, name: baseName(path) }))

const outsideButton = tsxFiles.filter(file => file.path !== 'components/Button.tsx')
export const sharedButtons = jsxUse('Button')
export const rawButtons = countIn(/<button\b/g, outsideButton)
export const selectedStyles = countIn(/border-brand bg-brand-soft/g, tsxFiles)
export const switches = countIn(/role="switch"/g, tsxFiles)
export const cardStyles = tally(/rounded-panel border border-(?:gray-\d+(?:\/70)?|line) bg-(?:white|card)(?: p-\d+)?(?=[\s"'`])/g, tsxFiles, match => match[0])
export const sharedInputs = countIn(/\bui-input\b/g, tsxFiles)
export const allInputs = countIn(/<(?:input|select|textarea)\b/g, tsxFiles)
export const sparkles = countIn(/\bSparkles\b/g, tsxFiles)
