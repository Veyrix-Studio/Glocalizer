import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/config/monitoring.js', () => ({ reportError: vi.fn(), flushMonitoring: vi.fn() }));
vi.mock('../../src/repositories/user.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findUserByEmail: vi.fn() }));
const { createApp } = await import('../../src/app.js');
const { reportError } = await import('../../src/config/monitoring.js');
const users = await import('../../src/repositories/user.repository.js');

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
});
