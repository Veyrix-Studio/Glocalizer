import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/repositories/user.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findUserById: vi.fn() }));
vi.mock('../../src/repositories/session.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findSessionById: vi.fn(), touchSessionIfStale: vi.fn() }));
const { createApp } = await import('../../src/app.js');
const { env } = await import('../../src/config/env.js');
const { adminRouter } = await import('../../src/routes/admin.routes.js');
const { adminMiddleware } = await import('../../src/middleware/admin.middleware.js');
const users = await import('../../src/repositories/user.repository.js');
const sessions = await import('../../src/repositories/session.repository.js');
const { signAuthToken } = await import('../../src/utils/jwt.js');

const app = createApp();
const admin = '00000000-0000-4000-8000-000000000001';
const member = '00000000-0000-4000-8000-000000000002';
const sid = '00000000-0000-4000-8000-0000000000aa';
const bearer = (sub: string) => `Bearer ${signAuthToken({ sub, ver: 0, sid })}`;
const legacyBearer = (sub: string) => `Bearer ${signAuthToken({ sub, ver: 0 })}`;
const sessionFor = (userId: string, patch: object = {}) => ({ id: sid, user_id: userId, revoked_at: null, expires_at: new Date(Date.now() + 3600_000).toISOString(), ...patch });
const me = (authorization?: string) => {
  const call = request(app).get('/api/v1/admin/me');
  return authorization ? call.set('Authorization', authorization) : call;
};
function signedIn(userId: string, userPatch: object = {}, sessionPatch: object = {}) {
  vi.mocked(users.findUserById).mockResolvedValue({ id: userId, email: 'a@b.com', session_version: 0, deleting_at: null, ...userPatch } as never);
  vi.mocked(sessions.findSessionById).mockResolvedValue(sessionFor(userId, sessionPatch) as never);
}

beforeEach(() => {
  vi.resetAllMocks();
  env.ADMIN_USER_IDS = [admin];
});

describe('admin access', () => {
  it('lets a listed account in and forbids caching', async () => {
    signedIn(admin);
    const res = await me(bearer(admin));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ admin: true });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('rejects a request without a token', async () => {
    expect((await me()).status).toBe(401);
  });

  it('answers a normal user exactly like an unknown address', async () => {
    signedIn(member);
    const denied = await me(bearer(member));
    const unknown = await request(app).get('/api/v1/no-such-route');
    expect(denied.status).toBe(404);
    expect(denied.body.error.code).toBe(unknown.body.error.code);
    expect(denied.body.error.message).toBe(unknown.body.error.message);
  });

  it('rejects a signed-out admin session', async () => {
    signedIn(admin, {}, { revoked_at: new Date().toISOString() });
    expect((await me(bearer(admin))).status).toBe(401);
  });

  it('rejects an admin token that has no device session', async () => {
    signedIn(admin);
    expect((await me(legacyBearer(admin))).status).toBe(404);
  });

  it('rejects an admin account that is being deleted', async () => {
    signedIn(admin, { deleting_at: new Date().toISOString() });
    expect((await me(bearer(admin))).status).toBe(401);
  });

  // authMiddleware는 탈퇴 처리 중인 계정의 DELETE 요청을 통과시키므로, 관리자 확인에서 따로 막아야 한다.
  it('rejects a DELETE request from an admin account that is being deleted', () => {
    const next = vi.fn();
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() };
    adminMiddleware({ method: 'DELETE', originalUrl: '/api/v1/admin/x', sid, account: { id: admin, deleting_at: new Date().toISOString() } } as never, res as never, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('lets nobody in when no admin is configured', async () => {
    env.ADMIN_USER_IDS = [];
    signedIn(admin);
    expect((await me(bearer(admin))).status).toBe(404);
  });

  it('hides every registered admin route from a normal user', async () => {
    signedIn(member);
    const routes = adminRouter.stack.flatMap(layer => layer.route
      ? layer.route.stack.map(handler => ({ method: handler.method, path: String(layer.route!.path) })) : []);
    expect(routes.length).toBeGreaterThan(0);
    for (const { method, path } of routes) {
      expect(path.startsWith('/admin/')).toBe(true);
      const call = request(app)[method as 'get'](`/api/v1${path.replace(/:\w+/g, member)}`);
      expect((await call.set('Authorization', bearer(member))).status, `${method} ${path}`).toBe(404);
    }
  });
});
