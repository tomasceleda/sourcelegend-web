import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/router.ts';
import { sweepPending } from '../src/email.ts';
import { encodeKey } from '../src/registrations.ts';
import type { Deps, Op } from '../src/deps.ts';
import type { Req, Res } from '../src/http.ts';
import { fakeDeps, get, memoryTable, post, serviceError } from './fakes.ts';

const NAMEID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const START = new Date('2026-11-21T10:00:00Z').getTime();
const MINUTE = 60_000;
const DAY = 86_400_000;
const LATEST_JAN = `e:${encodeKey('jan@example.com')}:-`;
const SENT = 'We sent a link to jan@example.com. Open it to get your install line.';

function body(res: Res): string {
  return typeof res.body === 'string' ? res.body : new TextDecoder().decode(res.body);
}

function signedIn(auth_typ: string, claims: Record<string, string>): Record<string, string> {
  const list = Object.entries(claims).map(([typ, val]) => ({ typ, val }));
  return { 'x-ms-client-principal': Buffer.from(JSON.stringify({ auth_typ, claims: list })).toString('base64') };
}

const GOOGLE = signedIn('google', { sub: '1098', name: 'Jan Novák', email: 'jan@example.com', email_verified: 'true' });
const GITHUB = signedIn('github', { [NAMEID]: '1234', name: 'Jan Novák' });

// fakeDeps with a clock the test moves.
function clocked(over: Partial<Deps> = {}) {
  let at = START;
  const deps = fakeDeps({ now: () => new Date(at), ...over });
  return { deps, at: (ms: number) => (at = START + ms) };
}

const ask = (deps: Deps, email = 'jan@example.com', extra: Record<string, string> = {}, headers: Record<string, string> = {}) =>
  route(post('/api/register/email', { email, ...extra }, headers), deps);

function linkIn(mail: { body: string }): { path: string; token: string } {
  const found = /https:\/\/site\.test(\/api\/confirm\?t=([0-9a-f]{32}))\n/.exec(mail.body);
  assert.ok(found, 'the mail holds the link');
  return { path: found[1]!, token: found[2]! };
}

function tagOf(html: string): string {
  const tag = /sourcelegend register ([a-z0-9]+)/.exec(html)?.[1];
  assert.ok(tag, 'the page shows a tag');
  return tag;
}

test('a request mails the link once, answers with the sent page and registers nobody yet', async () => {
  const { deps } = clocked();
  const res = await ask(deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(body(res).includes(SENT));
  assert.equal(deps.sent.length, 1);
  const mail = deps.sent[0]!;
  assert.equal(mail.to, 'jan@example.com');
  assert.equal(mail.subject, 'Your SourceLegend install line');
  const { token } = linkIn(mail);
  assert.equal(
    mail.body,
    'Someone asked for a SourceLegend install line for this address.\n' +
      'Open this link to get it:\n' +
      '\n' +
      `https://site.test/api/confirm?t=${token}\n` +
      '\n' +
      "If it wasn't you, ignore this mail; nothing happens.",
  );
  assert.deepEqual(await deps.people.list(''), []);
  assert.deepEqual(deps.recorded, []);
  const entry = await deps.pending.get(LATEST_JAN);
  assert.equal(entry?.token, token);
  assert.equal(entry?.sentAt, '2026-11-21T10:00:00.000Z');
  assert.equal((await deps.pending.get(`t:${token}`))?.email, 'jan@example.com');
});

test('opening the link registers; again gives the same tag; HEAD answers 200', async () => {
  const { deps } = clocked();
  await ask(deps, '  Jan@Example.com ');
  const { path } = linkIn(deps.sent[0]!);
  const res = await route(get(path), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  const html = body(res);
  assert.ok(html.includes('Registered as jan@example.com'));
  const tag = tagOf(html);
  assert.deepEqual(deps.recorded, [{ kind: 'registered', props: { ref: tag, provider: 'email' } }]);

  const again = await route(get(path), deps);
  assert.equal(again.status, 200);
  assert.equal(tagOf(body(again)), tag);
  const head = await route({ ...get(path), method: 'HEAD' }, deps);
  assert.equal(head.status, 200);
  assert.equal(deps.recorded.length, 1, 'no second event');
  assert.ok(await deps.pending.get(LATEST_JAN), 'the entry stays');
});

test('an address registered through google first: the link gives the same tag', async () => {
  const { deps } = clocked();
  const tag = tagOf(body(await route(get('/api/register', GOOGLE), deps)));
  await ask(deps);
  const res = await route(get(linkIn(deps.sent[0]!).path), deps);
  assert.equal(tagOf(body(res)), tag);
  assert.equal(deps.recorded.length, 1);
});

test('news ticked in the form: the registration has it after confirming', async () => {
  const { deps } = clocked();
  await ask(deps, 'jan@example.com', { news: '1' });
  const tag = tagOf(body(await route(get(linkIn(deps.sent[0]!).path), deps)));
  const row = await deps.people.get(`t:${tag}`);
  assert.equal(row?.news, true);
  assert.equal(row?.newsAt, '2026-11-21T10:00:00.000Z');
});

test('asking again after 5 minutes mails nothing; after 11 minutes the same link is mailed again', async () => {
  const { deps, at } = clocked();
  await ask(deps);
  at(5 * MINUTE);
  const second = await ask(deps);
  assert.equal(second.status, 200);
  assert.ok(body(second).includes(SENT));
  assert.equal(deps.sent.length, 1);
  at(11 * MINUTE);
  await ask(deps);
  assert.equal(deps.sent.length, 2);
  assert.equal(linkIn(deps.sent[1]!).token, linkIn(deps.sent[0]!).token);
  assert.equal((await deps.pending.get(LATEST_JAN))?.sentAt, '2026-11-21T10:11:00.000Z');
});

test('the answer for a registered and an unregistered address is byte-identical', async () => {
  const known = clocked().deps;
  await route(get('/api/register', GOOGLE), known);
  const unknown = clocked().deps;
  const a = await ask(known);
  const b = await ask(unknown);
  assert.equal(a.status, 200);
  assert.equal(a.status, b.status);
  assert.deepEqual(a.headers, b.headers);
  assert.equal(body(a), body(b));
});

test('on day 31 the link is expired (410); a new request mails a new token', async () => {
  const { deps, at } = clocked();
  await ask(deps);
  const first = linkIn(deps.sent[0]!);
  at(31 * DAY);
  const res = await route(get(first.path), deps);
  assert.equal(res.status, 410);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(body(res).includes('That link has expired. Ask for a new one below.'));
  assert.deepEqual(await deps.people.list(''), []);

  await ask(deps);
  assert.equal(deps.sent.length, 2);
  const second = linkIn(deps.sent[1]!);
  assert.notEqual(second.token, first.token);
  assert.equal((await route(get(second.path), deps)).status, 200);
  assert.equal((await route(get(first.path), deps)).status, 410, 'the old link stays expired');
});

test('a token that is malformed or unknown is 404', async () => {
  const { deps } = clocked();
  for (const t of ['abc', '../x', '0123456789abcdef0123456789abcdef', '']) {
    const res = await route(get(`/api/confirm?t=${encodeURIComponent(t)}`), deps);
    assert.equal(res.status, 404, t);
  }
  assert.equal((await route(get('/api/confirm'), deps)).status, 404);
});

test('mailPerHour: 2 → the third address gets 429, no mail, no entry; an hour later it is mailed', async () => {
  const { deps, at } = clocked();
  deps.config.mailPerHour = 2;
  await ask(deps, 'a@example.com');
  await ask(deps, 'b@example.com');
  const res = await ask(deps, 'c@example.com');
  assert.equal(res.status, 429);
  assert.ok(
    body(res).includes('We can&#39;t send mail right now. Try again in an hour, or sign in with one of the buttons.'),
  );
  assert.ok(body(res).includes('action="/api/register/email"'));
  assert.equal(deps.sent.length, 2);
  assert.equal(await deps.pending.get(`e:${encodeKey('c@example.com')}:-`), null);

  at(60 * MINUTE);
  assert.equal((await ask(deps, 'c@example.com')).status, 200);
  assert.deepEqual(deps.sent.map((m) => m.to), ['a@example.com', 'b@example.com', 'c@example.com']);
});

test('the hidden website field filled in: the sent page, no mail, no entry', async () => {
  const { deps } = clocked();
  const res = await ask(deps, 'jan@example.com', { website: 'http://spam.example' });
  assert.equal(res.status, 200);
  assert.ok(body(res).includes(SENT));
  assert.deepEqual(deps.sent, []);
  assert.deepEqual(await deps.pending.list(''), []);
});

test('an Origin of another site, or null, is 403; no Origin, or the site its own, is accepted', async () => {
  const { deps } = clocked();
  const evil = await ask(deps, 'jan@example.com', {}, { Origin: 'https://evil.example' });
  assert.equal(evil.status, 403);
  // What a browser sends from a page under referrer-policy no-referrer, or from a sandboxed frame.
  assert.equal((await ask(deps, 'jan@example.com', {}, { Origin: 'null' })).status, 403);
  assert.deepEqual(deps.sent, []);
  assert.equal((await ask(deps, 'a@example.com')).status, 200);
  assert.equal((await ask(deps, 'b@example.com', {}, { Origin: 'https://site.test' })).status, 200);
  assert.equal(deps.sent.length, 2);
});

test('an address that is not one is 400 and never shown raw; a 3 kB body is 400', async () => {
  const { deps } = clocked();
  const bad = '"><img src=x>@example.com';
  const res = await ask(deps, bad);
  assert.equal(res.status, 400);
  const html = body(res);
  assert.ok(html.includes('That doesn&#39;t look like an email address.'));
  assert.ok(html.includes('action="/api/register/email"'));
  assert.ok(!html.includes('<img src=x>'));
  const honeypot = body(await ask(deps, bad, { website: 'x' }));
  assert.ok(!honeypot.includes('<img src=x>'));
  assert.ok(honeypot.includes('&quot;&gt;&lt;img src=x&gt;@example.com'));

  const big = await ask(deps, 'jan@example.com', { website: '', filler: 'x'.repeat(3000) });
  assert.equal(big.status, 400);
  assert.deepEqual(deps.sent, []);
  assert.deepEqual(await deps.pending.list(''), []);
});

test('mail.send throwing: 503 with the message, sentAt unset; an immediate second request mails', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  let failing = true;
  const sent: string[] = [];
  const { deps } = clocked({
    mail: {
      async send(to) {
        if (failing) throw new Error('mail service down');
        sent.push(to);
      },
    },
  });
  const res = await ask(deps);
  assert.equal(res.status, 503);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(
    body(res).includes(
      'We couldn&#39;t send the mail. Try again in a minute; if it keeps failing, write to support@example.com.',
    ),
  );
  assert.equal((await deps.pending.get(LATEST_JAN))?.sentAt, null);
  assert.equal(error.mock.callCount(), 1);

  failing = false;
  assert.equal((await ask(deps)).status, 200);
  assert.deepEqual(sent, ['jan@example.com']);
});

test('table errors are logged as their status and code only, never the row they name', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const table = memoryTable();
  let broken = true;
  const { deps } = clocked({
    pending: { ...table, get: (key) => (broken ? Promise.reject(serviceError(key)) : table.get(key)) },
    mail: {
      async send() {
        broken = true;
      },
    },
  });
  assert.equal((await ask(deps)).status, 503);
  broken = false;
  assert.equal((await ask(deps)).status, 200);
  assert.deepEqual(error.mock.calls.map((call) => call.arguments), [
    ['pending entry not saved (status 500, code InternalError)'],
    ['pending: sentAt not saved (status 500, code InternalError)'],
  ]);
});

test('a github person with no email adds one while signed in, and confirms signed out: his row gets it, same tag', async () => {
  const { deps } = clocked();
  const tag = tagOf(body(await route(get('/api/register', GITHUB), deps)));
  await ask(deps, 'jan@example.com', {}, GITHUB);
  const { token } = linkIn(deps.sent[0]!);
  assert.equal((await deps.pending.get(`t:${token}`))?.link, 'github:1234');

  const res = await route(get(linkIn(deps.sent[0]!).path), deps);
  assert.equal(res.status, 200);
  const html = body(res);
  assert.ok(html.includes('Registered as jan@example.com'));
  assert.equal(tagOf(html), tag);
  assert.equal((await deps.people.get(`t:${tag}`))?.email, 'jan@example.com');
  assert.equal(deps.recorded.length, 1, 'no event: no row was made');
});

test('the address already on another row: confirming merges the two (Task 3 rule)', async () => {
  const { deps, at } = clocked();
  const github = tagOf(body(await route(get('/api/register', GITHUB), deps)));
  at(1 * MINUTE);
  const google = tagOf(body(await route(get('/api/register', GOOGLE), deps)));
  assert.notEqual(github, google);
  await ask(deps, 'jan@example.com', {}, GITHUB);
  const res = await route(get(linkIn(deps.sent[0]!).path), deps);
  assert.equal(tagOf(body(res)), github, 'the older row stays');
  const kept = await deps.people.get(`t:${github}`);
  assert.equal(kept?.email, 'jan@example.com');
  assert.deepEqual(kept?.aliases, [google]);
  assert.equal((await deps.people.get(`t:${google}`))?.aliasOf, github);
});

test('a link whose identity row is gone falls back to registering the address', async () => {
  const { deps } = clocked();
  await ask(deps, 'jan@example.com', {}, GITHUB);
  const res = await route(get(linkIn(deps.sent[0]!).path), deps);
  assert.equal(res.status, 200);
  const tag = tagOf(body(res));
  assert.deepEqual(deps.recorded, [{ kind: 'registered', props: { ref: tag, provider: 'email' } }]);
});

const ATTACKER = signedIn('github', { [NAMEID]: '9999', name: 'Mallory' });

test("a later signed-in request can't take over an earlier link: it gets its own token", async () => {
  const { deps, at } = clocked();
  const victim = tagOf(body(await route(get('/api/register', GITHUB), deps)));
  const attacker = tagOf(body(await route(get('/api/register', ATTACKER), deps)));
  await ask(deps, 'jan@example.com', {}, GITHUB);
  const first = linkIn(deps.sent[0]!);
  at(11 * MINUTE);
  await ask(deps, 'jan@example.com', {}, ATTACKER);
  assert.equal(deps.sent.length, 2);
  const second = linkIn(deps.sent[1]!);
  assert.notEqual(second.token, first.token);
  assert.equal((await deps.pending.get(`t:${first.token}`))?.link, 'github:1234', 'the first link is unchanged');
  assert.equal((await deps.pending.get(`t:${second.token}`))?.link, 'github:9999');

  const res = await route(get(first.path), deps);
  assert.equal(tagOf(body(res)), victim);
  assert.equal((await deps.people.get(`t:${victim}`))?.email, 'jan@example.com');
  const other = await deps.people.get(`t:${attacker}`);
  assert.equal(other?.email ?? null, null);
  assert.equal(other?.aliasOf, undefined, 'nothing merged');
});

test("an anonymous request after someone else's signed-in one gets a fresh token, with no link and no news", async () => {
  const { deps, at } = clocked();
  const attacker = tagOf(body(await route(get('/api/register', ATTACKER), deps)));
  await ask(deps, 'jan@example.com', { news: '1' }, ATTACKER);
  const first = linkIn(deps.sent[0]!);
  at(11 * MINUTE);
  await ask(deps);
  assert.equal(deps.sent.length, 2);
  const second = linkIn(deps.sent[1]!);
  assert.notEqual(second.token, first.token);
  const row = await deps.pending.get(`t:${second.token}`);
  assert.equal(row?.link ?? null, null);
  assert.equal(row?.news, false);

  const tag = tagOf(body(await route(get(second.path), deps)));
  assert.notEqual(tag, attacker);
  const reg = await deps.people.get(`t:${tag}`);
  assert.equal(reg?.email, 'jan@example.com');
  assert.equal(reg?.news, false);
  assert.equal((await deps.people.get(`t:${attacker}`))?.email ?? null, null);
});

test("someone else's request within 10 minutes doesn't hold back the address's own: it gets its own mail", async () => {
  const { deps, at } = clocked();
  await ask(deps, 'jan@example.com', {}, ATTACKER);
  at(5 * MINUTE);
  const res = await ask(deps);
  assert.equal(res.status, 200);
  assert.equal(deps.sent.length, 2);
  const own = linkIn(deps.sent[1]!);
  assert.notEqual(own.token, linkIn(deps.sent[0]!).token);
  assert.equal((await deps.pending.get(`t:${own.token}`))?.link ?? null, null);
  at(8 * MINUTE);
  await ask(deps, 'jan@example.com', { news: '1' });
  assert.equal(deps.sent.length, 2, 'the same link flipping news stays inside its 10 minutes');
});

test('the same request again resends its token; a different news answer gets a new one, and both links work', async () => {
  const { deps, at } = clocked();
  await ask(deps);
  at(11 * MINUTE);
  await ask(deps);
  at(22 * MINUTE);
  await ask(deps, 'jan@example.com', { news: '1' });
  const [a, b, c] = deps.sent.map((m) => linkIn(m).token);
  assert.equal(a, b);
  assert.notEqual(c, a);
  assert.equal((await route(get(`/api/confirm?t=${a}`), deps)).status, 200);
  const tag = tagOf(body(await route(get(`/api/confirm?t=${c}`), deps)));
  assert.equal((await deps.people.get(`t:${tag}`))?.news, true);
});

test('GET /api/register/email and POST /api/confirm are 405', async () => {
  const { deps } = clocked();
  const a = await route(get('/api/register/email'), deps);
  assert.equal(a.status, 405);
  assert.equal(a.headers['allow'], 'POST');
  const b = await route(post('/api/confirm', {}), deps);
  assert.equal(b.status, 405);
  assert.equal(b.headers['allow'], 'GET, HEAD');
});

test('sweepPending on day 31 removes the entry, its token and old counters, and keeps a 5-day-old entry', async () => {
  const { deps, at } = clocked();
  await ask(deps, 'old@example.com');
  const old = linkIn(deps.sent[0]!).token;
  at(26 * DAY);
  await ask(deps, 'new@example.com');
  const young = linkIn(deps.sent[1]!).token;
  at(31 * DAY);
  const removed = await sweepPending(deps);
  assert.equal(removed, 4, 'the old entry, its token and two old counters');
  const keys = (await deps.pending.list('')).map((row) => row.key);
  assert.deepEqual(keys.sort(), [`e:${encodeKey('new@example.com')}:-`, `t:${young}`].sort());
  assert.equal((await route(get(`/api/confirm?t=${old}`), deps)).status, 404);
});

test('sweepPending keeps a counter younger than two days and removes an expired token whose address has a newer one', async () => {
  const { deps, at } = clocked();
  await ask(deps);
  const first = linkIn(deps.sent[0]!).token;
  at(31 * DAY);
  await ask(deps);
  const second = linkIn(deps.sent[1]!).token;
  at(32 * DAY);
  assert.equal(await sweepPending(deps), 2, 'the replaced token and the first counter');
  const keys = (await deps.pending.list('')).map((row) => row.key);
  assert.deepEqual(keys.sort(), [`c:2026-12-22T10`, LATEST_JAN, `t:${second}`].sort());
  assert.ok(!keys.includes(`t:${first}`));
});

// Two requests at once can't both take the hour's last mail.
test('the hourly counter: concurrent requests at the cap send only up to it', async () => {
  const table = memoryTable();
  let conflicts = 0;
  const commit = async (ops: Op[]) => {
    const done = await table.commit(ops);
    if (!done) conflicts++;
    return done;
  };
  const { deps } = clocked({ pending: { ...table, commit } });
  deps.config.mailPerHour = 1;
  const reqs: Req[] = ['a@example.com', 'b@example.com'].map((email) => post('/api/register/email', { email }));
  const results = await Promise.all(reqs.map((r) => route(r, deps)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 429]);
  assert.equal(deps.sent.length, 1);
  assert.ok(conflicts > 0, 'the two requests met on the counter');
});
