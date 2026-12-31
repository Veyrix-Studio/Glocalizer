import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/errors/app-error.js';
import { errorMiddleware } from '../../src/middleware/error.middleware.js';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../src/config/supabase.js', () => ({ supabase: { rpc } }));
vi.mock('../../src/middleware/auth.middleware.js', () => ({
  authMiddleware: (req: express.Request, _res: express.Response, next: express.NextFunction) => {
    if (req.header('authorization') !== 'Bearer fixture') return next(new AppError('UNAUTHORIZED'));
    req.auth = { sub: 'account-owner' };
    next();
  },
  requireAuth: (req: express.Request) => req.auth,
}));
const { libraryRouter } = await import('../../src/routes/library.routes.js');
const app = express();
app.use(express.json(), libraryRouter, errorMiddleware);
const folder = '7b5a95e1-fbf2-4f05-8b5b-8ce97dd48154';
const key = `generation:${folder}`;
const state = { version: 1, folders: [], assignments: {}, views: {} };
beforeEach(() => { vi.clearAllMocks(); rpc.mockResolvedValue({ data: state, error: null }); });

describe('account project organization API', () => {
  it('requires authentication for reads and writes', async () => {
    expect((await request(app).get('/library')).status).toBe(401);
    expect((await request(app).post('/library').send({})).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });
  it('reads only the authenticated account snapshot', async () => {
    const result = await request(app).get('/library?owner=someone-else').set('Authorization', 'Bearer fixture');
    expect(result.body).toEqual(state);
    expect(rpc).toHaveBeenCalledWith('library_snapshot', { p_owner: 'account-owner' });
  });
  it.each([
    { action: 'create', name: ' Rabbit ' },
    { action: 'rename', folderId: folder, name: 'Rabbit' },
    { action: 'delete', folderId: folder },
    { action: 'move', key, folderId: null },
    { action: 'view', scope: folder, sort: 'custom', keys: [key] },
    { action: 'view', scope: 'unfiled', sort: 'newest' },
  ])('validates and forwards $action with owner and expected version', async command => {
    const response = await request(app).post('/library').set('Authorization', 'Bearer fixture').send({ version: 0, owner: 'attacker', ...command });
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('library_change', { p_owner: 'account-owner', p_version: 0, p_command: { ...command, ...('name' in command ? { name: command.name.trim() } : {}) } });
  });
  it.each([
    { action: 'create', name: '   ' },
    { action: 'create', name: 'a'.repeat(61) },
    { action: 'rename', folderId: 'invalid', name: 'Rabbit' },
    { action: 'move', key: 'unknown', folderId: null },
    { action: 'view', scope: 'all', sort: 'custom' },
    { action: 'view', scope: 'all', sort: 'name', keys: [] },
    { action: 'view', scope: 'all', sort: 'custom', keys: [key, key] },
  ])('rejects invalid payload %#', async command => {
    const response = await request(app).post('/library').set('Authorization', 'Bearer fixture').send({ version: 0, ...command });
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each([['PT409', 409, 'LIBRARY_CONFLICT'], ['PT404', 404, 'NOT_FOUND'], ['PT400', 400, 'INVALID_REQUEST'], ['XX000', 500, 'INTERNAL_ERROR']])('maps %s safely', async (code, status, expected) => {
    rpc.mockResolvedValue({ data: null, error: { code, message: 'private database detail' } });
    const response = await request(app).post('/library').set('Authorization', 'Bearer fixture').send({ version: 0, action: 'create', name: 'Rabbit' });
    expect(response.status).toBe(status);
    expect(response.body.error.code).toBe(expected);
    expect(response.text).not.toContain('private database detail');
  });
});
