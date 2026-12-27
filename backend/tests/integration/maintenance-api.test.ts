import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/repositories/user.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findUserById: vi.fn() }));
vi.mock('../../src/repositories/session.repository.js', async importOriginal => ({ ...(await importOriginal<object>()), findSessionById: vi.fn(), touchSessionIfStale: vi.fn() }));
process.env.RATE_LIMIT_MAX_REQUESTS = '1000'; // 모든 쓰기 경로를 차례로 불러 기본 한도를 넘는다.
const { createApp } = await import('../../src/app.js');
const { env } = await import('../../src/config/env.js');
const { apiRouter } = await import('../../src/routes/index.js');
const settings = await import('../../src/repositories/site-settings.repository.js');
const { currentSiteStatus, resetSiteStatusForTests } = await import('../../src/services/site-status.service.js');
const users = await import('../../src/repositories/user.repository.js');
const sessions = await import('../../src/repositories/session.repository.js');
const { signAuthToken } = await import('../../src/utils/jwt.js');

const app = createApp();
const admin = '00000000-0000-4000-8000-000000000001';
const member = '00000000-0000-4000-8000-000000000002';
const sid = '00000000-0000-4000-8000-0000000000aa';
const id = '00000000-0000-4000-8000-0000000000bb';
const bearer = (sub: string, withSid = true) => `Bearer ${signAuthToken({ sub, ver: 0, ...(withSid ? { sid } : {}) })}`;
const row = (maintenance: boolean, message = '') => ({ maintenance, message, updated_at: '2026-12-28T00:00:00.000Z' });

function signedIn(userId: string, sessionPatch: object = {}) {
  vi.mocked(users.findUserById).mockResolvedValue({ id: userId, email: 'a@b.com', session_version: 0, deleting_at: null } as never);
  vi.mocked(sessions.findSessionById).mockResolvedValue({ id: sid, user_id: userId, revoked_at: null, expires_at: new Date(Date.now() + 3600_000).toISOString(), ...sessionPatch } as never);
}
const send = (method: string, path: string, authorization?: string) => {
  const call = request(app)[method.toLowerCase() as 'post'](`/api/v1${path}`);
  return authorization ? call.set('Authorization', authorization) : call;
};
const blocked = async (method: string, path: string, authorization?: string) => {
  const res = await send(method, path, authorization);
  return res.status === 503 && res.body.error.code === 'MAINTENANCE';
};

beforeEach(() => {
  vi.resetAllMocks();
  resetSiteStatusForTests();
  env.ADMIN_USER_IDS = [admin];
  env.ADMIN_EMAILS = [];
  vi.mocked(settings.fetchSiteSettings).mockResolvedValue(row(true, '곧 끝나요'));
});

const ALLOWED = [
  'POST /events', 'POST /feedback', 'POST /payments/confirm',
  'PUT /projects/:projectId/assets/:assetId/editor-state', 'POST /projects/:projectId/finish', 'POST /projects/:projectId/downloads',
  'PATCH /generation/projects/:id/images/:imageId',
  'DELETE /projects/:projectId', 'DELETE /projects/:projectId/share', 'DELETE /generation/projects/:id',
];

describe('writes during maintenance', () => {
  // 새 쓰기 경로가 생기면 기본으로 막히고, 열려면 ALLOWED에도 적어야 한다.
  it('blocks every registered write except the listed ones', async () => {
    type Layer = { route?: { path: string; stack: Array<{ method: string }> }; handle?: { stack?: Layer[] } };
    const collect = (layers: Layer[]): string[] => layers.flatMap(layer => layer.route
      ? [...new Set(layer.route.stack.map(handler => handler.method?.toUpperCase()))].map(method => `${method} ${layer.route!.path}`)
      : collect(layer.handle?.stack ?? []));
    const writes = [...new Set(collect((apiRouter as unknown as { stack: Layer[] }).stack))]
      .filter(route => /^(POST|PUT|PATCH|DELETE) /.test(route) && !/ \/(auth|admin)\//.test(route));
    expect(writes.length).toBeGreaterThan(25);
    const open: string[] = [];
    for (const route of writes) {
      const [method, path] = route.split(' ');
      if (!(await blocked(method, path.replace(/:\w+/g, id)))) open.push(route);
    }
    expect(open.sort()).toEqual([...ALLOWED].sort());
  });

  it('cannot be bypassed by letter case, trailing slashes or encoding', async () => {
    for (const path of ['/Projects', '/projects/', '/PAYMENTS/orders', '/auth/../projects', '/projects/drafts']) {
      const res = await send('POST', path);
      expect([503, 404], path).toContain(res.status);
    }
  });

  it('keeps reads, sign-in and account routes open', async () => {
    expect((await send('GET', '/health')).status).toBe(200);
    expect(await blocked('POST', '/auth/login')).toBe(false);
    expect(await blocked('DELETE', '/auth/me')).toBe(false);
  });

  it('lets an admin work as usual but not a member, an ended session or an old token', async () => {
    signedIn(admin);
    expect(await blocked('POST', '/projects', bearer(admin))).toBe(false);
    expect(await blocked('POST', '/projects', bearer(admin, false))).toBe(true);
    signedIn(admin, { revoked_at: new Date().toISOString() });
    expect(await blocked('POST', '/projects', bearer(admin))).toBe(true);
    signedIn(member);
    expect(await blocked('POST', '/projects', bearer(member))).toBe(true);
  });

  it('allows writes when maintenance is off', async () => {
    vi.mocked(settings.fetchSiteSettings).mockResolvedValue(row(false));
    expect(await blocked('POST', '/projects')).toBe(false);
  });
});

describe('GET /site-status', () => {
  it('is public and shows only the switch and the message', async () => {
    const res = await send('GET', '/site-status');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ maintenance: true, message: '곧 끝나요' });
  });

  it('hides a saved message while maintenance is off', async () => {
    vi.mocked(settings.fetchSiteSettings).mockResolvedValue(row(false, '다음 점검 안내 초안'));
    expect((await send('GET', '/site-status')).body).toEqual({ maintenance: false, message: '' });
  });
});

describe('remembered status', () => {
  it('reads the database once for simultaneous and repeated requests', async () => {
    await Promise.all([currentSiteStatus(), currentSiteStatus()]);
    await currentSiteStatus();
    expect(settings.fetchSiteSettings).toHaveBeenCalledTimes(1);
  });

  it('stays on when a later read fails, and starts off when nothing was ever read', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      expect((await currentSiteStatus()).maintenance).toBe(true);
      vi.setSystemTime(Date.now() + 11_000);
      vi.mocked(settings.fetchSiteSettings).mockRejectedValue(new Error('db down'));
      expect((await currentSiteStatus()).maintenance).toBe(true);
      expect(settings.fetchSiteSettings).toHaveBeenCalledTimes(2);
      resetSiteStatusForTests();
      expect((await currentSiteStatus()).maintenance).toBe(false);
    } finally { vi.useRealTimers(); }
  });

  it('is not overwritten by a read that began before the switch', async () => {
    let finishRead!: (value: ReturnType<typeof row>) => void;
    vi.mocked(settings.fetchSiteSettings).mockReturnValue(new Promise(resolve => { finishRead = resolve; }));
    vi.mocked(settings.saveMaintenance).mockResolvedValue(row(true));
    const slow = currentSiteStatus();
    signedIn(admin);
    await send('PUT', '/admin/maintenance', bearer(admin)).send({ maintenance: true, message: '' });
    finishRead(row(false));
    await slow;
    expect((await currentSiteStatus()).maintenance).toBe(true);
  });
});

describe('/admin/maintenance', () => {
  it('saves who changed it and applies at once', async () => {
    vi.mocked(settings.fetchSiteSettings).mockResolvedValue(row(false));
    expect(await blocked('POST', '/projects')).toBe(false);
    signedIn(admin);
    vi.mocked(settings.saveMaintenance).mockResolvedValue(row(true, '안내'));
    const res = await send('PUT', '/admin/maintenance', bearer(admin)).send({ maintenance: true, message: ' 안내 ' });
    expect(res.body).toEqual({ maintenance: true, message: '안내', updatedAt: '2026-12-28T00:00:00.000Z' });
    expect(settings.saveMaintenance).toHaveBeenCalledWith(admin, true, '안내');
    expect(await blocked('POST', '/projects')).toBe(true);
  });

  it('refuses members and invalid input', async () => {
    signedIn(member);
    expect((await send('PUT', '/admin/maintenance', bearer(member)).send({ maintenance: false, message: '' })).status).toBe(404);
    signedIn(admin);
    for (const body of [{}, { maintenance: 'true', message: '' }, { maintenance: true, message: 'x'.repeat(201) }]) {
      expect((await send('PUT', '/admin/maintenance', bearer(admin)).send(body)).status).toBe(400);
    }
    expect(settings.saveMaintenance).not.toHaveBeenCalled();
  });

  it('reports a failed read instead of showing a guess', async () => {
    signedIn(admin);
    vi.mocked(settings.fetchSiteSettings).mockRejectedValue(new Error('db down'));
    expect((await send('GET', '/admin/maintenance', bearer(admin))).status).toBe(500);
  });
});
