// 화면 오류를 Sentry로 보낸다. main.tsx의 첫 import다. 운영 빌드에 DSN이 없으면 아무것도 하지 않는다.
import * as Sentry from '@sentry/react'
import type { RootOptions } from 'react-dom/client'
import { createLimiter, scrubEvent, shouldReportClientError } from './monitoringRules'

const dsn = import.meta.env.VITE_SENTRY_DSN
const enabled = import.meta.env.PROD && Boolean(dsn)

/** 자동 수집을 모두 끈다. 타입이 항목을 전부 요구해, SDK가 새 항목을 만들면 빌드가 막힌다. */
const dataCollection: Sentry.ExhaustiveDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 0,
}

if (enabled) {
  const allow = createLimiter(10)
  Sentry.init({
    dsn,
    environment: 'production',
    // 기본 통합은 클릭·요청 주소·콘솔을 모은다. 필요한 것만 나열한다.
    defaultIntegrations: false,
    integrations: [
      Sentry.globalHandlersIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
      Sentry.eventFiltersIntegration(),
    ],
    // 브라우저 확장이 낸 오류는 버린다.
    allowUrls: [window.location.origin],
    dataCollection,
    beforeSend: (event, hint) =>
      shouldReportClientError(hint.originalException) && allow() ? scrubEvent(event, hint.originalException) : null,
    maxBreadcrumbs: 0,
    tracePropagationTargets: [],
    sendClientReports: false,
  })
}

/** 렌더 중 난 오류는 window까지 오지 않아 createRoot에서 받는다. 핸들러를 넘기면 React의 콘솔 출력이 사라져 직접 남긴다. */
export function monitoringRootOptions(): RootOptions {
  if (!enabled) return {}
  const handler = Sentry.reactErrorHandler((error, errorInfo) => console.error(error, errorInfo.componentStack))
  return { onUncaughtError: handler, onCaughtError: handler, onRecoverableError: handler }
}
