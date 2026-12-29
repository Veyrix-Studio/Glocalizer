// Sentry로 보내기 전 규칙을 확인한다. Node가 타입만 지우고 .ts를 바로 읽는다.
import assert from 'node:assert/strict'
import { LEGAL_EFFECTIVE_DATE, PRIVACY_EFFECTIVE_DATE, legalDict } from '../src/i18n/legal.ts'
import { createLimiter, scrubEvent, shouldReportClientError } from '../src/lib/monitoringRules.ts'

const out = scrubEvent({
  message: 'SECRET', transaction: '/share/SECRET', request: { url: 'https://x/share/SECRET' }, user: { id: 'SECRET' },
  extra: { a: 'SECRET' }, contexts: { a: { b: 'SECRET' } }, breadcrumbs: [{ message: 'SECRET' }], tags: { other: 'SECRET' },
  release: 'r', debug_meta: { images: [{ type: 'sourcemap', debug_id: 'd', code_file: 'https://x/share/SECRET' }] },
  exception: { values: [{ type: 'TypeError', value: 'SECRET', stacktrace: { frames: [
    { filename: 'https://x/share/SECRET#SECRET', abs_path: 'https://x/share/SECRET?a=SECRET', lineno: 3, vars: { a: 'SECRET' }, context_line: 'SECRET' },
  ] } }] },
}, new TypeError('SECRET'))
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
assert.equal(shouldReportClientError('text'), true)

const allow = createLimiter(10)
assert.equal(Array.from({ length: 12 }, allow).filter(Boolean).length, 10)

// 처리방침은 4개 언어 모두 Sentry를 알려야 하고, 바뀌지 않은 약관의 시행일은 그대로여야 한다.
for (const [lang, { privacy }] of Object.entries(legalDict))
  assert.ok(JSON.stringify(privacy.sections).includes('Sentry'), `${lang} privacy must name Sentry`)
assert.ok(PRIVACY_EFFECTIVE_DATE > LEGAL_EFFECTIVE_DATE)

console.log('monitoring checks passed')
