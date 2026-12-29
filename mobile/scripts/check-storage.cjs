// Local SQLite semantics plus deterministic sync tests. Native crypto, HTTP and
// the app lifecycle are substituted here, so a device build is still required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { readFileSync } = require('node:fs');
const { transformSync } = require('esbuild');
const { randomUUID, createHash } = require('node:crypto');

function load(name, overrides = {}, globals = {}) {
  const file = __dirname + '/../src/' + name + '.ts';
  const source = transformSync(readFileSync(file, 'utf8'), { format: 'cjs', loader: 'ts' }).code;
  const mod = { exports: {} };
  const resolve = (key) => overrides[key] ?? require(key);
  new Function('module', 'exports', 'require', ...Object.keys(globals), source)(
    mod,
    mod.exports,
    resolve,
    ...Object.values(globals),
  );
  return mod.exports;
}
test('indexed item edits, ordering, stale revisions, rollback and missing records', async () => {
  const { schema, applyChanges, decodeRows } = load('inventoryRows');
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  const statements = [];
  const write = async (prev, data, rev) => {
    db.exec('BEGIN');
    try {
      await applyChanges(
        {
          runAsync: async (sql, ...args) => {
            statements.push(sql);
            return db.prepare(sql).run(...args);
          },
        },
        prev,
        data,
        rev,
      );
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  const read = () =>
    decodeRows(
      db.prepare('select body from collection').get().body,
      db.prepare('select id,body from belongings').all(),
    );
  const a = { id: 'a', kind: 'Hat', room: 'Wardrobe', shelf: '1', barcode: 'old' };
  const b = { ...a, id: 'b', barcode: 'new' };
  const first = { items: [a, b], language: 'தமிழ்' };
  await write(undefined, first, 0);
  assert.deepEqual(read(), first);
  statements.length = 0;
  const edited = { ...first, items: [b, { ...a, shelf: '3' }] };
  await write(first, edited, 1);
  assert.equal(statements.length, 2);
  assert.deepEqual(read(), edited);
  await assert.rejects(write(first, first, 1), /another session/);
  await assert.rejects(write(edited, { items: [{ ...a, room: null }] }, 2), /NOT NULL/);
  assert.deepEqual(read(), edited);
  for (const [where, index] of [
    ["room='Wardrobe' AND shelf='3'", 'by_location'],
    ["barcode<>'' AND barcode='old'", 'by_barcode'],
    ["kind='Hat'", 'by_kind'],
  ]) {
    assert.match(
      db.prepare('EXPLAIN QUERY PLAN SELECT id FROM belongings WHERE ' + where).get().detail,
      new RegExp(index),
    );
  }
  const removed = { ...edited, items: [b] };
  await write(edited, removed, 2);
  assert.deepEqual(read(), removed);
  db.exec('DELETE FROM belongings');
  assert.throws(read, /Incomplete/);
  db.close();
});

function phone(storage = new Map(), cloud = new Map()) {
  const app = {
    currentState: 'active',
    addEventListener: (_, fn) =>
      (app.change = (s) => {
        app.currentState = s;
        fn(s);
      }),
  };
  let queued,
    rev = 1,
    offline = false;
  const calls = [];
  const native = {
    uuid: randomUUID,
    keys: async () => ({}),
    envelope: async (_, xray, action, data) => ({ action, ...JSON.parse(data) }),
    pack: async (v) => v,
    unpack: async (v) => v,
    seal: async (aad, data) => ({ iv: 'test', wrappedKey: 'test', ciphertext: data }),
    open: async (aad, box) => JSON.parse(box).ciphertext,
  };
  const modules = {
    '@react-native-async-storage/async-storage': {
      getItem: async (key) => storage.get(key) ?? null,
      setItem: async (k, v) => storage.set(k, v),
      removeItem: async (k) => storage.delete(k),
    },
  };
  const vault = load(
    'vault',
    {
      ...modules,
      './vaultBridge': { bridge:native, endpoint:base=>base+'/api/', serialise:fn=>fn() },
      'expo-crypto': {
        CryptoDigestAlgorithm: { SHA256: 'sha256' },
        CryptoEncoding: { BASE64: 'base64' },
        digestStringAsync: async (algo, part, { encoding }) =>
          createHash(algo).update(part).digest(encoding),
      },
      './model': { database: { parse: (v) => v } },
    },
    {
      process: {
        env: { EXPO_PUBLIC_API_BASE_URL: 'https://example.invalid', EXPO_PUBLIC_API_PUBLIC_KEY: 'test' },
      },
      fetch: async (url, { body }) => {
        if (offline) throw Error('offline');
        const { id, action, box, version } = body;
        calls.push(action);
        if (action === 'device.register') return Response.json({});
        const row = cloud.get(id);
        if (action === 'object.get')
          return row ? Response.json(row) : Response.json({ error: 'not_found' }, { status: 404 });
        if ((row?.version ?? 0) !== version)
          return Response.json({ error: 'version_conflict' }, { status: 409 });
        if (action === 'object.delete') {
          cloud.delete(id);
          return Response.json({});
        }
        if (action !== 'object.put') throw Error('unexpected action');
        const next = { id, version: version + 1, box };
        cloud.set(id, next);
        return Response.json(next);
      },
    },
  );
  const sync = load(
    'autoSync',
    {
      ...modules,
      'react-native': { AppState: app },
      './inventoryStore': { localRevision: () => rev },
      './vault': vault,
    },
    { setTimeout: (fn, ms) => (queued = { fn, ms }), clearTimeout: () => (queued = undefined) },
  );
  return {
    ...sync,
    storage,
    cloud,
    app,
    calls,
    queued: () => queued,
    offline: (v) => (offline = v),
    save: (v, r) => {
      rev = r;
      return sync.committed(v);
    },
    fire: async () => {
      assert.ok(queued);
      const { fn } = queued;
      queued = undefined;
      fn();
      await new Promise(setImmediate);
      assert.equal(sync.getSyncState().busy, false);
    },
  };
}
test('opt-in sync resumes saved changes on restart, backs off offline and stops on reset', async () => {
  const data = { items: ['private'] };
  let p = phone();
  await p.save(data, 1);
  assert.equal(p.queued(), undefined);
  await p.manual('enable', data);
  p.offline(true);
  await p.fire();
  assert.equal(p.queued().ms, 15000);
  await p.fire();
  assert.equal(p.queued().ms, 30000);
  p.app.change('background');
  assert.equal(p.queued(), undefined);
  p.app.change('active');
  assert.equal(p.queued().ms, 1000);
  assert.ok(!JSON.stringify([...p.storage]).includes('private'));
  p = phone(p.storage, p.cloud);
  await p.save(data, 1);
  await p.fire();
  assert.equal(p.storage.get('genie.autoSync.v1'), '1');
  assert.equal(p.getSyncState().message, 'Up to date');
  await p.save(data, 2);
  await p.fire();
  assert.equal(p.calls.filter((a) => a === 'object.put').length, 2);
  await p.replaceLocal(data, () => p.save(data, 3));
  assert.equal(p.queued(), undefined);
  assert.equal(p.storage.has('genie.autoSync.v1'), false);
});
test('reuse verified blocks, stop on version conflict and advance only on confirmed restore', async () => {
  const p = phone();
  const original = { items: ['x'.repeat(32000), 'a'] };
  await p.save(original, 1);
  await p.manual('enable', original);
  await p.fire();
  assert.equal(p.calls.filter((a) => a === 'object.put').length, 3);
  const next = { items: [original.items[0], 'b'] };
  await p.save(next, 2);
  await p.fire();
  assert.equal(p.calls.filter((a) => a === 'object.put').length, 5);
  const identity = () => JSON.parse(p.storage.get('genie.vault.v1'));
  p.cloud.get(identity().root).version++;
  await p.save(original, 3);
  await p.fire();
  assert.equal(p.getSyncState().enabled, false);
  assert.equal(p.queued(), undefined);
  assert.equal(identity().version, 2);
  const restored = await p.manual('read', original);
  assert.deepEqual(restored, next);
  assert.equal(identity().version, 2);
  await p.replaceLocal(restored, () => p.save(restored, 4));
  assert.equal(identity().version, 3);
  assert.equal(p.queued(), undefined);
});
