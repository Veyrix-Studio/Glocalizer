import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/repositories/user.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findUserById: vi.fn() }));
vi.mock('../../src/repositories/session.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findSessionById: vi.fn(), touchSessionIfStale: vi.fn() }));
vi.mock('../../src/repositories/admin.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), fetchUsageStats: vi.fn(), listUsersPage: vi.fn(), listPaymentsPage: vi.fn(), searchUsers: vi.fn(), listBlockedUsers: vi.fn(), saveUserBlock: vi.fn(), fetchAiUsage: vi.fn() }));
process.env.RATE_LIMIT_MAX_REQUESTS = '1000';
const { createApp } = await import('../../src/app.js');
const { env } = await import('../../src/config/env.js');
const { adminRouter } = await import('../../src/routes/admin.routes.js');
const { adminMiddleware } = await import('../../src/middleware/admin.middleware.js');
const users = await import('../../src/repositories/user.repository.js');
const adminData = await import('../../src/repositories/admin.repository.js');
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
  env.ADMIN_EMAILS = [];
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

describe('admin access by email', () => {
  const email = 'team@example.com';
  const asMember = (patch: object) => { env.ADMIN_USER_IDS = []; env.ADMIN_EMAILS = [email]; signedIn(member, { email, ...patch }); return me(bearer(member)); };

  it.each(['google', 'naver'])('accepts a listed email that signed up with %s', async (signup_method) => {
    expect((await asMember({ signup_method })).status).toBe(200);
  });

  it.each(['email', 'kakao', undefined])('refuses a listed email that signed up with %s', async (signup_method) => {
    expect((await asMember({ signup_method })).status).toBe(404);
  });

  it('ignores letter case but refuses other addresses', async () => {
    expect((await asMember({ signup_method: 'google', email: 'Team@Example.com' })).status).toBe(200);
    expect((await asMember({ signup_method: 'google', email: 'other@example.com' })).status).toBe(404);
    expect((await asMember({ signup_method: 'naver', email: null })).status).toBe(404);
  });
});

describe('admin data', () => {
  const get = (path: string) => request(app).get(`/api/v1/admin${path}`).set('Authorization', bearer(admin));
  const secrets = /secret-value/;
  beforeEach(() => signedIn(admin));

  it('lists users without credentials or provider IDs', async () => {
    vi.mocked(adminData.listUsersPage).mockResolvedValue({ total: 41, rows: [{ id: member, email: 'b@c.com', name: '가', signup_method: 'naver', membership_plan: 'creator', membership_expires_at: '2027-01-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z', deleting_at: null, projects: [{ count: 2 }], generation_projects: [{ count: 3 }], password_hash: 'secret-value', naver_id: 'secret-value' } as never] });
    const res = await get('/users?page=2');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ page: 2, pageSize: 20, total: 41, users: [{ id: member, email: 'b@c.com', name: '가', signupMethod: 'naver', plan: 'creator', planExpiresAt: '2027-01-01T00:00:00Z', createdAt: '2026-12-01T00:00:00Z', deleting: false, blocked: false, projectCount: 5 }] });
    expect(JSON.stringify(res.body)).not.toMatch(secrets);
    expect(adminData.listUsersPage).toHaveBeenCalledWith(2, 20);
  });

  it('lists payments without payment keys', async () => {
    vi.mocked(adminData.listPaymentsPage).mockResolvedValue({ total: 1, rows: [{ order_id: 'order_1', plan_id: 'creator', amount: 9900, status: 'done', method: '카드', approved_at: '2026-12-02T00:00:00Z', created_at: '2026-12-01T00:00:00Z', user_id: member, users: { email: 'b@c.com' }, toss_payment_key: 'secret-value', raw_response: { x: 'secret-value' } } as never] });
    const res = await get('/payments');
    expect(res.body).toEqual({ page: 1, pageSize: 20, total: 1, payments: [{ orderId: 'order_1', userId: member, userEmail: 'b@c.com', plan: 'creator', amount: 9900, status: 'done', method: '카드', approvedAt: '2026-12-02T00:00:00Z', createdAt: '2026-12-01T00:00:00Z' }] });
  });

  it('returns usage for the requested period', async () => {
    const stats = { totals: { users: 3 }, daily: [] };
    vi.mocked(adminData.fetchUsageStats).mockResolvedValue(stats as never);
    expect((await get('/overview')).body).toEqual({ days: 30, ...stats });
    expect((await get('/overview?days=7')).body.days).toBe(7);
    expect(adminData.fetchUsageStats).toHaveBeenLastCalledWith(7);
  });

  it.each(['/users?page=0', '/users?page=x', '/payments?page=-1', '/overview?days=9999'])('refuses %s', async (path) => {
    expect((await get(path)).status).toBe(400);
  });

  it('never asks the database for credential columns', () => {
    for (const columns of [adminData.ADMIN_USER_COLUMNS, adminData.ADMIN_USER_OPTION_COLUMNS, adminData.ADMIN_BLOCK_COLUMNS, adminData.ADMIN_PAYMENT_COLUMNS]) {
      expect(columns).not.toMatch(/\*|password|naver_id|kakao_id|supabase_auth_id|toss_payment_key|raw_response|avatar/);
    }
  });
});

describe('blocking a user', () => {
  const put = (userId: string, body: object, from = admin) => request(app).put(`/api/v1/admin/users/${userId}/block`).set('Authorization', bearer(from)).send(body);
  const ban = { blocked: true, days: 7, reason: ' 스팸 ' };
  const account = (id: string, patch: object = {}) => ({ id, email: `${id}@b.com`, signup_method: 'google', session_version: 0, deleting_at: null, ...patch });
  let rows: Record<string, object | null>;
  beforeEach(() => {
    signedIn(admin);
    rows = { [admin]: account(admin), [member]: account(member) };
    vi.mocked(users.findUserById).mockImplementation((async (id: string) => rows[id] ?? null) as never);
    vi.mocked(adminData.saveUserBlock).mockResolvedValue({ blocked_at: '2026-12-28T00:00:00Z', blocked_until: '2027-01-04T00:00:00Z' });
  });

  it('saves who blocked whom, for how long and why', async () => {
    const res = await put(member, ban);
    expect(res.body).toEqual({ id: member, blocked: true, blockedUntil: '2027-01-04T00:00:00Z' });
    expect(adminData.saveUserBlock).toHaveBeenCalledWith(admin, member, { days: 7, reason: '스팸' });
  });

  it('lifts a block', async () => {
    vi.mocked(adminData.saveUserBlock).mockResolvedValue({ blocked_at: null, blocked_until: null });
    expect((await put(member, { blocked: false })).body).toEqual({ id: member, blocked: false, blockedUntil: null });
    expect(adminData.saveUserBlock).toHaveBeenCalledWith(admin, member, null);
  });

  it('never blocks an admin, whether listed by ID or by email', async () => {
    expect((await put(admin, ban)).body.error.code).toBe('USER_NOT_BLOCKABLE');
    env.ADMIN_EMAILS = [`${member}@b.com`];
    expect((await put(member, ban)).body.error.code).toBe('USER_NOT_BLOCKABLE');
    expect(adminData.saveUserBlock).not.toHaveBeenCalled();
  });

  it('refuses unknown or leaving accounts and invalid input', async () => {
    expect((await put(sid, ban)).status).toBe(404);
    rows[member] = account(member, { deleting_at: '2026-12-28T00:00:00Z' });
    expect((await put(member, ban)).status).toBe(404);
    for (const body of [{}, { ...ban, days: 3 }, { blocked: true, reason: '' }, { ...ban, reason: 'x'.repeat(201) }]) expect((await put(member, body)).status).toBe(400);
    expect((await put('not-an-id', ban)).status).toBe(400);
    expect(adminData.saveUserBlock).not.toHaveBeenCalled();
  });

  it('marks admins and already blocked users in the picker and hides expired memberships', async () => {
    vi.mocked(adminData.searchUsers).mockResolvedValue([
      account(admin, { name: '가', membership_plan: 'creator', membership_expires_at: '2020-01-01T00:00:00Z' }),
      account(member, { name: null, membership_plan: 'creator', membership_expires_at: '2999-01-01T00:00:00Z', blocked_at: '2026-01-01T00:00:00Z', blocked_until: null }),
    ] as never);
    const res = await request(app).post('/api/v1/admin/users/search').set('Authorization', bearer(admin)).send({ query: ' 가 ' });
    expect(adminData.searchUsers).toHaveBeenCalledWith('가', 20);
    expect(res.body.users.map((user: { activePlan: string | null; admin: boolean; blocked: boolean }) => [user.activePlan, user.admin, user.blocked])).toEqual([[null, true, false], ['creator', false, true]]);
  });
});

describe('a blocked account', () => {
  const blockedCall = (patch: object, sessionPatch: object = {}) => {
    signedIn(member, patch, sessionPatch);
    // 로그인 확인을 지나면 빈 본문 때문에 400이 된다.
    return request(app).post('/api/v1/feedback').set('Authorization', bearer(member)).send({});
  };

  it('is refused on every signed-in request, with the end date but not the reason', async () => {
    const until = new Date(Date.now() + 3600_000).toISOString();
    const res = await blockedCall({ blocked_at: '2026-01-01T00:00:00Z', blocked_until: until, blocked_reason: 'secret-value' });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatchObject({ code: 'ACCOUNT_BLOCKED', details: { blockedUntil: until } });
    expect(JSON.stringify(res.body)).not.toContain('secret-value');
    expect((await blockedCall({ blocked_at: '2026-01-01T00:00:00Z', blocked_until: null })).body.error.details).toEqual({ blockedUntil: null });
  });

  it('works again once the period has passed', async () => {
    expect((await blockedCall({ blocked_at: '2026-01-01T00:00:00Z', blocked_until: new Date(Date.now() - 1000).toISOString() })).status).toBe(400);
  });

  it('is not revealed to a signed-out session', async () => {
    expect((await blockedCall({ blocked_at: '2026-01-01T00:00:00Z', blocked_until: null }, { revoked_at: '2026-01-02T00:00:00Z' })).status).toBe(401);
  });
});

describe('AI usage', () => {
  it('reads the requested period, or everything without one', async () => {
    signedIn(admin);
    vi.mocked(adminData.fetchAiUsage).mockResolvedValue({ totals: {}, users: [] } as never);
    const get = (query: string) => request(app).get(`/api/v1/admin/ai-usage${query}`).set('Authorization', bearer(admin));
    await get('?days=30');
    await get('');
    expect(vi.mocked(adminData.fetchAiUsage).mock.calls).toEqual([[30], [null]]);
    expect((await get('?days=0')).status).toBe(400);
  });
});
