import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actions, fromEntity, isConflict, rangeFilter, toEntity } from '../src/azure/table.ts';

const REGISTRATION = {
  key: 't:abc234',
  tag: 'abc234',
  email: 'jan@example.com',
  name: null,
  aliases: ['xyz789'],
  providers: [{ provider: 'github', id: '42' }, { provider: 'email', id: 'jan@example.com' }],
  news: true,
  newsAt: '2026-11-21T10:00:00.000Z',
  created: '2026-11-21T10:00:00.000Z',
  count: 3,
};

test('a row becomes an entity in partition r, lists as JSON text, nulls and the etag left out', () => {
  assert.deepEqual(toEntity({ ...REGISTRATION, etag: 'W/"1"', gone: undefined }), {
    partitionKey: 'r',
    rowKey: 't:abc234',
    tag: 'abc234',
    email: 'jan@example.com',
    aliases_json: '["xyz789"]',
    providers_json: '[{"provider":"github","id":"42"},{"provider":"email","id":"jan@example.com"}]',
    news: true,
    newsAt: '2026-11-21T10:00:00.000Z',
    created: '2026-11-21T10:00:00.000Z',
    count: 3,
  });
});

test('an entity read back is the row written, with its etag, the created time still a string', () => {
  const entity = {
    ...toEntity(REGISTRATION),
    etag: 'W/"datetime\'2026-11-21T10%3A00%3A00.1Z\'"',
    timestamp: '2026-11-21T10:00:00.1Z',
    'odata.metadata': 'https://x.table.core.windows.net/$metadata#people/@Element',
  };
  const { name: _, ...stored } = REGISTRATION;
  assert.deepEqual(fromEntity(entity), { ...stored, etag: entity.etag });
  assert.equal(typeof fromEntity(entity).created, 'string');
});

test('an empty list survives the round trip', () => {
  assert.deepEqual(fromEntity({ ...toEntity({ key: 'a', aliases: [] }), etag: 'e' }), { key: 'a', aliases: [], etag: 'e' });
});

test('a row read without its etag is refused', () => {
  assert.throws(() => fromEntity(toEntity({ key: 'a' })), /a.*etag/);
});

test('a field named like the JSON encoding is refused', () => {
  assert.throws(() => toEntity({ key: 'a', providers_json: 'x' }), /providers_json/);
});

test('the ops become one transaction: create, replace with the etag or unconditionally, delete', () => {
  const [put, set, setAny, del] = actions([
    { put: { key: 'a', n: 1 } },
    { set: { key: 'b', etag: 'e1', n: 2 } },
    { set: { key: 'c', n: 3 } },
    { del: 'd' },
  ]);
  assert.deepEqual(put, ['create', { partitionKey: 'r', rowKey: 'a', n: 1 }]);
  assert.deepEqual(set, ['update', { partitionKey: 'r', rowKey: 'b', n: 2 }, 'Replace', { etag: 'e1' }]);
  assert.deepEqual(setAny, ['update', { partitionKey: 'r', rowKey: 'c', n: 3 }, 'Replace', { etag: '*' }]);
  assert.deepEqual(del, ['delete', { partitionKey: 'r', rowKey: 'd' }]);
});

test('a transaction over 100 ops, or naming a row twice, is refused before it is sent', () => {
  const many = Array.from({ length: 101 }, (_, i) => ({ put: { key: `k${i}` } }));
  assert.throws(() => actions(many), /100/);
  assert.doesNotThrow(() => actions(many.slice(0, 100)));
  assert.throws(() => actions([{ put: { key: 'a' } }, { del: 'a' }]), /a.*twice/);
});

test('a conflict, a failed precondition or a missing row answers false; a missing table does not', () => {
  assert.equal(isConflict({ statusCode: 409, code: 'EntityAlreadyExists' }), true);
  assert.equal(isConflict({ statusCode: 412, code: 'UpdateConditionNotSatisfied' }), true);
  assert.equal(isConflict({ statusCode: 404, code: 'ResourceNotFound' }), true);
  assert.equal(isConflict({ statusCode: 404, code: 'TableNotFound' }), false);
  assert.equal(isConflict({ statusCode: 403, code: 'AuthorizationPermissionMismatch' }), false);
  assert.equal(isConflict(new Error('socket hang up')), false);
});

test('a list by prefix is a RowKey range in partition r, its quotes escaped', () => {
  assert.equal(rangeFilter('e:'), "PartitionKey eq 'r' and RowKey ge 'e:' and RowKey lt 'e;'");
  assert.equal(rangeFilter("o'"), "PartitionKey eq 'r' and RowKey ge 'o''' and RowKey lt 'o('");
  assert.equal(rangeFilter(''), "PartitionKey eq 'r'");
});
