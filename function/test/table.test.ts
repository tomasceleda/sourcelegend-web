import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryTable } from './fakes.ts';

test('put makes a row with an etag, and refuses a key that exists', async () => {
  const t = memoryTable();
  assert.equal(await t.commit([{ put: { key: 'a', n: 1 } }]), true);
  const row = await t.get('a');
  assert.equal(row?.n, 1);
  assert.equal(typeof row?.etag, 'string');
  assert.equal(await t.commit([{ put: { key: 'a', n: 2 } }]), false);
  assert.equal((await t.get('a'))?.n, 1);
});

test('set replaces a row, and conflicts on a stale etag or a missing row', async () => {
  const t = memoryTable();
  await t.commit([{ put: { key: 'a', n: 1, old: true } }]);
  const first = (await t.get('a'))!;
  assert.equal(await t.commit([{ set: { ...first, n: 2, old: undefined } }]), true);
  const second = (await t.get('a'))!;
  assert.equal(second.n, 2);
  assert.equal(second.old, undefined);
  assert.notEqual(second.etag, first.etag);
  assert.equal(await t.commit([{ set: { ...first, n: 3 } }]), false);
  assert.equal(await t.commit([{ set: { key: 'a', n: 4 } }]), true);
  assert.equal((await t.get('a'))?.n, 4);
  assert.equal(await t.commit([{ set: { key: 'b', n: 1 } }]), false);
});

test('del removes a row, and conflicts on a missing one', async () => {
  const t = memoryTable();
  await t.commit([{ put: { key: 'a' } }]);
  assert.equal(await t.commit([{ del: 'a' }]), true);
  assert.equal(await t.get('a'), null);
  assert.equal(await t.commit([{ del: 'a' }]), false);
});

test('a commit is all or none', async () => {
  const t = memoryTable();
  await t.commit([{ put: { key: 'a' } }]);
  assert.equal(await t.commit([{ put: { key: 'b' } }, { put: { key: 'a' } }]), false);
  assert.equal(await t.get('b'), null);
});

test('a row handed out is a copy', async () => {
  const t = memoryTable();
  await t.commit([{ put: { key: 'a', n: 1 } }]);
  const row = (await t.get('a'))!;
  row.n = 2;
  assert.equal((await t.get('a'))?.n, 1);
});

test('list answers the rows under a prefix, in key order', async () => {
  const t = memoryTable();
  await t.commit([{ put: { key: 'e:b' } }, { put: { key: 't:x' } }, { put: { key: 'e:a' } }]);
  assert.deepEqual((await t.list('e:')).map((r) => r.key), ['e:a', 'e:b']);
});
