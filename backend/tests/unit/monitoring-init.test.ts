import { beforeEach, describe, expect, it, vi } from 'vitest';

const sentry = vi.hoisted(() => ({
  init: vi.fn(), captureException: vi.fn(), flush: vi.fn(async () => true),
  onUncaughtExceptionIntegration: vi.fn(() => 'uncaught'),
  onUnhandledRejectionIntegration: vi.fn((options: { mode: string }) => `rejection:${options.mode}`),
  linkedErrorsIntegration: vi.fn(() => 'linked'),
}));
const settings = vi.hoisted(() => ({ env: {} as Record<string, unknown> }));
vi.mock('@sentry/node', () => sentry);
vi.mock('../../src/config/env.js', () => settings);

const load = async (env: Record<string, unknown>) => {
  vi.resetModules();
  settings.env = env;
  return import('../../src/config/monitoring.js');
};
const production = { NODE_ENV: 'production', SENTRY_DSN: 'https://key@example.ingest.sentry.io/1' };

describe('monitoring setup', () => {
  beforeEach(() => vi.clearAllMocks());

  it('stays off without a DSN or outside production', async () => {
    for (const env of [{ NODE_ENV: 'production' }, { ...production, NODE_ENV: 'development' }]) {
      const { reportError, flushMonitoring } = await load(env);
      reportError(new TypeError('x'), { area: 'api' });
      await flushMonitoring();
    }
    expect(sentry.init).not.toHaveBeenCalled();
    expect(sentry.captureException).not.toHaveBeenCalled();
    expect(sentry.flush).not.toHaveBeenCalled();
  });

  it('collects nothing extra and keeps the crash behaviour', async () => {
    await load(production);
    const options = sentry.init.mock.calls[0][0];
    expect(options).toMatchObject({
      dsn: production.SENTRY_DSN, environment: 'production', defaultIntegrations: false,
      integrations: ['uncaught', 'rejection:strict', 'linked'],
      maxBreadcrumbs: 0, tracePropagationTargets: [], sendClientReports: false, includeServerName: false, includeLocalVariables: false,
      dataCollection: { userInfo: false, cookies: false, httpBodies: [], urlQueryParams: false, stackFrameVariables: false, frameContextLines: 0 },
    });
    expect(options.beforeSend({ type: undefined, message: 'SECRET' }).message).toBeUndefined();
    expect(options.tracesSampleRate).toBeUndefined();
  });

  it('forwards reports and never rejects on flush', async () => {
    const { reportError, flushMonitoring } = await load(production);
    const error = new TypeError('x');
    reportError(error, { area: 'worker' });
    expect(sentry.captureException).toHaveBeenCalledWith(error, { level: 'error', tags: { area: 'worker' } });
    sentry.flush.mockRejectedValueOnce(new Error('offline'));
    await expect(flushMonitoring()).resolves.toBeUndefined();
    expect(sentry.flush).toHaveBeenCalledWith(2000);
  });
});
