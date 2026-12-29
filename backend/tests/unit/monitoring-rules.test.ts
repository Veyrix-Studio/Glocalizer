import { defaultStackParser } from '@sentry/node';
import { describe, expect, it, vi } from 'vitest';
import { createReporter, scrubEvent, shouldReport } from '../../src/config/monitoring-rules.js';
import { AppError } from '../../src/errors/app-error.js';
import { DisallowedOriginError } from '../../src/errors/disallowed-origin-error.js';
import { unwrapRow } from '../../src/utils/db-result.js';

const named = (name: string) => Object.assign(new Error(), { name });

describe('shouldReport', () => {
  const yes = (error: unknown) => expect(shouldReport(error, { aborted: false })).toBe(true);
  const no = (error: unknown, aborted = false) => expect(shouldReport(error, { aborted })).toBe(false);

  it('reports unexpected and 5xx errors', () => {
    yes(new TypeError('x'));
    yes(new AppError('OCR_PROVIDER_FAILED'));
    yes(new AppError('OCR_PROVIDER_UNAVAILABLE'));
    yes(new AppError('TRANSLATION_PROVIDER_UNAVAILABLE')); // 운영에서는 번역 전체가 멈춘 상태
    yes(Object.assign(new Error('upstream'), { status: 401 }));
    yes(Object.assign(new Error('upstream'), { status: 401, type: 'invalid_request_error' })); // OpenAI류 SDK 오류
  });

  it('drops expected failures', () => {
    for (const code of ['OCR_TEXT_NOT_FOUND', 'MAINTENANCE', 'NAVER_NOT_CONFIGURED', 'GENERATION_DISABLED',
      'NOT_IMPLEMENTED', 'AI_REVIEW_UNAVAILABLE', 'CULTURE_RISK_UNAVAILABLE'] as const) no(new AppError(code));
    no(named('LeaseLostError'));
    no(new DisallowedOriginError());
    no(named('MulterError'));
    no(Object.assign(new Error(), { type: 'request.aborted', status: 400, expose: true })); // body-parser
    no(Object.assign(new Error(), { code: 'Z_DATA_ERROR', status: 400, expose: true })); // 깨진 gzip 본문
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
      debug_meta: { images: [{ type: 'sourcemap', debug_id: 'd', code_file: 'https://x/share/SECRET' }] },
      exception: { values: [
        { type: 'TypeError', value: 'SECRET', stacktrace: { frames: [
          { filename: 'https://x/share/SECRET?token=SECRET', function: 'f', lineno: 1, vars: { a: 'SECRET' }, context_line: 'SECRET' },
        ] } },
        { type: 'SECRET message', value: 'SECRET' },
      ] },
    });
    expect(JSON.stringify(out)).not.toContain('SECRET');
    expect(out.tags).toEqual({ area: 'api', code: 'INTERNAL_ERROR' });
    expect(out.release).toBe('r');
    expect(out.debug_meta?.images?.[0]).toMatchObject({ debug_id: 'd', code_file: 'https://x/share/[token]' });
    expect(out.exception?.values?.[0]?.value).toBe('INTERNAL_ERROR');
    expect(out.exception?.values?.[0]?.stacktrace?.frames?.[0]).toMatchObject({ filename: 'https://x/share/[token]', function: 'f', lineno: 1 });
    expect(out.exception?.values?.[1]?.type).toBe('Error');
  });

  it('drops a tag value that could carry free text', () => {
    // x-request-id는 요청한 쪽이 아무 값이나 넣을 수 있다.
    const out = scrubEvent({ type: undefined, tags: { area: 'api', requestId: 'me@example.com SECRET', jobId: 'req_1-a' } });
    expect(out.tags).toEqual({ area: 'api', jobId: 'req_1-a' });
  });

  it('never sends frames that came out of an error message', () => {
    // Sentry의 파서는 메시지 안의 "at …"도 프레임으로 읽는다.
    const cause = new Error('at SECRET2 (/tmp/SECRET2.js:3:4)');
    const error = new TypeError('x\nmail at SECRETmail@example.com\n    at SECRET (/SECRET.js:1:2)', { cause });
    const value = (from: Error) => ({ type: from.name, value: from.message, stacktrace: { frames: defaultStackParser(from.stack ?? '') } });
    const event = { type: undefined, exception: { values: [value(cause), value(error)] } };
    expect(JSON.stringify(event)).toContain('SECRET2');
    const out = scrubEvent(event, error);
    expect(JSON.stringify(out)).not.toContain('SECRET');
    expect(out.exception?.values?.[1]?.stacktrace?.frames?.some((frame) => frame.filename?.includes('monitoring-rules.test'))).toBe(true);
  });

  it('drops every frame when the message no longer matches the stack', () => {
    const error = new TypeError('at SECRET (/SECRET.js:1:2)');
    const frames = defaultStackParser(error.stack ?? '');
    error.message = 'changed';
    const out = scrubEvent({ type: undefined, exception: { values: [{ type: 'TypeError', stacktrace: { frames } }] } }, error);
    expect(out.exception?.values?.[0]?.stacktrace?.frames).toEqual([]);
  });

  it('uses [removed] when there is no code', () => {
    const out = scrubEvent({ type: undefined, exception: { values: [{ type: 'TypeError', value: 'SECRET' }] } });
    expect(out.exception?.values?.[0]?.value).toBe('[removed]');
  });
});

describe('createReporter', () => {
  const reporter = (options: { aborted?: boolean; now?: () => number } = {}) => {
    const capture = vi.fn();
    const report = createReporter({ capture, aborted: () => options.aborted ?? false, now: options.now ?? (() => 0) });
    return { capture, report };
  };

  it('sends level and safe tags', () => {
    const { capture, report } = reporter();
    const error = new AppError('OCR_PROVIDER_FAILED');
    report(error, { area: 'ocr-fallback', level: 'warning', tags: { assetId: 'a1' } });
    expect(capture).toHaveBeenCalledWith(error, {
      level: 'warning',
      tags: { area: 'ocr-fallback', code: 'OCR_PROVIDER_FAILED', assetId: 'a1' },
    });
  });

  it('sends the same error once per 5 minutes', () => {
    let time = 0;
    const { capture, report } = reporter({ now: () => time });
    const error = new TypeError('x');
    report(error, { area: 'worker' });
    report(error, { area: 'worker' });
    time = 5 * 60_000;
    report(error, { area: 'worker' });
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('counts each area separately', () => {
    const { capture, report } = reporter();
    const error = new TypeError('x');
    report(error, { area: 'ocr-fallback' });
    report(error, { area: 'ocr' });
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('tells apart failures that share a database helper', () => {
    const failed = { data: null, error: null };
    const thrown = (query: () => unknown) => { try { query(); } catch (error) { return error; } return undefined; };
    const findProject = () => unwrapRow(failed, 'project');
    const findAsset = () => unwrapRow(failed, 'asset');
    const { capture, report } = reporter();
    report(thrown(findProject), { area: 'worker' });
    report(thrown(findAsset), { area: 'worker' });
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('stops at 100 a day', () => {
    let time = 0;
    const { capture, report } = reporter({ now: () => time });
    const error = new TypeError('x');
    for (let i = 0; i < 101; i++) report(error, { area: `a${i}` });
    expect(capture).toHaveBeenCalledTimes(100);
    time = 24 * 60 * 60_000;
    report(error, { area: 'next-day' });
    expect(capture).toHaveBeenCalledTimes(101);
  });

  it('keeps shutdown failures even after tasks are aborted', () => {
    const { capture, report } = reporter({ aborted: true });
    report(new TypeError('x'), { area: 'worker' });
    report(new TypeError('x'), { area: 'lifecycle' });
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it('never throws', () => {
    const report = createReporter({ capture: () => { throw new Error('sdk'); }, aborted: () => false });
    expect(() => report(new TypeError('x'), { area: 'api' })).not.toThrow();
  });
});
