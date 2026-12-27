import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/repositories/user.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findUserByEmail: vi.fn() }));
vi.mock('../../src/repositories/session.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), insertSession: vi.fn() }));
const { createApp } = await import('../../src/app.js');
const users = await import('../../src/repositories/user.repository.js');
const sessions = await import('../../src/repositories/session.repository.js');
const { hashPassword } = await import('../../src/utils/password.js');

const app = createApp();
const password = 'correct-password-1';
const login = (value: string) => request(app).post('/api/v1/auth/login').send({ email: 'a@b.com', password: value });

describe('signing in to a blocked account', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    vi.mocked(users.findUserByEmail).mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000002', email: 'a@b.com', password_hash: await hashPassword(password),
      signup_method: 'email', deleting_at: null, blocked_at: '2026-01-01T00:00:00Z', blocked_until: null, blocked_reason: 'secret-value',
    } as never);
  });

  it('is refused without creating a session', async () => {
    const res = await login(password);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_BLOCKED');
    expect(JSON.stringify(res.body)).not.toContain('secret-value');
    expect(sessions.insertSession).not.toHaveBeenCalled();
  });

  it('does not reveal the block to someone without the password', async () => {
    expect((await login('wrong-password-1')).body.error.code).toBe('INVALID_CREDENTIALS');
  });
});
