import { beforeEach, describe, expect, it, vi } from 'vitest';

// 표 두 개를 흉내 내어 실제 정렬·범위·서명 규칙대로 답하고, 보낸 요청 수를 센다.
const db = vi.hoisted(() => ({ rows: [] as Array<Record<string, unknown>>, queries: 0, signed: [] as string[][], missing: new Set<string>(), signFailures: 0 }));
vi.mock('../../src/config/supabase.js', () => {
  const query = () => {
    let ids: unknown[] = [];
    const orders: string[] = [];
    const builder = {
      select: () => builder,
      in: (_column: string, values: unknown[]) => { ids = values; return builder; },
      order: (column: string) => { orders.push(column); return builder; },
      range: async (from: number, to: number) => {
        db.queries += 1;
        const rows = db.rows.filter(row => ids.includes(row.project_id)).sort((a, b) => {
          for (const column of orders) if (a[column] !== b[column]) return String(a[column]) < String(b[column]) ? -1 : 1;
          return 0;
        });
        return { data: rows.slice(from, Math.min(to + 1, from + 1000)), error: null };
      },
    };
    return builder;
  };
  return { supabase: { from: query, storage: { from: () => ({ createSignedUrls: async (paths: string[]) => {
    db.signed.push(paths);
    if (db.signFailures-- > 0) return { data: null, error: { message: 'storage down' } };
    return { data: paths.map(path => db.missing.has(path) ? { path, error: 'not found', signedUrl: null } : { path, error: null, signedUrl: `https://signed.example/${path}` }), error: null };
  } }) } } };
});
const { findAssetsByProjectIds } = await import('../../src/repositories/asset.repository.js');
const { createSignedUrls } = await import('../../src/repositories/storage.repository.js');
const { generationWorkspace, generationWorkspaces } = await import('../../src/services/generation.service.js');

const project = (id: string, extra = {}) => ({ id, owner_id: 'owner', prompt: 'cat', reference_path: null, deleting_at: null, ...extra }) as never;
const image = (projectId: string, index: number, extra = {}) => ({ id: `${projectId}-${String(index).padStart(5, '0')}`, project_id: projectId, slot: index % 24, path: `${projectId}/${index}.png`, created_at: '2026-12-31', ...extra });

beforeEach(() => { db.rows = []; db.queries = 0; db.signed = []; db.missing.clear(); db.signFailures = 0; });

describe('project list queries', () => {
  it('reads past the 1000-row limit without losing or repeating rows', async () => {
    db.rows = Array.from({ length: 2500 }, (_, index) => image(index % 2 ? 'a' : 'b', index));
    const rows = await findAssetsByProjectIds(['a', 'b']);
    expect(rows).toHaveLength(2500);
    expect(new Set(rows.map(row => row.id)).size).toBe(2500);
    expect(db.queries).toBe(3);
  });

  it('sends nothing for an account without projects', async () => {
    expect(await generationWorkspaces([])).toEqual([]);
    expect(db.queries + db.signed.length).toBe(0);
  });

  it('loads ten generation projects with one query and one signing request', async () => {
    const ids = Array.from({ length: 10 }, (_, index) => `p${index}`);
    db.rows = ids.flatMap(id => Array.from({ length: 24 }, (_, index) => image(id, index)));
    const list = await generationWorkspaces(ids.map(id => project(id)));
    expect(list.map(item => item.images.length)).toEqual(Array(10).fill(24));
    expect(list[3].images[5].url).toBe('https://signed.example/p3/5.png');
    expect([db.queries, db.signed.length]).toEqual([1, 1]);
  });

  it('keeps the newest attempt last, hides worker fields and returns null for missing files', async () => {
    db.rows = [
      image('p', 2, { slot: 1, created_at: '2026-12-31T02', status: 'completed', lease_token: 'secret', worker_id: 'w', heartbeat_at: 'h', artifact_path: 'x', artifact_removed_at: 'y' }),
      image('p', 1, { slot: 1, created_at: '2026-12-31T01', status: 'failed', path: null }),
    ];
    db.missing.add('p/2.png');
    const result = await generationWorkspace(project('p', { reference_path: 'p/reference.png' }));
    expect(result.images.map(item => item.status)).toEqual(['failed', 'completed']);
    expect(result.images.map(item => item.url)).toEqual([null, null]);
    expect(result.referenceUrl).toBe('https://signed.example/p/reference.png');
    expect(Object.keys(result)).not.toContain('deleting_at');
    for (const key of ['lease_token', 'worker_id', 'heartbeat_at', 'artifact_path', 'artifact_removed_at']) expect(result.images[1]).not.toHaveProperty(key);
  });

  it('retries a failed signing request once, then leaves the files out', async () => {
    db.signFailures = 1;
    expect((await createSignedUrls(['a', 'b'])).size).toBe(2);
    db.signFailures = 2;
    expect((await createSignedUrls(['a', 'b'])).size).toBe(0);
    expect(db.signed).toHaveLength(4);
  });

  it('signs in chunks and skips repeated paths', async () => {
    const urls = await createSignedUrls([...Array.from({ length: 700 }, (_, index) => `f${index}`), 'f0']);
    expect(urls.size).toBe(700);
    expect(db.signed.map(paths => paths.length)).toEqual([500, 200]);
  });
});
