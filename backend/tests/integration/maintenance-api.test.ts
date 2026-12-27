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
const savedAt = '2026-12-28T00:00:00.000Z';
const row = (maintenance: boolean, message = '', scope: 'features' | 'all' = 'features') => ({
  maintenance, maintenance_scope: scope, message, updated_at: savedAt, notice_enabled: false, notice_text: '초안', notice_category: 'caution' as const, notice_version: 3, notice_updated_at: savedAt,
});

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
  return res.status === 503 && res.body.error?.code === 'MAINTENANCE';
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

type Layer = { route?: { path: string; stack: Array<{ method: string }> }; handle?: { stack?: Layer[] } };
const collect = (layers: Layer[]): string[] => layers.flatMap(layer => layer.route
  ? [...new Set(layer.route.stack.map(handler => handler.method?.toUpperCase()))].map(method => `${method} ${layer.route!.path}`)
  : collect(layer.handle?.stack ?? []));
const registeredRoutes = () => [...new Set(collect((apiRouter as unknown as { stack: Layer[] }).stack))];

describe('writes during maintenance', () => {
  // 새 쓰기 경로가 생기면 기본으로 막히고, 열려면 ALLOWED에도 적어야 한다.
  it('blocks every registered write except the listed ones', async () => {
    const writes = registeredRoutes()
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

describe('when the whole site is closed', () => {
  beforeEach(() => { vi.mocked(settings.fetchSiteSettings).mockResolvedValue(row(true, '', 'all')); });

  it('blocks every registered read except sign-in, admin and status checks', async () => {
    const reads = registeredRoutes().filter(route => route.startsWith('GET '));
    expect(reads.length).toBeGreaterThan(20);
    const open: string[] = [];
    for (const route of reads) {
      const path = route.split(' ')[1];
      if (/^\/(auth|admin|health)\/./.test(path)) continue;
      if (!(await blocked('GET', path.replace(/:\w+/g, id)))) open.push(path);
    }
    expect(open.sort()).toEqual(['/health', '/site-status']);
    expect((await send('HEAD', '/projects')).status).toBe(503);
  });

  it('keeps the health checks that Render restarts the server by, and sign-in, open', async () => {
    for (const path of ['/health', '/health/ready', '/auth/me', '/admin/me']) expect(await blocked('GET', path), path).toBe(false);
    expect(await blocked('POST', '/auth/login')).toBe(false);
  });

  it('does not open an address that only starts like an open one', async () => {
    for (const path of ['/healthy', '/authors/1', '/administrator', '/site-status/x']) expect(await blocked('GET', path), path).toBe(true);
  });

  it('still saves work in progress and lets an admin read', async () => {
    expect(await blocked('PUT', `/projects/${id}/assets/${id}/editor-state`)).toBe(false);
    expect(await blocked('POST', '/payments/confirm')).toBe(false);
    signedIn(admin);
    expect(await blocked('GET', '/projects/not-an-id/status', bearer(admin))).toBe(false);
    signedIn(member);
    expect(await blocked('GET', '/projects/not-an-id/status', bearer(member))).toBe(true);
  });
});

describe('GET /site-status', () => {
  it('is public and shows only the switch and the message', async () => {
    const res = await send('GET', '/site-status');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ maintenance: true, scope: 'features', message: '곧 끝나요', notice: null });
  });

  it('hides a saved message while maintenance is off', async () => {
    vi.mocked(settings.fetchSiteSettings).mockResolvedValue(row(false, '다음 점검 안내 초안'));
    expect((await send('GET', '/site-status')).body).toEqual({ maintenance: false, scope: 'features', message: '', notice: null });
  });

  it('shows a notice only while it is on', async () => {
    vi.mocked(settings.fetchSiteSettings).mockResolvedValue({ ...row(false), notice_enabled: true });
    expect((await send('GET', '/site-status')).body.notice).toEqual({ version: 3, text: '초안', category: 'caution' });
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
    expect(res.body).toEqual({ maintenance: true, scope: 'features', message: '안내', updatedAt: savedAt });
    expect(settings.saveMaintenance).toHaveBeenCalledWith(admin, { maintenance: true, message: '안내', scope: 'features' });
    expect(await blocked('POST', '/projects')).toBe(true);
  });

  it('refuses members and invalid input', async () => {
    signedIn(member);
    expect((await send('PUT', '/admin/maintenance', bearer(member)).send({ maintenance: false, message: '' })).status).toBe(404);
    signedIn(admin);
    for (const body of [{}, { maintenance: 'true', message: '' }, { maintenance: true, message: 'x'.repeat(201) }, { maintenance: true, message: '', scope: 'some' }]) {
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

describe('/admin/notice', () => {
  it('saves the text and shows it at once', async () => {
    signedIn(admin);
    vi.mocked(settings.saveNotice).mockResolvedValue({ ...row(false), notice_enabled: true, notice_text: '새 공지', notice_category: 'event', notice_version: 4 });
    const res = await send('PUT', '/admin/notice', bearer(admin)).send({ enabled: true, text: ' 새 공지 ', category: 'event' });
    expect(res.body).toEqual({ enabled: true, text: '새 공지', category: 'event', version: 4, updatedAt: savedAt });
    expect(settings.saveNotice).toHaveBeenCalledWith(admin, { enabled: true, text: '새 공지', category: 'event' });
    expect((await send('GET', '/site-status')).body.notice).toEqual({ version: 4, text: '새 공지', category: 'event' });
  });

  it('refuses members, empty notices, long text and unknown categories', async () => {
    signedIn(member);
    expect((await send('PUT', '/admin/notice', bearer(member)).send({ enabled: false, text: '' })).status).toBe(404);
    signedIn(admin);
    for (const body of [{ enabled: true, text: '  ' }, { enabled: true, text: 'x'.repeat(101) }, { text: 'x' }, { enabled: true, text: 'x', category: 'ad' }]) {
      expect((await send('PUT', '/admin/notice', bearer(admin)).send(body)).status).toBe(400);
    }
    expect(settings.saveNotice).not.toHaveBeenCalled();
  });
});
