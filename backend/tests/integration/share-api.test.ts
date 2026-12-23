import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../src/repositories/project.repository.js', () => ({
  findProjectById: vi.fn(), setProjectShareTokenHash: vi.fn(), findProjectByShareTokenHash: vi.fn(),
  insertProject: vi.fn(), deleteProjectRow: vi.fn(), updateProjectStage: vi.fn(), findExpiredProjects: vi.fn(),
}));
vi.mock('../../src/repositories/user.repository.js', () => ({ findUserById: vi.fn() }));
vi.mock('../../src/services/result.service.js', () => ({ getProjectResults: vi.fn() }));
const { createApp } = await import('../../src/app.js');
const repo = await import('../../src/repositories/project.repository.js');
const users = await import('../../src/repositories/user.repository.js');
const resultService = await import('../../src/services/result.service.js');
const { signAuthToken } = await import('../../src/utils/jwt.js');
const { hashProjectToken } = await import('../../src/utils/hash.js');
const app = createApp();
const id = 'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d';
const owner = '00000000-0000-4000-8000-000000000001';
const auth = `Bearer ${signAuthToken({ sub: owner })}`;
const fakeProject = (overrides: Record<string, unknown> = {}) => ({
  id, owner_id: owner, access_token_hash: hashProjectToken('legacy-token'), status: 'completed' as const,
  target_languages: ['en' as const], localization_options: { tone: 'funny' as const, audience: 'teen' as const, translationStyle: 'trendy' as const, highQualityReview: false },
  result_ready: true, expires_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  stage: 'completed', progress: 100, error_code: null, error_message: null, name: '여름 이모티콘', ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.findProjectById).mockResolvedValue(fakeProject());
  vi.mocked(users.findUserById).mockImplementation(async userId => ({ id: userId, session_version: 0 }) as never);
});

describe('project share toggle', () => {
  it('requires login to turn sharing on', async () => {
    expect((await request(app).post(`/api/v1/projects/${id}/share`)).status).toBe(401);
    expect(repo.setProjectShareTokenHash).not.toHaveBeenCalled();
  });

  it('denies other accounts', async () => {
    const other = `Bearer ${signAuthToken({ sub: '00000000-0000-4000-8000-000000000009' })}`;
    expect((await request(app).post(`/api/v1/projects/${id}/share`).set('Authorization', other)).status).toBe(404);
  });

  it('turns sharing on and returns a fresh token, storing only its hash', async () => {
    const res = await request(app).post(`/api/v1/projects/${id}/share`).set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.length).toBeGreaterThan(20);
    expect(repo.setProjectShareTokenHash).toHaveBeenCalledWith(id, hashProjectToken(res.body.token));
  });

  it('turns sharing off', async () => {
    const res = await request(app).delete(`/api/v1/projects/${id}/share`).set('Authorization', auth);
    expect(res.status).toBe(204);
    expect(repo.setProjectShareTokenHash).toHaveBeenCalledWith(id, null);
  });
});

describe('GET /api/v1/share/:token (public, no login)', () => {
  it('returns 404 for an unknown token', async () => {
    vi.mocked(repo.findProjectByShareTokenHash).mockResolvedValue(null);
    expect((await request(app).get('/api/v1/share/does-not-exist')).status).toBe(404);
  });

  it('returns 404 for a project that is not ready yet, even with a valid token', async () => {
    vi.mocked(repo.findProjectByShareTokenHash).mockResolvedValue(fakeProject({ result_ready: false }) as never);
    expect((await request(app).get('/api/v1/share/some-token')).status).toBe(404);
    expect(resultService.getProjectResults).not.toHaveBeenCalled();
  });

  it('returns the read-only result for a ready, shared project without any auth header', async () => {
    vi.mocked(repo.findProjectByShareTokenHash).mockResolvedValue(fakeProject() as never);
    vi.mocked(resultService.getProjectResults).mockResolvedValue({ projectId: id, status: 'completed', targetLanguages: ['en'], assets: [] });
    const res = await request(app).get('/api/v1/share/some-token');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: '여름 이모티콘', projectId: id, status: 'completed', targetLanguages: ['en'], assets: [] });
    expect(resultService.getProjectResults).toHaveBeenCalledWith(id);
  });
});
