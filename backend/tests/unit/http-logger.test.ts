import { Writable } from 'node:stream';
import express from 'express';
import { pino } from 'pino';
import { pinoHttp } from 'pino-http';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { httpLoggerOptions, redactUrl } from '../../src/config/http-logger.js';

async function loggedLines(url: string, headers: Record<string, string> = {}) {
  const lines: string[] = [];
  const stream = new Writable({ write(chunk, _encoding, callback) { lines.push(chunk.toString()); callback(); } });
  const app = express();
  app.use(pinoHttp(httpLoggerOptions(pino({ level: 'info' }, stream))));
  app.get('/api/v1/auth/me/export.zip', (_req, res) => { res.send('ok'); });
  let call = request(app).get(url);
  for (const [name, value] of Object.entries(headers)) call = call.set(name, value);
  await call;
  return lines.join('');
}

describe('요청 로그', () => {
  it('메일 링크 토큰(?token=)은 주소와 쿼리 어디에도 남기지 않는다', async () => {
    const log = await loggedLines('/api/v1/auth/me/export.zip?token=SECRETBODY.SECRETSIG&keep=1');
    expect(log).not.toContain('SECRETBODY');
    expect(log).not.toContain('SECRETSIG');
    expect(log).toContain('token=[REDACTED]');
    expect(log).toContain('keep=1'); // 다른 쿼리는 그대로 남긴다
  });

  it('로그인 헤더도 계속 가린다', async () => {
    const log = await loggedLines('/api/v1/auth/me/export.zip', { Authorization: 'Bearer LOGINTOKEN' });
    expect(log).not.toContain('LOGINTOKEN');
  });

  it.each([
    ['/api/v1/share/SECRETTOKEN', '/api/v1/share/[REDACTED]'],
    ['/API/V1/SHARE/SECRETTOKEN', '/API/V1/SHARE/[REDACTED]'],
    ['/api/v1/share/SECRETTOKEN/', '/api/v1/share/[REDACTED]/'],
    ['/api/v1/share/SECRETTOKEN/extra?keep=1', '/api/v1/share/[REDACTED]/extra?keep=1'],
    ['/share/SECRETTOKEN', '/share/[REDACTED]'], // 프론트 공유 링크 주소가 API로 잘못 온 경우
  ])('경로의 공유 토큰을 가린다: %s', (url, expected) => {
    expect(redactUrl(url)).toBe(expected);
  });

  it.each([
    '/api/v1/projects/a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d/share',
    '/api/v1/projects/a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d/share?keep=1',
    '/api/v1/auth/sessions/a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d',
    '/api/v1/ogq/stickers?query=share&limit=5',
  ])('비밀값이 없는 주소는 그대로 둔다: %s', (url) => {
    expect(redactUrl(url)).toBe(url);
  });
});
