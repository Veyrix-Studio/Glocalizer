import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import pg from 'pg';

// Explicit local-only connection, with an isolated database removed after the test.
const url = process.env.LIBRARY_TEST_DATABASE_URL;
test('project organization migration and transactions', { skip: !url }, async t => {
  const parsed = new URL(url);
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname), 'Use a local test PostgreSQL server');
  const admin = new pg.Client({ connectionString: url });
  await admin.connect();
  const database = `library_test_${randomUUID().replaceAll('-', '')}`;
  await admin.query(`create database "${database}"`);
  parsed.pathname = `/${database}`;
  const db = new pg.Client({ connectionString: parsed.toString() });
  await db.connect();
  try {
    for (const role of ['anon', 'authenticated', 'service_role']) {
      if (!(await admin.query('select 1 from pg_roles where rolname = $1', [role])).rowCount) await admin.query(`create role ${role}`);
    }
    await db.query(`create table users (id uuid primary key, deleting_at timestamptz);
      create table projects (id uuid primary key, owner_id uuid references users(id) on delete cascade, deleting_at timestamptz);
      create table generation_projects (id uuid primary key, owner_id uuid not null references users(id) on delete cascade, deleting_at timestamptz);`);
    await db.query(await readFile(new URL('../../supabase/migrations/20261231060000_project_library.sql', import.meta.url), 'utf8'));
    const owner = randomUUID(), other = randomUUID();
    await db.query('insert into users(id) values ($1), ($2)', [owner, other]);
    const snapshot = async (who = owner) => (await db.query('select library_snapshot($1) as data', [who])).rows[0].data;
    const change = async (command, version, who = owner, connection = db) => (await connection.query('select library_change($1, $2, $3) as data', [who, version ?? (await snapshot(who)).version, command])).rows[0].data;
    // Reproduce the production owner-first creation guard, not just the new migration.
    await db.query(`create function test_existing_owner_guard() returns trigger language plpgsql as $$ begin perform 1 from users where id=new.owner_id for update; return new; end $$;
      create trigger guard_project_deletion before insert or update on projects for each row execute function test_existing_owner_guard();
      create trigger guard_project_deletion before insert or update on generation_projects for each row execute function test_existing_owner_guard();`);
    let folder, second, a = randomUUID(), b = randomUUID(), foreign = randomUUID();
    await t.test('existing accounts start empty; folder create and rename persist', async () => {
      assert.deepEqual(await snapshot(), { version: 0, folders: [], assignments: {}, views: {} });
      folder = (await change({ action: 'create', name: 'Rabbit' })).folders[0].id;
      second = (await change({ action: 'create', name: 'Bear' })).folders[1].id;
      await change({ action: 'rename', folderId: folder, name: 'Rabbit series' });
      assert.equal((await snapshot()).folders[0].name, 'Rabbit series');
    });
    await t.test('new localization and generation projects are filed in their insert transaction', async () => {
      await db.query('insert into projects(id, owner_id, folder_id) values($1,$2,$3)', [a, owner, folder]);
      await db.query('insert into generation_projects(id, owner_id, folder_id) values($1,$2,$3)', [b, owner, folder]);
      assert.deepEqual((await snapshot()).assignments, { [`localization:${a}`]: folder, [`generation:${b}`]: folder });
    });
    await t.test('ownership enforced for folder use, rename, deletion and project moves', async () => {
      await db.query('insert into projects(id, owner_id) values($1,$2)', [foreign, other]);
      for (const command of [{ action: 'rename', folderId: folder, name: 'Stolen' }, { action: 'delete', folderId: folder }, { action: 'move', key: `localization:${foreign}`, folderId: folder }]) {
        await assert.rejects(change(command, undefined, other), { code: 'PT404' });
      }
      await assert.rejects(change({ action: 'move', key: `localization:${foreign}`, folderId: folder }), { code: 'PT404' });
      await assert.rejects(db.query('insert into projects(id, owner_id, folder_id) values($1,$2,$3)', [randomUUID(), other, folder]), { code: 'PT404' });
      await assert.rejects(db.query('insert into projects(id, folder_id) values($1,$2)', [randomUUID(), folder]), { code: 'PT404' });
    });
    const ak = `localization:${a}`, bk = `generation:${b}`;
    await t.test('global and folder order are independent and survive sorting changes', async () => {
      await change({ action: 'view', scope: 'all', sort: 'custom', keys: [bk, ak] });
      await change({ action: 'view', scope: folder, sort: 'custom', keys: [ak, bk] });
      await change({ action: 'view', scope: folder, sort: 'name' });
      const data = await snapshot();
      assert.deepEqual(data.views.all.keys, [bk, ak]);
      assert.deepEqual(data.views[folder], { sort: 'name', keys: [ak, bk] });
      await change({ action: 'move', key: bk, folderId: folder });
      assert.deepEqual((await snapshot()).views[folder].keys, [ak, bk], 'Moving to the same folder is a no-op');
    });
    await t.test('moving a project preserves global order and prepends destination order', async () => {
      await change({ action: 'view', scope: second, sort: 'custom', keys: [] });
      await change({ action: 'move', key: ak, folderId: second });
      const data = await snapshot();
      assert.deepEqual(data.views.all.keys, [bk, ak]);
      assert.deepEqual(data.views[folder].keys, [bk]);
      assert.deepEqual(data.views[second].keys, [ak]);
      await assert.rejects(change({ action: 'view', scope: folder, sort: 'custom', keys: [ak] }), { code: 'PT409' });
      await assert.rejects(change({ action: 'view', scope: 'all', sort: 'custom', keys: [bk, bk] }), { code: 'PT409' });
    });
    await t.test('new projects prepend saved global and destination orders', async () => {
      const fresh = randomUUID();
      await db.query('insert into projects(id, owner_id, folder_id) values($1,$2,$3)', [fresh, owner, second]);
      assert.equal((await snapshot()).views.all.keys[0], `localization:${fresh}`);
      assert.equal((await snapshot()).views[second].keys[0], `localization:${fresh}`);
      await db.query('delete from projects where id=$1', [fresh]);
      assert.deepEqual((await snapshot()).views.all.keys, [bk, ak]);
    });
    await t.test('simultaneous saves reject the stale writer', async () => {
      const peer = new pg.Client({ connectionString: parsed.toString() });
      await peer.connect();
      try {
        const version = (await snapshot()).version;
        const results = await Promise.allSettled([
          change({ action: 'rename', folderId: folder, name: 'Device A' }, version),
          change({ action: 'rename', folderId: folder, name: 'Device B' }, version, owner, peer),
        ]);
        assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
        assert.equal(results.find(result => result.status === 'rejected').reason.code, 'PT409');
      } finally { await peer.end(); }
    });
    await t.test('concurrent project creation and folder save use the existing owner-first lock order', async () => {
      const peer = new pg.Client({ connectionString: parsed.toString() });
      await peer.connect();
      const fresh = randomUUID();
      const version = (await snapshot()).version;
      try {
        await peer.query('begin');
        await peer.query('select 1 from users where id=$1 for update', [owner]);
        const rename = change({ action: 'rename', folderId: folder, name: 'Concurrent folder' }, version);
        // The rename must wait for the owner, leaving the library row free for this insert.
        await peer.query("set local lock_timeout = '2s'");
        await peer.query('insert into projects(id,owner_id,folder_id) values($1,$2,$3)', [fresh, owner, folder]);
        await peer.query('commit');
        await assert.rejects(rename, { code: 'PT409' });
        await db.query('delete from projects where id=$1', [fresh]);
      } finally { await peer.query('rollback'); await peer.end(); }
    });
    await t.test('deleting a folder unfiles projects and preserves their contents/global order', async () => {
      await change({ action: 'view', scope: 'unfiled', sort: 'custom', keys: [] });
      await change({ action: 'delete', folderId: second });
      const data = await snapshot();
      assert.equal(data.assignments[ak], undefined);
      assert.equal(data.views[second], undefined);
      assert.deepEqual(data.views.unfiled.keys, [ak]);
      assert.deepEqual(data.views.all.keys, [bk, ak]);
      assert.equal((await db.query('select count(*) from projects where id=$1', [a])).rows[0].count, '1');
    });
    await t.test('project deletion cleans assignments and every saved order', async () => {
      await db.query('delete from generation_projects where id=$1', [b]);
      const data = await snapshot();
      assert.equal(data.assignments[bk], undefined);
      assert.deepEqual(data.views.all.keys, [ak]);
      assert.deepEqual(data.views[folder].keys, []);
    });
    await t.test('metadata and security-definer functions are backend-only', async () => {
      const grants = await db.query("select has_function_privilege('authenticated', 'library_change(uuid, integer, jsonb)', 'execute') as mutate, has_function_privilege('anon', 'library_snapshot(uuid)', 'execute') as read");
      assert.deepEqual(grants.rows[0], { mutate: false, read: false });
      await db.query('delete from users where id=$1', [owner]);
      assert.deepEqual(await snapshot(), { version: 0, folders: [], assignments: {}, views: {} });
    });
  } finally {
    await db.end();
    await admin.query(`drop database "${database}" with (force)`);
    await admin.end();
  }
});
