import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attachEmail, encodeKey, newTag, normalEmail, signIn } from '../src/registrations.ts';
import type { Identity } from '../src/registrations.ts';
import { fakeDeps, memoryTable } from './fakes.ts';

const TAG = /^[a-z0-9]{5,12}$/;

// A fresh table, and a clock the test moves.
function people() {
  const clock = { at: new Date('2026-11-21T10:00:00Z') };
  const deps = fakeDeps({ now: () => clock.at });
  return { deps, clock, table: deps.people };
}

const github = (email: string | null = null): Identity => ({ provider: 'github', id: '1001', email, name: 'Jan Novák' });
const google = (email: string | null = 'jan@example.com'): Identity => ({ provider: 'google', id: 'g-77', email, name: 'Jan' });
const typed = (email: string): Identity => ({ provider: 'email', id: email, email, name: null });
const aad = (): Identity => ({ provider: 'aad', id: 'oid-5', email: null, name: 'J. Novák' });

test('a new person gets a new tag and the three rows', async () => {
  const { deps, table } = people();
  const { reg, made } = await signIn(deps, google(), false);
  assert.equal(made, true);
  assert.match(reg.tag, TAG);
  assert.deepEqual(reg, {
    tag: reg.tag,
    email: 'jan@example.com',
    name: 'Jan',
    aliases: [],
    providers: [{ provider: 'google', id: 'g-77' }],
    news: false,
    newsAt: null,
    created: '2026-11-21T10:00:00.000Z',
  });
  assert.equal((await table.get(`t:${reg.tag}`))?.email, 'jan@example.com');
  assert.equal((await table.get(`e:${encodeKey('jan@example.com')}`))?.tag, reg.tag);
  assert.equal((await table.get(`i:${encodeKey('google:g-77')}`))?.tag, reg.tag);
});

test('the same identity again gives the same tag', async () => {
  const { deps } = people();
  const first = await signIn(deps, google(), false);
  const again = await signIn(deps, google(), false);
  assert.equal(again.made, false);
  assert.equal(again.reg.tag, first.reg.tag);
});

test('the same email through google after github is one registration with two providers', async () => {
  const { deps, table } = people();
  const first = await signIn(deps, github('jan@example.com'), false);
  const second = await signIn(deps, google(), false);
  assert.equal(second.made, false);
  assert.equal(second.reg.tag, first.reg.tag);
  assert.deepEqual(second.reg.providers, [
    { provider: 'github', id: '1001' },
    { provider: 'google', id: 'g-77' },
  ]);
  assert.equal((await table.get(`i:${encodeKey('google:g-77')}`))?.tag, first.reg.tag);
  assert.equal((await table.list('t:')).length, 1);
});

test('the same email typed after github is one registration with two providers, and no identity row for it', async () => {
  const { deps, table } = people();
  const first = await signIn(deps, github('jan@example.com'), false);
  const second = await signIn(deps, typed('jan@example.com'), false);
  assert.equal(second.reg.tag, first.reg.tag);
  assert.deepEqual(second.reg.providers, [
    { provider: 'github', id: '1001' },
    { provider: 'email', id: 'jan@example.com' },
  ]);
  assert.equal((await table.list('i:')).length, 1);
  assert.equal((await signIn(deps, typed('jan@example.com'), false)).reg.providers.length, 2);
});

test('normalEmail trims and lowercases, and refuses what is not an address', () => {
  assert.equal(normalEmail(' Jan@Example.COM '), 'jan@example.com');
  assert.equal(normalEmail('a@b'), null);
  assert.equal(normalEmail(`${'a'.repeat(288)}@example.com`), null);
  assert.equal(normalEmail('two words@x.cz'), null);
  assert.equal(normalEmail(''), null);
});

test('an email in another shape finds the same registration', async () => {
  const { deps } = people();
  const first = await signIn(deps, google(), false);
  const again = await signIn(deps, typed(normalEmail(' Jan@Example.COM ')!), false);
  assert.equal(again.reg.tag, first.reg.tag);
});

for (const email of ["a/b#c?d+e'f@example.com", 'ž@example.com']) {
  test(`the email ${email} is stored and found again`, async () => {
    const { deps, table } = people();
    const first = await signIn(deps, typed(email), false);
    assert.equal(first.reg.email, email);
    const again = await signIn(deps, google(email), false);
    assert.equal(again.made, false);
    assert.equal(again.reg.tag, first.reg.tag);
    for (const row of await table.list('')) assert.match(row.key, /^[tei]:[A-Za-z0-9_-]+$/);
  });
}

test('a sign-in with no email is found again by provider and id, and an email arriving later fills it in', async () => {
  const { deps, table } = people();
  const first = await signIn(deps, github(), false);
  assert.equal(first.reg.email, null);
  assert.deepEqual(await table.list('e:'), []);
  const again = await signIn(deps, github(), false);
  assert.deepEqual([again.reg.tag, again.made], [first.reg.tag, false]);
  const later = await signIn(deps, github('jan@example.com'), false);
  assert.equal(later.reg.tag, first.reg.tag);
  assert.equal(later.reg.email, 'jan@example.com');
  assert.equal((await table.get(`e:${encodeKey('jan@example.com')}`))?.tag, first.reg.tag);
});

test('a name is filled in when the row lacks one, and never replaced', async () => {
  const { deps } = people();
  await signIn(deps, typed('jan@example.com'), false);
  assert.equal((await signIn(deps, google(), false)).reg.name, 'Jan');
  assert.equal((await signIn(deps, github('jan@example.com'), false)).reg.name, 'Jan');
});

test('merging: the older row without an email stays and takes the newer one', async () => {
  const { deps, clock, table } = people();
  const a = await signIn(deps, github(), false);
  clock.at = new Date('2026-11-22T10:00:00Z');
  const b = await signIn(deps, google(), true);
  clock.at = new Date('2026-11-23T10:00:00Z');
  const merged = await signIn(deps, github('jan@example.com'), false);
  assert.equal(merged.made, false);
  assert.deepEqual(merged.reg, {
    tag: a.reg.tag,
    email: 'jan@example.com',
    name: 'Jan Novák',
    aliases: [b.reg.tag],
    providers: [
      { provider: 'github', id: '1001' },
      { provider: 'google', id: 'g-77' },
    ],
    news: true,
    newsAt: '2026-11-22T10:00:00.000Z',
    created: '2026-11-21T10:00:00.000Z',
  });
  const gone = await table.get(`t:${b.reg.tag}`);
  assert.deepEqual({ ...gone, etag: undefined }, { key: `t:${b.reg.tag}`, aliasOf: a.reg.tag, etag: undefined });
  for (const row of [...(await table.list('e:')), ...(await table.list('i:'))]) assert.equal(row.tag, a.reg.tag);
  assert.equal((await signIn(deps, google(), false)).reg.tag, a.reg.tag);
});

test('merging: when the row with the email is older, it stays', async () => {
  const { deps, clock, table } = people();
  const b = await signIn(deps, google(), false);
  clock.at = new Date('2026-11-22T10:00:00Z');
  const a = await signIn(deps, github(), false);
  const merged = await signIn(deps, github('jan@example.com'), false);
  assert.equal(merged.reg.tag, b.reg.tag);
  assert.deepEqual(merged.reg.aliases, [a.reg.tag]);
  assert.equal(merged.reg.name, 'Jan');
  assert.equal((await table.get(`t:${a.reg.tag}`))?.aliasOf, b.reg.tag);
  for (const row of [...(await table.list('e:')), ...(await table.list('i:'))]) assert.equal(row.tag, b.reg.tag);
  assert.equal((await table.list('i:')).length, 2);
  assert.equal((await signIn(deps, github(), false)).reg.tag, b.reg.tag);
});

test('merging a row that has aliases carries them over and points them at the survivor', async () => {
  const { deps, clock, table } = people();
  const x = await signIn(deps, aad(), false);
  clock.at = new Date('2026-11-22T10:00:00Z');
  const a = await signIn(deps, github(), false);
  clock.at = new Date('2026-11-23T10:00:00Z');
  const b = await signIn(deps, google(), false);
  await signIn(deps, github('jan@example.com'), false);
  const merged = await signIn(deps, { ...aad(), email: 'jan@example.com' }, false);
  assert.equal(merged.reg.tag, x.reg.tag);
  assert.deepEqual(merged.reg.aliases, [a.reg.tag, b.reg.tag]);
  assert.equal(merged.reg.providers.length, 3);
  assert.equal((await table.get(`t:${a.reg.tag}`))?.aliasOf, x.reg.tag);
  assert.equal((await table.get(`t:${b.reg.tag}`))?.aliasOf, x.reg.tag);
  for (const row of [...(await table.list('e:')), ...(await table.list('i:'))]) assert.equal(row.tag, x.reg.tag);
  assert.equal((await table.list('i:')).length, 3);
  assert.equal((await signIn(deps, google(), false)).reg.tag, x.reg.tag);
  assert.equal((await signIn(deps, github(), false)).reg.tag, x.reg.tag);
});

test('a row whose email differs is not merged: the email finds its own row', async () => {
  const { deps, table } = people();
  const other = await signIn(deps, github('old@example.com'), false);
  const owner = await signIn(deps, typed('jan@example.com'), false);
  const found = await signIn(deps, github('jan@example.com'), false);
  assert.equal(found.reg.tag, owner.reg.tag);
  assert.equal((await table.get(`i:${encodeKey('github:1001')}`))?.tag, other.reg.tag);
  assert.equal((await table.get(`t:${other.reg.tag}`))?.email, 'old@example.com');
});

test('news: ticked sets it with the time, unticked later keeps it', async () => {
  const { deps, clock } = people();
  const ticked = await signIn(deps, google(), true);
  assert.deepEqual([ticked.reg.news, ticked.reg.newsAt], [true, '2026-11-21T10:00:00.000Z']);
  clock.at = new Date('2026-11-22T10:00:00Z');
  const later = await signIn(deps, google(), false);
  assert.deepEqual([later.reg.news, later.reg.newsAt], [true, '2026-11-21T10:00:00.000Z']);
  const tickedAgain = await signIn(deps, google(), true);
  assert.equal(tickedAgain.reg.newsAt, '2026-11-21T10:00:00.000Z');
});

test('news: unticked, then ticked later, sets it then', async () => {
  const { deps, clock } = people();
  const first = await signIn(deps, google(), false);
  assert.deepEqual([first.reg.news, first.reg.newsAt], [false, null]);
  clock.at = new Date('2026-11-22T10:00:00Z');
  const later = await signIn(deps, google(), true);
  assert.deepEqual([later.reg.news, later.reg.newsAt], [true, '2026-11-22T10:00:00.000Z']);
});

test('a tag that is taken: a second tag is made', async () => {
  const tokens = ['0123456789abcdef0123456789abcdef', '0123456789abcdef0123456789abcdef', 'fedcba9876543210fedcba9876543210'];
  const deps = fakeDeps({ token: () => tokens.shift()! });
  const first = await signIn(deps, google(), false);
  const second = await signIn(deps, github(), false);
  assert.equal(first.reg.tag, newTag('0123456789abcdef0123456789abcdef'));
  assert.equal(second.reg.tag, newTag('fedcba9876543210fedcba9876543210'));
  assert.notEqual(second.reg.tag, first.reg.tag);
  assert.equal(second.made, true);
  assert.equal(tokens.length, 0);
});

test('a table that always conflicts: signIn gives up after five tries', async () => {
  const table = memoryTable();
  let commits = 0;
  const deps = fakeDeps({
    people: {
      ...table,
      async commit() {
        commits++;
        return false;
      },
    },
  });
  await assert.rejects(signIn(deps, google(), false));
  assert.equal(commits, 5);
});

test('a commit that loses a race starts over from the reads', async () => {
  const { deps, clock, table } = people();
  const first = await signIn(deps, github(), false);
  clock.at = new Date('2026-11-22T10:00:00Z');
  let raced = false;
  deps.people = {
    ...table,
    async commit(ops) {
      if (!raced) {
        raced = true;
        await signIn({ ...deps, people: table }, google(), true);
      }
      return table.commit(ops);
    },
  };
  const merged = await signIn(deps, github('jan@example.com'), false);
  assert.equal(merged.reg.tag, first.reg.tag);
  assert.equal(merged.reg.aliases.length, 1);
  assert.equal(merged.reg.news, true);
  assert.equal((await table.list('t:')).filter((row) => !row.aliasOf).length, 1);
});

test('a registration changed after it was read is read again, so the other change is kept', async () => {
  const { deps, table } = people();
  await signIn(deps, google(), false);
  let raced = false;
  deps.people = {
    ...table,
    async commit(ops) {
      if (!raced) {
        raced = true;
        await signIn({ ...deps, people: table }, google(), true);
      }
      return table.commit(ops);
    },
  };
  const found = await signIn(deps, github('jan@example.com'), false);
  assert.equal(found.reg.news, true);
  assert.equal(found.reg.providers.length, 2);
  assert.equal((await table.list('t:')).length, 1);
});

// A stored registration as the table hands it back, found through its email.
async function stored(fields: Record<string, unknown>) {
  const { deps, table } = people();
  await table.commit([{ put: { key: 't:abcdef', ...fields } }, { put: { key: `e:${encodeKey('jan@example.com')}`, tag: 'abcdef' } }]);
  return deps;
}

test('a stored registration with absent optional fields reads as null, empty lists and no news', async () => {
  const deps = await stored({ email: 'jan@example.com', created: '2026-11-20T10:00:00.000Z' });
  const { reg } = await signIn(deps, typed('jan@example.com'), false);
  assert.deepEqual(reg, {
    tag: 'abcdef',
    email: 'jan@example.com',
    name: null,
    aliases: [],
    providers: [{ provider: 'email', id: 'jan@example.com' }],
    news: false,
    newsAt: null,
    created: '2026-11-20T10:00:00.000Z',
  });
});

const created = '2026-11-20T10:00:00.000Z';
for (const [what, fields] of [
  ['providers that are not a list', { created, providers: 'google:g-77' }],
  ['a provider without an id', { created, providers: [{ provider: 'google' }] }],
  ['aliases that are not a list', { created, aliases: 'k7f3q2' }],
  ['an alias that is not text', { created, aliases: [7] }],
  ['no created', { email: 'jan@example.com' }],
  ['an email that is not text', { created, email: 5 }],
  ['news that is not true or false', { created, news: 'yes' }],
] as const) {
  test(`a stored registration with ${what} is refused, not read as empty`, async () => {
    const deps = await stored(fields);
    await assert.rejects(signIn(deps, typed('jan@example.com'), true), /malformed/);
    assert.equal((await deps.people.get('t:abcdef'))?.news, (fields as Record<string, unknown>).news);
  });
}

test('newTag: six characters of the alphabet, the same for the same hex', () => {
  const tag = newTag('ffffffffffffffffffffffffffffffff');
  assert.match(tag, /^[abcdefghjkmnpqrstuvwxyz23456789]{6}$/);
  assert.equal(newTag('ffffffffffffffffffffffffffffffff'), tag);
  assert.notEqual(newTag('00000000000000000000000000000001'), newTag('00000000000000000000000000000002'));
});

test('encodeKey is base64url of the UTF-8 text', () => {
  assert.equal(encodeKey('ž@example.com'), Buffer.from('ž@example.com', 'utf8').toString('base64url'));
  assert.match(encodeKey("a/b#c?d+e'f@example.com"), /^[A-Za-z0-9_-]+$/);
});

test('attachEmail fills in the email of a known link, and answers null for an unknown one', async () => {
  const { deps, table } = people();
  const first = await signIn(deps, github(), false);
  const reg = await attachEmail(deps, 'github:1001', 'jan@example.com', true);
  assert.equal(reg?.tag, first.reg.tag);
  assert.equal(reg?.email, 'jan@example.com');
  assert.equal(reg?.news, true);
  assert.equal((await table.get(`e:${encodeKey('jan@example.com')}`))?.tag, first.reg.tag);
  assert.equal(await attachEmail(deps, 'github:2002', 'jan@example.com', false), null);
  assert.equal(await attachEmail(deps, 'nonsense', 'jan@example.com', false), null);
});

// The owner removed a person by hand and left one index row behind.
async function leftBehind(keep: 'e' | 'i') {
  const { deps, table } = people();
  const first = await signIn(deps, google(), false);
  const ops = [`t:${first.reg.tag}`, `e:${encodeKey('jan@example.com')}`, `i:${encodeKey('google:g-77')}`]
    .filter((key) => !key.startsWith(`${keep}:`))
    .map((key) => ({ del: key }));
  assert.equal(await table.commit(ops), true);
  return { deps, table, gone: first.reg.tag };
}

for (const keep of ['e', 'i'] as const) {
  test(`an ${keep}: row whose registration is gone counts as absent and is replaced`, async () => {
    const { deps, table, gone } = await leftBehind(keep);
    const again = await signIn(deps, google(), false);
    assert.equal(again.made, true);
    assert.notEqual(again.reg.tag, gone);
    assert.equal((await table.get(`e:${encodeKey('jan@example.com')}`))?.tag, again.reg.tag);
    assert.equal((await table.get(`i:${encodeKey('google:g-77')}`))?.tag, again.reg.tag);
    assert.equal((await signIn(deps, google(), false)).reg.tag, again.reg.tag);
  });
}

test('a dangling e: row is replaced when a registration found by its identity takes that email', async () => {
  const { deps, table } = people();
  const mine = await signIn(deps, github(), false);
  await table.commit([{ put: { key: `e:${encodeKey('jan@example.com')}`, tag: 'zzzzzz' } }]);
  const later = await signIn(deps, github('jan@example.com'), false);
  assert.equal(later.reg.tag, mine.reg.tag);
  assert.equal(later.reg.email, 'jan@example.com');
  assert.equal((await table.get(`e:${encodeKey('jan@example.com')}`))?.tag, mine.reg.tag);
});

test('a dangling i: row is replaced when a registration found by its email takes that identity', async () => {
  const { deps, table } = people();
  const mine = await signIn(deps, typed('jan@example.com'), false);
  await table.commit([{ put: { key: `i:${encodeKey('google:g-77')}`, tag: 'zzzzzz' } }]);
  const later = await signIn(deps, google(), false);
  assert.equal(later.reg.tag, mine.reg.tag);
  assert.equal(later.reg.providers.length, 2);
  assert.equal((await table.get(`i:${encodeKey('google:g-77')}`))?.tag, mine.reg.tag);
});

test('a dangling index row another writer replaces after the read: the commit loses and starts over', async () => {
  const { deps, table } = await leftBehind('e');
  let raced = false;
  let other = '';
  deps.people = {
    ...table,
    async commit(ops) {
      if (!raced) {
        raced = true;
        other = (await signIn({ ...deps, people: table }, typed('jan@example.com'), false)).reg.tag;
      }
      return table.commit(ops);
    },
  };
  const found = await signIn(deps, google(), false);
  assert.equal(found.made, false);
  assert.equal(found.reg.tag, other);
  assert.equal((await table.list('t:')).length, 1);
});
