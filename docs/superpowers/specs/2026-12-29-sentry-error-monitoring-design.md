# Sentry 에러 모니터링 설계

2026-12-29 · 상태: 승인 대기

## 목적

운영에서 난 오류의 위치를 알 수 있게 한다.

- 프론트: 화면이 터져도 기록이 남지 않는다.
- 백엔드: `safeLogError`가 종류·코드·상태만 남겨서 어디서 터졌는지 알 수 없다.

## 목표와 제외

**목표:** 화면 오류, 서버 500, 이미지 처리 실패를 스택과 함께 모으고 이메일로 알림을 받는다.

**제외:** 성능 추적, 화면 녹화(Session Replay), 프로파일링, Sentry Logs, Slack 알림(무료 플랜에 없음).

**실패로 보는 것:** 이미지, 인식 문구, 토큰, 이메일이 Sentry로 나가는 것. 같은 오류가 반복돼 무료 한도를 다 쓰는 것. Sentry 때문에 서버 동작이 바뀌는 것.

## 접근 방식

| 방식 | 장점 | 단점 |
|---|---|---|
| **에러 수집만 (선택)** | 프론트까지 보이고 알림이 온다 | 외부 처리자가 하나 늘고 처리방침을 고쳐야 한다 |
| 로그에 스택만 추가 | 무료, 외부 전송 없음 | 프론트 오류와 알림이 없다 |
| Sentry 기본 설정 전부 | 설정이 가장 짧다 | 요청 본문·URL 등 지금 일부러 빼는 정보가 나간다 |

수집 지점은 `reportError()` 호출을 직접 넣는다. 로거(pino)에 걸어 자동 전달하는 방법도 있지만, 이미지별 실패 일부는 로그를 남기지 않아 빠진다.

## 백엔드

`backend/src/config/monitoring.ts`를 새로 만든다. 초기화와 `reportError(error, { area, level, tags })`를 여기에 둔다. `SENTRY_DSN`이 없으면 아무것도 하지 않는다. `index.ts`의 첫 import로 둔다(수동 수집만 하므로 `--import`는 필요 없다).

### 수집 지점

| 위치 | 내용 |
|---|---|
| `middleware/error.middleware.ts` | 500 이상인 두 갈래 |
| `ocr/ocr-pipeline.service.ts` | 이미지 OCR 실패, 주력 OCR 대체 발생(warning) |
| `image/cleanup.service.ts` | 이미지 정리 실패 |
| `ai/localization/localization.service.ts` | 재시도 뒤에도 실패한 번역(반복 제한 적용) |
| `services/generation.service.ts` | 이미지 생성 실패 |
| `workers/job-runner.ts` | 작업 실패(취소·임대 상실 분기 뒤) |
| 기존 `logger.error` 자리 | 워커, 정리 작업, 시작·종료 실패 |

업로드 검증 실패(`upload.service.ts`)는 사용자 입력 문제라 제외한다.

### 거르는 규칙

- `AppError`가 아니거나 상태 500 이상인 `AppError`만 보낸다.
- 제외: `MAINTENANCE`, `*_NOT_CONFIGURED`, `GENERATION_DISABLED`, `NOT_IMPLEMENTED`, AI 리뷰·문화권 검토 미설정, `LeaseLostError`, 취소된 작업, 배포 중 종료(종료 실패 자체는 보낸다).
- 제외: 잘못된 요청 본문·업로드·주소 인코딩 때문에 500이 되는 오류.
- 제외: 허용하지 않은 origin의 CORS 오류. 지금 500이 되므로 봇 요청만으로 한도가 찰 수 있다.
- 같은 오류(area·종류·코드·앞쪽 스택 위치 세 곳)는 5분에 한 번만 보낸다. 한 곳만 보면 공용 도우미를 지난 서로 다른 실패가 하나로 묶인다.
- 백엔드 전체는 프로세스당 24시간에 100건까지만 보낸다. 5분 제한만으로는 오류 하나가 월 약 8,600건이 될 수 있다.

### 동작 유지

- `process.exit` 전에 짧은 제한 시간으로 전송을 마친다.
- 처리되지 않은 Promise 거부는 지금처럼 프로세스가 종료되게 SDK의 거절 통합을 쓰지 않는다. Node가 `uncaughtException`으로 올리면 그 통합이 보내고 종료한다. 거절 통합은 `AbortError`를 무시해 서버를 살려 둔다.
- Express 자동 수집은 끈다(중복 방지).

## 프론트

- `main.tsx`의 `createRoot`에 `onUncaughtError`·`onCaughtError`·`onRecoverableError`를 `Sentry.reactErrorHandler`로 연결한다. `AppErrorBoundary`는 그대로 둔다.
- API의 5xx(`RequestError`)는 보내지 않는다. 백엔드가 이미 보낸다.
- 배포 뒤 옛 파일을 못 불러오는 오류는 `chunk-load` 태그를 붙인다.
- `allowUrls`를 서비스 도메인으로 제한해 브라우저 확장 오류를 거른다.
- 한 화면 세션에서 최대 10건만 보낸다.

## 개인정보

프론트와 백엔드에 같은 원칙을 적용한다.

- `dataCollection`의 모든 항목을 끈다. `ExhaustiveDataCollection` 타입으로 새 항목이 몰래 켜지지 않게 한다.
- `maxBreadcrumbs: 0`, 지역 변수 수집 끔, `tracePropagationTargets: []`.
- `beforeSend`에서 **허용한 것만 다시 조립한다:** 오류 종류, 코드, 스택 위치, `area`, `requestId`, `jobId`, `assetId`, 배포 버전.
- **에러 메시지는 보내지 않는다.** `cause`로 이어진 오류도 같다. 이슈 제목에는 메시지 대신 오류 코드를 쓴다.
- Sentry의 파서는 메시지 안의 "at …"도 스택 프레임으로 읽는다. stack에서 메시지 뒤에 있는 위치의 프레임만 남긴다.
- URL 경로는 `dataCollection`으로 끌 수 없다. `/share/:token`이 있으므로 `request`와 `transaction`을 `beforeSend`에서 제거한다.
- Sentry 조직의 IP 저장 차단과 데이터 스크러버를 켠다. 지금은 둘 다 꺼져 있다.

## 배포 파일

- 프론트: `@sentry/bundler-plugins/vite`로 소스맵을 올리고 삭제한다. 빌드 결과에 `.map`이 남지 않는지 확인한다.
- 백엔드: 1차에서는 올리지 않는다. `tsc` 결과물은 읽을 수 있고, Docker 빌드에 인증 토큰을 넣지 않아도 된다.
- 버전: 11.x를 정확한 버전으로 고정한다. 11.30.0은 오늘 나와서 하루 이상 지난 버전을 쓴다.
- 환경 변수: Render `SENTRY_DSN`, Vercel `VITE_SENTRY_DSN`·`SENTRY_AUTH_TOKEN`·`SENTRY_ORG`·`SENTRY_PROJECT`. 운영 환경에만 넣는다.

## 적용 순서

1. 코드를 배포한다. DSN이 없어 동작은 그대로다.
2. 처리방침 4개 언어에 Sentry(미국 리전, 30일 보관, 오류 정보)를 추가하고 `LEGAL_EFFECTIVE_DATE`를 바꾼다. 방침이 화면 안내를 약속하므로 공지도 올린다.
3. 조직의 IP 저장 차단과 데이터 스크러버를 켠다.
4. 프로젝트 `glocalizer-web`, `glocalizer-api`를 만들고 DSN을 운영에 넣는다.
5. 프로젝트마다 시험 오류를 한 건 보내고, 원본 JSON에 메시지·URL·IP가 없는지 확인한다.

## 검증

- 백엔드 단위 테스트: 거르는 규칙, `beforeSend` 결과, 반복 제한.
- 프론트 빌드·린트, 빌드 결과에 `.map`이 없는지 확인.
- 적용 순서 5번의 실제 이벤트 확인.

## 현재 상태

- `sentry` CLI는 `veyrix-studio` 조직(미국 리전)에 로그인돼 있고 프로젝트는 아직 없다.
- 무료 플랜: 1명, 월 에러 5천 건, 30일 보관, 이메일 알림.
