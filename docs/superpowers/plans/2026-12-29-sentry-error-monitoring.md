# Sentry 에러 모니터링 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 화면 오류, 서버 500, 이미지 처리 실패를 개인정보 없이 Sentry로 모은다.

**Architecture:** 백엔드와 프론트 각각에 부작용 없는 규칙 모듈(거르기·다시 조립)과 SDK를 초기화하는 얇은 모듈을 둔다. 기본 통합은 모두 끄고 필요한 것만 나열한다. DSN이 없으면 동작이 지금과 같다.

**Tech Stack:** `@sentry/node`, `@sentry/react`, `@sentry/bundler-plugins` 11.29.0, Express 5, React 19, Vite 8, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-sentry-error-monitoring-design.md`

## Global Constraints

- Sentry 패키지는 `11.29.0` 정확한 버전(`npm install --save-exact`).
- 보내지 않는 것: 에러 메시지, 요청(URL·헤더·본문·쿼리), 사용자, breadcrumb, 지역 변수, 소스 코드 줄, `extra`, `contexts`.
- 끄는 것: 성능 추적, Session Replay, 프로파일링, Sentry Logs.
- `dataCollection`은 `ExhaustiveDataCollection` 타입으로 모든 항목을 적는다.
- DSN은 운영에만 넣는다. 테스트에서는 Sentry로 아무것도 보내지 않는다.
- 같은 오류(area·종류·코드·앞쪽 스택 위치 세 곳)는 백엔드에서 5분에 한 번. 백엔드 전체는 프로세스당 24시간에 100건까지, 프론트는 한 화면 세션에 10건까지.
- 이슈 제목(`exception.value`)은 `code` 태그가 있으면 그 값, 없으면 `[removed]`.
- 브랜치 `feat/sentry-error-monitoring`에서 작업한다. `.github/CODEOWNERS`, `.codex/`, `docs/TeamWork/`의 변경은 건드리거나 커밋하지 않는다.
- 커밋과 PR에 Claude 표시(Co-Authored-By, Generated with)를 넣지 않는다.
- `error.middleware.ts`는 공유 토큰 로그 수정 작업도 손댈 수 있다. 먼저 머지되면 리베이스한다.

## Review Focus

1. 스택의 파일 주소가 `/share/<token>` 페이지 주소인 오류: 토큰이 `[token]`으로 바뀐다. (Task 1, 3)
2. 보내는 코드 자체가 실패하는 경우: 요청 처리와 워커는 그대로 진행된다. (Task 1)
3. 배포·종료 중 취소된 작업: 이벤트가 생기지 않는다. (Task 1)
4. 처리되지 않은 Promise 거부: 지금처럼 프로세스가 0이 아닌 코드로 끝난다. (Task 2)
5. Vercel의 인증 토큰이 틀리거나 Sentry가 멈춘 경우: 빌드는 성공하고 `dist`에 `.map`이 없다. (Task 4)

---

### Task 1: 백엔드 규칙 모듈

**Files:**
- Create: `backend/src/config/monitoring-rules.ts`
- Create: `backend/src/errors/disallowed-origin-error.ts`
- Modify: `backend/src/app.ts` (CORS 콜백의 `new Error` → `new DisallowedOriginError`, 메시지와 500 응답은 그대로)
- Test: `backend/tests/unit/monitoring-rules.test.ts`

**Interfaces:**
- Consumes: `AppError`, `safeLogError`
- Produces:
  - `type ReportContext = { area: string; level?: 'error' | 'warning'; tags?: { requestId?: string; jobId?: string; assetId?: string } }`
  - `shouldReport(error: unknown, options: { aborted: boolean }): boolean`
  - `scrubEvent(event: ErrorEvent): ErrorEvent`
  - `createReporter(deps: { capture(error: unknown, hint: { level: string; tags: Record<string, string | number> }): void; aborted(): boolean; now?: () => number }): (error: unknown, context: ReportContext) => void`
  - `class DisallowedOriginError extends Error` (`name = 'DisallowedOriginError'`)

- [ ] **Step 1: 브랜치를 만들고 설계·계획 문서를 커밋한다**

```bash
git switch -c feat/sentry-error-monitoring
```
```bash
git add docs/superpowers && git commit -m "docs: Sentry 에러 모니터링 설계와 계획"
```

- [ ] **Step 2: 패키지를 설치한다**

Run: `npm --prefix backend install --save-exact @sentry/node@11.29.0`

- [ ] **Step 3: 실패하는 테스트를 쓴다**

```ts
describe('shouldReport', () => {
  const yes = (e: unknown) => expect(shouldReport(e, { aborted: false })).toBe(true);
  const no = (e: unknown, aborted = false) => expect(shouldReport(e, { aborted })).toBe(false);
  it('reports unexpected and 5xx errors', () => {
    yes(new TypeError('x'));
    yes(new AppError('OCR_PROVIDER_FAILED'));
    yes(new AppError('OCR_PROVIDER_UNAVAILABLE'));
    yes(new AppError('TRANSLATION_PROVIDER_UNAVAILABLE')); // 운영에서는 번역 전체가 멈춘 상태
    yes(Object.assign(new Error('upstream'), { status: 401 }));
  });
  it('drops expected failures', () => {
    for (const code of ['OCR_TEXT_NOT_FOUND', 'MAINTENANCE', 'NAVER_NOT_CONFIGURED', 'GENERATION_DISABLED',
      'NOT_IMPLEMENTED', 'AI_REVIEW_UNAVAILABLE', 'CULTURE_RISK_UNAVAILABLE'] as const) no(new AppError(code));
    no(Object.assign(new Error(), { name: 'LeaseLostError' }));
    no(new DisallowedOriginError());
    no(Object.assign(new Error(), { name: 'MulterError' }));
    no(Object.assign(new Error(), { type: 'request.aborted', status: 400 })); // body-parser
    no(Object.assign(new URIError(), { status: 400 })); // Express가 /share/%ff 같은 주소에 던진다
    no(new TypeError('x'), true);
  });
});

describe('scrubEvent', () => {
  it('keeps only type, code, frames and allowed tags', () => {
    const out = scrubEvent({
      type: undefined, event_id: 'e', release: 'r', message: 'SECRET', extra: { a: 'SECRET' },
      user: { email: 'SECRET' }, request: { url: 'https://x/share/SECRET' }, transaction: '/share/SECRET',
      breadcrumbs: [{ message: 'SECRET' }], contexts: { a: { b: 'SECRET' } }, server_name: 'SECRET',
      tags: { area: 'api', code: 'INTERNAL_ERROR', other: 'SECRET' },
      exception: { values: [
        { type: 'TypeError', value: 'SECRET', stacktrace: { frames: [
          { filename: 'https://x/share/SECRET?token=SECRET', function: 'f', lineno: 1, vars: { a: 'SECRET' }, context_line: 'SECRET' },
        ] } },
        { type: 'SECRET message', value: 'SECRET' },
      ] },
    });
    expect(JSON.stringify(out)).not.toContain('SECRET');
    expect(out.tags).toEqual({ area: 'api', code: 'INTERNAL_ERROR' });
    expect(out.exception?.values?.[0]?.value).toBe('INTERNAL_ERROR');
    expect(out.exception?.values?.[0]?.stacktrace?.frames?.[0]).toMatchObject({ filename: 'https://x/share/[token]', function: 'f', lineno: 1 });
    expect(out.exception?.values?.[1]?.type).toBe('Error');
  });
});

describe('createReporter', () => {
  it('sends the same error once per 5 minutes', () => {
    let time = 0;
    const capture = vi.fn();
    const report = createReporter({ capture, aborted: () => false, now: () => time });
    const error = new TypeError('x');
    report(error, { area: 'worker' });
    report(error, { area: 'worker' });
    time = 5 * 60_000;
    report(error, { area: 'worker' });
    expect(capture).toHaveBeenCalledTimes(2);
  });
  it('counts each area separately', () => {
    const capture = vi.fn();
    const report = createReporter({ capture, aborted: () => false, now: () => 0 });
    const error = new TypeError('x');
    report(error, { area: 'ocr-fallback' });
    report(error, { area: 'ocr' });
    expect(capture).toHaveBeenCalledTimes(2);
  });
  it('stops at 100 a day', () => {
    let time = 0;
    const capture = vi.fn();
    const report = createReporter({ capture, aborted: () => false, now: () => time });
    const error = new TypeError('x');
    for (let i = 0; i < 101; i++) report(error, { area: `a${i}` });
    expect(capture).toHaveBeenCalledTimes(100);
    time = 24 * 60 * 60_000;
    report(error, { area: 'next-day' });
    expect(capture).toHaveBeenCalledTimes(101);
  });
  it('keeps shutdown failures even after tasks are aborted', () => {
    const capture = vi.fn();
    const report = createReporter({ capture, aborted: () => true });
    report(new TypeError('x'), { area: 'worker' });
    report(new TypeError('x'), { area: 'lifecycle' });
    expect(capture).toHaveBeenCalledTimes(1);
  });
  it('never throws', () => {
    const report = createReporter({ capture: () => { throw new Error('sdk'); }, aborted: () => false });
    expect(() => report(new TypeError('x'), { area: 'api' })).not.toThrow();
  });
});
```

- [ ] **Step 4: 실패를 확인한다**

Run: `npm --prefix backend test -- monitoring-rules`
Expected: FAIL (모듈 없음)

- [ ] **Step 5: 위 인터페이스를 구현한다**

`scrubEvent`는 빈 객체에서 시작해 `type, event_id, timestamp, platform, level, release, dist, environment, sdk, fingerprint, debug_meta, exception, tags`만 옮긴다(`debug_meta`가 빠지면 소스맵이 안 맞는다. `debug_meta.images[].code_file`에도 주소 치환을 적용한다). 프레임은 `filename, abs_path, function, module, lineno, colno, in_app`, `mechanism`은 `type, handled, source, exception_id, parent_id, is_exception_group`만 남긴다. `value`는 `code` 태그 값(없으면 `'[removed]'`). `createReporter`는 `area: 'lifecycle'`이면 `aborted`를 보지 않는다(종료 마감 뒤 `taskSignal()`은 항상 취소 상태다). 태그 허용 목록: `area, code, status, requestId, jobId, assetId`. 모듈은 `env`나 Supabase를 import하지 않는다.

- [ ] **Step 6: 통과를 확인하고 커밋한다**

Run: `npm --prefix backend test -- monitoring-rules` → PASS
커밋: `feat: Sentry로 보낼 오류를 거르는 규칙 추가`

### Task 2: 백엔드 초기화와 수집 지점

**Files:**
- Create: `backend/src/config/monitoring.ts`
- Modify: `backend/src/config/env.ts` (`SENTRY_DSN`, 빈 문자열은 `undefined`)
- Modify: `backend/src/index.ts`, `backend/src/middleware/error.middleware.ts`, `backend/src/ocr/ocr-pipeline.service.ts`, `backend/src/image/cleanup.service.ts`, `backend/src/ai/localization/localization.service.ts`, `backend/src/services/{generation,deletion,project}.service.ts`, `backend/src/workers/{job-runner,worker,generation-worker,cleanup-scheduler,cleanup-expired.job}.ts`
- Modify: `render.yaml` (`SENTRY_DSN`, `sync: false`), `backend/.env.example`
- Test: `backend/tests/integration/monitoring-capture.test.ts`, `backend/tests/unit/monitoring-pipeline.test.ts`

**Interfaces:**
- Consumes: Task 1의 `createReporter`, `scrubEvent`, `ReportContext`
- Produces: `reportError(error: unknown, context: ReportContext): void`, `flushMonitoring(): Promise<void>` (최대 2초, 실패해도 resolve)

- [ ] **Step 1: 실패하는 테스트를 쓴다**

`../../src/config/monitoring.js`를 `vi.mock`하고 `createApp()`에 요청한다. 500을 만드는 방법은 `tests/integration`의 기존 모킹 방식을 따른다.

- `it('reports an unexpected 500 with the request id')`: `reportError`가 `(error, { area: 'api', tags: { requestId: res.body.error.requestId } })`로 한 번 호출된다.
- `it('does not report a 4xx')`: 404와 검증 오류에서 호출되지 않는다.

`monitoring-pipeline.test.ts`도 같은 모듈을 `vi.mock`한다. 저장소와 제공자 모킹은 `tests/unit/multi-region-localization.test.ts`, `ocr-pipeline-cross-check.test.ts`의 방식을 따른다.

- `it('does not report a language that recovers on retry')`: 첫 요청은 실패, 언어별 재시도는 성공 → `reportError` 호출 0회.
- `it('reports a language that fails twice')`: 두 번 다 실패 → 두 번째 오류 객체로 `{ area: 'translation' }` 호출.
- `it('reports an OCR failure with the asset id')`: `runOcrPipeline`에서 제공자가 실패 → `{ area: 'ocr', tags: { assetId } }` 호출.

- [ ] **Step 2: 실패를 확인한다**

Run: `npm --prefix backend test -- monitoring-capture monitoring-pipeline` → FAIL

- [ ] **Step 3: `monitoring.ts`를 구현한다**

`env.NODE_ENV === 'production' && env.SENTRY_DSN`일 때만 import 시점에 `init`한다. 그 밖에는 두 함수 모두 아무것도 하지 않는다. `aborted`는 `taskSignal().aborted`.

```ts
const dataCollection: Sentry.ExhaustiveDataCollection = {
  userInfo: false, cookies: false, httpHeaders: { request: false, response: false }, httpBodies: [],
  urlQueryParams: false, graphQL: { document: false, variables: false }, genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false }, databaseQueryData: false, queues: false,
  stackFrameVariables: false, frameContextLines: 0,
};
// init: defaultIntegrations: false,
// integrations: [onUncaughtExceptionIntegration(), linkedErrorsIntegration()]  // 리뷰 뒤 거절 통합 제거: AbortError를 삼켜 프로세스가 종료되지 않았다
// environment: 'production', release: process.env.RENDER_GIT_COMMIT, beforeSend: scrubEvent,
// maxBreadcrumbs: 0, tracePropagationTargets: [], sendClientReports: false, includeServerName: false, includeLocalVariables: false
```

- [ ] **Step 4: 호출을 넣는다**

`index.ts`의 첫 import는 `./config/monitoring.js`. 각 `process.exit` 앞에서 `await flushMonitoring()`.

| 위치 | `area` |
|---|---|
| `error.middleware.ts`의 `AppError` ≥500 갈래와 마지막 갈래 (`requestId`) | `api` |
| `ocr-pipeline.service.ts` `recognizeAsset`의 catch (`assetId`) | `ocr` |
| 같은 파일의 "PaddleOCR로 대체합니다" catch (`level: 'warning'`, `assetId`) | `ocr-fallback` |
| `cleanup.service.ts`의 이미지 단위 바깥 catch (`assetId`) | `cleanup` |
| `localization.service.ts`의 `finish` | `translation` |
| `generation.service.ts` `processGenerationImage`의 catch (`jobId`) | `generation` |
| `job-runner.ts`의 `Job failed` (취소 분기 뒤, `jobId`) | `job` |
| `index.ts`의 `logger.error` 2곳 | `lifecycle` |
| `worker.ts` 2곳, `generation-worker.ts`, `cleanup-scheduler.ts`, `cleanup-expired.job.ts`, `deletion.service.ts`, `project.service.ts`의 `logger.error` | `worker` |

번역은 `failedResult`에서 `WeakMap<LanguageTranslationResult, unknown>`에 원래 오류를 담아 두고, `finish`에서 **재시도 뒤에도** `failed`인 결과의 오류만 보낸다. 응답 객체에는 필드를 추가하지 않는다.

- [ ] **Step 5: 설계 문서의 번역 행을 맞춘다**

수집 지점 표의 `번역 미완료(이미지당 1건)` → `재시도 뒤에도 실패한 번역(반복 제한 적용)`.

- [ ] **Step 6: 전체를 확인한다**

Run: `npm --prefix backend test` → 전부 PASS
Run: `npm --prefix backend run build` → 오류 없음

- [ ] **Step 7: 종료 동작이 그대로인지 확인한다**

Run:
```bash
cd backend && node --input-type=module -e "import * as S from '@sentry/node'; S.init({dsn:'http://k@127.0.0.1:9/1',defaultIntegrations:false,integrations:[S.onUnhandledRejectionIntegration({mode:'strict'})]}); Promise.reject(new Error('probe'))"; echo "exit=$?"
```
Expected: `exit=1` (멈추지 않고 종료)

종료 시간은 `SHUTDOWN_GRACE_MS` 25초 + 전송 2초 = 27초로 Render 기본 종료 대기 30초 안이다(`render.yaml`에 별도 설정 없음).

- [ ] **Step 8: 커밋한다** — `feat: 백엔드 오류를 Sentry로 수집`

### Task 3: 프론트 수집

**Files:**
- Create: `frontend/src/lib/monitoringRules.ts`, `frontend/src/lib/monitoring.ts`
- Modify: `frontend/src/main.tsx`, `frontend/package.json` (`"check:monitoring": "node scripts/check-monitoring.mjs"`), `frontend/.env.example`(있으면)
- Test: `frontend/scripts/check-monitoring.mjs`

**Interfaces:**
- Produces:
  - `shouldReportClientError(error: unknown): boolean` — `name`이 `RequestError`, `AbortError`면 false
  - `scrubEvent(event: ErrorEvent, original: unknown): ErrorEvent`
  - `createLimiter(max: number): () => boolean`
  - `monitoringRootOptions(): import('react-dom/client').RootOptions` — 꺼져 있으면 `{}`

- [ ] **Step 1: 패키지를 설치한다**

Run: `npm --prefix frontend install --save-exact @sentry/react@11.29.0`

- [ ] **Step 2: 실패하는 검사 스크립트를 쓴다**

Node 24는 타입을 지우고 `.ts`를 바로 읽으므로 `../src/lib/monitoringRules.ts`를 import한다. `monitoringRules.ts`에는 `import type`만 둔다.

```js
const out = scrubEvent({
  message: 'SECRET', request: { url: 'https://x/share/SECRET' }, user: { id: 'SECRET' }, extra: { a: 'SECRET' },
  exception: { values: [{ type: 'TypeError', value: 'SECRET', stacktrace: { frames: [{ filename: 'https://x/share/SECRET#SECRET', lineno: 3 }] } }] },
}, new TypeError('SECRET'))
assert.ok(!JSON.stringify(out).includes('SECRET'))
assert.equal(out.exception.values[0].stacktrace.frames[0].filename, 'https://x/share/[token]')
assert.equal(scrubEvent({ exception: { values: [] } }, new TypeError('Failed to fetch dynamically imported module: https://x/a.js')).tags.chunk, 'load-failed')
assert.equal(shouldReportClientError(Object.assign(new Error(), { name: 'RequestError' })), false)
assert.equal(shouldReportClientError(new TypeError()), true)
const allow = createLimiter(10)
assert.equal(Array.from({ length: 12 }, allow).filter(Boolean).length, 10)
```

chunk 판별 문구는 `dynamically imported module`, `Importing a module script failed`, `Unable to preload CSS` 세 가지다.

- [ ] **Step 3: 실패를 확인한다**

Run: `npm --prefix frontend run check:monitoring` → FAIL

- [ ] **Step 4: 두 모듈을 구현한다**

`scrubEvent`의 허용 목록은 Task 1과 같고 태그는 `chunk`만 남긴다.

`monitoring.ts`는 `import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN`일 때만 `init`한다. 설정:
- `defaultIntegrations: false`, `integrations: [globalHandlersIntegration(), linkedErrorsIntegration(), dedupeIntegration(), eventFiltersIntegration()]`
- `allowUrls: [window.location.origin]`, `dataCollection`(Task 2의 객체와 같은 값), `maxBreadcrumbs: 0`, `tracePropagationTargets: []`, `sendClientReports: false`
- `beforeSend(event, hint)`: `shouldReportClientError(hint.originalException)`와 `createLimiter(10)`을 통과하면 `scrubEvent`, 아니면 `null`

`monitoringRootOptions`는 `onUncaughtError`, `onCaughtError`, `onRecoverableError`에 `Sentry.reactErrorHandler(callback)`을 건다. callback은 `console.error(error, info.componentStack)` — 핸들러를 넘기면 React의 기본 콘솔 출력이 사라지기 때문이다.

`main.tsx`는 `./lib/monitoring`을 첫 import로 두고 `createRoot(container, monitoringRootOptions())`로 바꾼다.

- [ ] **Step 5: 확인하고 커밋한다**

Run: `npm --prefix frontend run check:monitoring` → PASS
Run: `npm --prefix frontend run build` → 성공
Run: `npm --prefix frontend run lint` → 새 경고 없음
커밋: `feat: 화면 오류를 Sentry로 수집`

### Task 4: 프론트 소스맵 업로드

**Files:**
- Modify: `frontend/vite.config.ts`, `frontend/package.json`

**Interfaces:**
- Consumes: 환경 변수 `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`

- [ ] **Step 1: 설치한다**

Run: `npm --prefix frontend install --save-exact --save-dev @sentry/bundler-plugins@11.29.0`

- [ ] **Step 2: 플러그인을 건다**

`defineConfig(({ isSsrBuild }) => …)`로 바꾼다. `SENTRY_AUTH_TOKEN`이 있고 SSR 빌드가 아닐 때만:
- `build.sourcemap: 'hidden'`
- `sentryVitePlugin`(`@sentry/bundler-plugins/vite`)을 `plugins` 마지막에 둔다: `telemetry: false`, `sourcemaps.delete: true`(업로드가 실패해도 `.map`을 지운다), `errorHandler`는 경고만 출력

- [ ] **Step 3: 토큰 없이 확인한다**

Run: `npm --prefix frontend run build && find frontend/dist -name '*.map' | wc -l` → 빌드 성공, `0`

- [ ] **Step 4: 틀린 토큰으로 확인한다**

Run: `SENTRY_AUTH_TOKEN=invalid SENTRY_ORG=veyrix-studio SENTRY_PROJECT=glocalizer-web npm --prefix frontend run build && find frontend/dist -name '*.map' | wc -l`
Expected: 업로드 경고가 나오고 빌드 성공, `0`

- [ ] **Step 5: 커밋한다** — `build: 프론트 소스맵을 Sentry에 올리고 삭제`

### Task 5: 개인정보처리방침

**Files:**
- Modify: `frontend/src/i18n/legal.ts`, `frontend/src/components/LegalDocument.tsx`와 이를 쓰는 개인정보·약관 페이지
- Test: `frontend/scripts/check-monitoring.mjs`

**Interfaces:**
- Produces: `PRIVACY_EFFECTIVE_DATE: string`. `LEGAL_EFFECTIVE_DATE`는 약관에만 남는다(약관은 바뀌지 않았다).

- [ ] **Step 1: 실패하는 검사를 추가한다**

```js
for (const [lang, { privacy }] of Object.entries(legalDict))
  assert.ok(JSON.stringify(privacy.sections).includes('Sentry'), `${lang} privacy must name Sentry`)
assert.ok(PRIVACY_EFFECTIVE_DATE > LEGAL_EFFECTIVE_DATE)
```

- [ ] **Step 2: 4개 언어의 "외부 서비스" 항목에 문장을 추가한다**

한국어 원문(나머지는 같은 뜻으로 옮긴다):

> Sentry(미국 리전)는 서비스 오류 확인에 사용됩니다. 오류 종류와 코드, 코드 위치, 배포 버전, 요청·작업·이미지 식별자를 보내며 30일 보관합니다. 화면 오류는 브라우저가 Sentry에 직접 보내므로 전송 과정에서 IP 주소가 처리되지만 저장하지 않습니다. 업로드 이미지, 인식 문구, 이메일은 보내지 않습니다.

`PRIVACY_EFFECTIVE_DATE`는 머지하는 날짜로 둔다.

- [ ] **Step 3: 확인하고 커밋한다**

Run: `npm --prefix frontend run check:monitoring` → PASS
Run: `npm --prefix frontend run build` → 성공
커밋: `docs: 처리방침에 Sentry 추가`

### Task 6: 운영 적용 (사용자 확인 필요)

코드가 머지·배포된 뒤에 한다. 계정 설정, 키 입력, 공지는 각각 사용자의 확인을 받는다.

- [ ] 관리자 화면에서 처리방침 변경 공지를 올린다.
- [ ] Sentry `veyrix-studio`에서 IP 저장 차단과 데이터 스크러버를 켠다.
- [ ] 프로젝트 `glocalizer-web`(React), `glocalizer-api`(Node)를 만들고 이메일 알림을 확인한다.
- [ ] 사용자가 Render에 `SENTRY_DSN`, Vercel 운영 환경에 `VITE_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`를 넣고 다시 배포한다.
- [ ] 프로젝트마다 시험 오류를 한 건 보낸다. 원본 JSON에 메시지·URL·IP가 없고, 프론트 스택이 원본 파일 이름으로 보이는지 확인한다.
- [ ] Render의 메모리 사용량이 배포 전과 비슷한지 확인한다.
