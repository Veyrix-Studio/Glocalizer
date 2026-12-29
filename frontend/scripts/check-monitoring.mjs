// Sentry로 보내기 전 규칙을 확인한다. Node가 타입만 지우고 .ts를 바로 읽는다.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { LEGAL_EFFECTIVE_DATE, PRIVACY_EFFECTIVE_DATE, legalDict } from '../src/i18n/legal.ts'
import { createLimiter, scrubEvent, shouldReportClientError } from '../src/lib/monitoringRules.ts'

const out = scrubEvent({
  message: 'SECRET', transaction: '/share/SECRET', request: { url: 'https://x/share/SECRET' }, user: { id: 'SECRET' },
  extra: { a: 'SECRET' }, contexts: { a: { b: 'SECRET' } }, breadcrumbs: [{ message: 'SECRET' }], tags: { other: 'SECRET' },
  release: 'r', debug_meta: { images: [{ type: 'sourcemap', debug_id: 'd', code_file: 'https://x/share/SECRET' }] },
  exception: { values: [{ type: 'TypeError', value: 'SECRET', stacktrace: { frames: [
    { filename: 'https://x/share/SECRET#SECRET', abs_path: 'https://x/share/SECRET?a=SECRET', lineno: 3, vars: { a: 'SECRET' }, context_line: 'SECRET' },
  ] } }] },
}, undefined)
assert.ok(!JSON.stringify(out).includes('SECRET'), JSON.stringify(out))
assert.equal(out.exception.values[0].stacktrace.frames[0].filename, 'https://x/share/[token]')
assert.equal(out.debug_meta.images[0].code_file, 'https://x/share/[token]')
assert.equal(out.release, 'r')

for (const message of [
  'Failed to fetch dynamically imported module: https://x/a.js',
  'Importing a module script failed.',
  'Unable to preload CSS for /assets/a.css',
]) assert.equal(scrubEvent({ exception: { values: [] } }, new TypeError(message)).tags.chunk, 'load-failed', message)
assert.equal(scrubEvent({ exception: { values: [] } }, new TypeError('x')).tags.chunk, undefined)

assert.equal(shouldReportClientError(Object.assign(new Error(), { name: 'RequestError' })), false)
assert.equal(shouldReportClientError(Object.assign(new Error(), { name: 'AbortError' })), false)
assert.equal(shouldReportClientError(new TypeError()), true)
// RequestError를 상속한 클래스는 이름을 바꾸므로, 소스에 있는 모든 하위 클래스 이름을 확인한다.
const lib = new URL('../src/lib/', import.meta.url)
const apiErrors = readdirSync(lib).flatMap((file) => [...readFileSync(new URL(file, lib), 'utf8').matchAll(/class (\w+) extends RequestError/g)].map((match) => match[1]))
assert.ok(apiErrors.includes('ApiError') && apiErrors.includes('AuthApiError'), apiErrors.join())
for (const name of apiErrors) assert.equal(shouldReportClientError(Object.assign(new Error(), { name })), false, name)

// Chromium의 stack은 메시지로 시작해서, 메시지 안의 "at …"이 프레임으로 읽힌다.
const leaky = new TypeError('x\nmail at SECRETmail@example.com\n    at SECRET (https://x/SECRET.js:1:2)')
leaky.stack = `TypeError: ${leaky.message}\n    at f (https://x/a.js:5:6)`
const framed = (original) => scrubEvent({ exception: { values: [{ type: 'TypeError', stacktrace: { frames: [
  { filename: 'SECRETmail@example.com' },
  { filename: 'https://x/SECRET.js', function: 'SECRET', lineno: 1, colno: 2 },
  { filename: 'https://x/a.js', function: 'f', lineno: 5, colno: 6 },
] } }] } }, original).exception.values[0].stacktrace.frames
assert.deepEqual(framed(leaky).map((frame) => frame.filename), ['https://x/a.js'])
// React가 원인으로 붙이는 컴포넌트 스택은 머리글(종류: 메시지) 없이 "at"부터 시작한다. 메시지가 섞일 자리가 없다.
const component = Object.assign(new Error('boom'), { stack: '\n    at Foo (https://x/a.js:7:8)' })
const rendered = Object.assign(new TypeError('boom', { cause: component }), { stack: 'TypeError: boom\n    at f (https://x/a.js:5:6)' })
assert.equal(framed(rendered).length, 1)
assert.equal(scrubEvent({ exception: { values: [{ type: 'Error', stacktrace: { frames: [
  { filename: 'https://x/a.js', function: 'Foo', lineno: 7, colno: 8 },
] } }] } }, rendered).exception.values[0].stacktrace.frames.length, 1)
// Safari·Firefox의 stack에는 메시지가 없어 프레임을 그대로 둔다.
assert.equal(framed(Object.assign(new TypeError('a'), { stack: 'f@https://x/a.js:5:6' })).length, 3)
assert.equal(shouldReportClientError('text'), true)

const allow = createLimiter(10)
assert.equal(Array.from({ length: 12 }, allow).filter(Boolean).length, 10)

// 처리방침은 4개 언어 모두 Sentry를 알려야 하고, 바뀌지 않은 약관의 시행일은 그대로여야 한다.
for (const [lang, { privacy }] of Object.entries(legalDict))
  assert.ok(JSON.stringify(privacy.sections).includes('Sentry'), `${lang} privacy must name Sentry`)
assert.ok(PRIVACY_EFFECTIVE_DATE > LEGAL_EFFECTIVE_DATE)

console.log('monitoring checks passed')
