import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/config/monitoring.js', () => ({ reportError: vi.fn(), flushMonitoring: vi.fn() }));
vi.mock('../../src/repositories/project.repository.js', () => ({ findProjectById: vi.fn() }));
vi.mock('../../src/repositories/user.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findUserByEmail: vi.fn() }));
const { createApp } = await import('../../src/app.js');
const { reportError } = await import('../../src/config/monitoring.js');
const users = await import('../../src/repositories/user.repository.js');
const projects = await import('../../src/repositories/project.repository.js');
const { hashProjectToken } = await import('../../src/utils/hash.js');
const { shouldReport } = await import('../../src/config/monitoring-rules.js');

const app = createApp();
const login = (body: object) => request(app).post('/api/v1/auth/login').send(body);

describe('API error reporting', () => {
  beforeEach(() => vi.resetAllMocks());

  it('reports an unexpected 500 with the request id', async () => {
    const failure = new TypeError('database exploded');
    vi.mocked(users.findUserByEmail).mockRejectedValue(failure);
    const res = await login({ email: 'a@b.com', password: 'correct-password-1' });
    expect(res.status).toBe(500);
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(failure, { area: 'api', tags: { requestId: res.body.error.requestId } });
  });

  it('does not report a 4xx', async () => {
    expect((await login({})).status).toBe(400);
    expect((await request(app).get('/api/v1/nope')).status).toBe(404);
    expect(reportError).not.toHaveBeenCalled();
  });

  // 형식이 틀린 요청은 누구나 반복해 보낼 수 있어, 하루 한도를 채우면 진짜 오류가 묻힌다.
  const sentToSentry = () => vi.mocked(reportError).mock.calls.filter(([error]) => shouldReport(error, { aborted: false }));

  it('leaves a broken compressed body out of Sentry', async () => {
    const res = await request(app).post('/api/v1/auth/login')
      .set('Content-Type', 'application/json').set('Content-Encoding', 'gzip').send('not gzip');
    expect(res.status).toBe(500);
    expect(sentToSentry()).toEqual([]);
  });

  it.each([
    ['without a boundary', 'multipart/form-data', 'x'],
    ['that ends early', 'multipart/form-data; boundary=b', '--b\r\nContent-Disposition: form-data; name="a"; filename="a.png"\r\n\r\nabc'],
  ])('leaves an upload %s out of Sentry', async (_, contentType, body) => {
    const id = 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b';
    vi.mocked(projects.findProjectById).mockResolvedValue({ id, access_token_hash: hashProjectToken('t'), expires_at: new Date(Date.now() + 60_000).toISOString() } as never);
    const res = await request(app).post(`/api/v1/projects/${id}/qa/inspect`)
      .set('X-Project-Token', 't').set('Content-Type', contentType).send(body);
    expect(res.status).toBe(500);
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(sentToSentry()).toEqual([]);
  });
});
