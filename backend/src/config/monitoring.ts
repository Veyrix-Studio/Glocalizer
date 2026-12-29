// Sentry 초기화와 보고. index.ts의 첫 import다. DSN이 없거나 운영이 아니면 아무것도 하지 않는다.
import * as Sentry from '@sentry/node';
import { taskSignal } from '../utils/task-context.js';
import { env } from './env.js';
import { createReporter, scrubEvent, type ReportContext } from './monitoring-rules.js';

const FLUSH_TIMEOUT_MS = 2000;
const enabled = env.NODE_ENV === 'production' && Boolean(env.SENTRY_DSN);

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
};

if (enabled) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: 'production',
    release: process.env.RENDER_GIT_COMMIT,
    // 기본 통합은 요청·콘솔·지역 변수를 모은다. 필요한 것만 나열한다.
    defaultIntegrations: false,
    integrations: [
      Sentry.onUncaughtExceptionIntegration(),
      // strict: 지금처럼 프로세스가 종료된다. 기본값(warn)은 서버를 살려 둔다.
      Sentry.onUnhandledRejectionIntegration({ mode: 'strict' }),
      Sentry.linkedErrorsIntegration(),
    ],
    dataCollection,
    beforeSend: (event) => scrubEvent(event),
    maxBreadcrumbs: 0,
    tracePropagationTargets: [],
    sendClientReports: false,
    includeServerName: false,
    includeLocalVariables: false,
  });
}

const report = createReporter({
  capture: (error, hint) => { Sentry.captureException(error, hint); },
  aborted: () => taskSignal().aborted,
});

export function reportError(error: unknown, context: ReportContext): void {
  if (enabled) report(error, context);
}

/** process.exit 전에 남은 보고를 보낸다. 실패해도 종료를 막지 않는다. */
export async function flushMonitoring(): Promise<void> {
  if (!enabled) return;
  try {
    await Sentry.flush(FLUSH_TIMEOUT_MS);
  } catch {
    // 보내지 못해도 종료는 계속한다.
  }
}
