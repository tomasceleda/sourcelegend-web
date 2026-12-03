import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/router.ts';
import { label } from '../src/register.ts';
import type { Registration } from '../src/registrations.ts';
import type { Res } from '../src/http.ts';
import { fakeDeps, get, memoryTable, post, serviceError } from './fakes.ts';

const NAMEID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

function body(res: Res): string {
  return typeof res.body === 'string' ? res.body : new TextDecoder().decode(res.body);
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function signedIn(auth_typ: string, claims: Record<string, string>, extra: Record<string, string> = {}): Record<string, string> {
  const list = Object.entries(claims).map(([typ, val]) => ({ typ, val }));
  const principal = Buffer.from(JSON.stringify({ auth_typ, claims: list })).toString('base64');
  return { 'x-ms-client-principal': principal, ...extra };
}

const GOOGLE = signedIn('google', { sub: '1098', name: 'Jan Novák', email: 'jan@example.com', email_verified: 'true' });
const GITHUB = signedIn('github', { [NAMEID]: '1234', name: 'Jan Novák' });

function tagOf(html: string): string {
  const tag = /sourcelegend register ([a-z0-9]+)/.exec(html)?.[1];
  assert.ok(tag, 'the page shows a tag');
  return tag;
}

test('no sign-in header: 401 with the anonymous block and "Sign in first."', async () => {
  const deps = fakeDeps();
  const res = await route(get('/api/register'), deps);
  assert.equal(res.status, 401);
  assert.equal(res.headers['cache-control'], 'no-store');
  const html = body(res);
  assert.ok(html.includes('Sign in first.'));
  assert.ok(html.includes('Sign in with GitHub'));
  assert.ok(html.includes('action="/api/register/email"'));
  assert.deepEqual(deps.recorded, []);
});

test('a google sign-in: registered as its email, the install line, the tag, no-store and one event', async () => {
  const deps = fakeDeps();
  const res = await route(get('/api/register', GOOGLE), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
  const html = body(res);
  assert.ok(html.includes('Registered as jan@example.com'));
  const tag = tagOf(html);
  assert.match(tag, /^[a-z0-9]{5,12}$/);
  assert.ok(html.includes(`curl -fsSL &#39;https://site.test/install.sh?ref=${tag}&#39; | sh -s -- ${tag}`));
  assert.ok(html.includes(`<code>sourcelegend register ${tag}</code>`));
  assert.ok(!html.includes('Add an email address'), 'no email form when the email is known');
  assert.deepEqual(deps.recorded, [{ kind: 'registered', props: { ref: tag, provider: 'google' } }]);
});

test('signing in again shows the same tag and records no second event', async () => {
  const deps = fakeDeps();
  const first = tagOf(body(await route(get('/api/register', GOOGLE), deps)));
  const res = await route(get('/api/register', GOOGLE), deps);
  assert.equal(res.status, 200);
  assert.equal(tagOf(body(res)), first);
  assert.equal(deps.recorded.length, 1);
});

test('?news=1 subscribes the registration; without it, it stays unsubscribed', async () => {
  const deps = fakeDeps();
  const tag = tagOf(body(await route(get('/api/register?news=1', GOOGLE), deps)));
  const row = await deps.people.get(`t:${tag}`);
  assert.equal(row?.news, true);
  assert.equal(row?.newsAt, '2026-11-21T10:00:00.000Z');

  const other = fakeDeps();
  const plain = tagOf(body(await route(get('/api/register?news=yes', GOOGLE), other)));
  assert.equal((await other.people.get(`t:${plain}`))?.news, false);
});

test('the event carries the tag and the provider only, nothing from the query', async () => {
  const deps = fakeDeps();
  const res = await route(get('/api/register?news=1&v=0.1.0&id=abc&ref=zzzzz&src=x&os=linux-x64', GOOGLE), deps);
  const tag = tagOf(body(res));
  assert.deepEqual(deps.recorded, [{ kind: 'registered', props: { ref: tag, provider: 'google' } }]);
});

test('a github sign-in with no email: registered as "<name> (GitHub)" with the email form', async () => {
  const deps = fakeDeps();
  const res = await route(get('/api/register', GITHUB), deps);
  assert.equal(res.status, 200);
  const html = body(res);
  assert.ok(html.includes('Registered as Jan Novák (GitHub)'));
  assert.ok(html.includes('Add an email address so support can reach you.'));
  assert.ok(html.includes('action="/api/register/email"'));
  tagOf(html);
  assert.deepEqual(deps.recorded.map((e) => e.props.provider), ['github']);
});

test("a github sign-in whose token gets an address from GitHub: registered as that address", async () => {
  const tokens: string[] = [];
  const deps = fakeDeps({
    async githubEmail(token) {
      tokens.push(token);
      return 'Jan@Example.com';
    },
  });
  const res = await route(get('/api/register', { ...GITHUB, 'x-ms-token-github-access-token': 'gho_abc' }), deps);
  assert.ok(body(res).includes('Registered as jan@example.com'));
  assert.deepEqual(tokens, ['gho_abc']);
});

test('a failing call to GitHub still registers, without an email', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const deps = fakeDeps({
    async githubEmail() {
      throw new Error('GitHub answered 502');
    },
  });
  const res = await route(get('/api/register', { ...GITHUB, 'x-ms-token-github-access-token': 'gho_abc' }), deps);
  assert.equal(res.status, 200);
  assert.ok(body(res).includes('Registered as Jan Novák (GitHub)'));
  assert.equal(error.mock.callCount(), 1);
});

test('a name is escaped on the page', async () => {
  const deps = fakeDeps();
  const res = await route(get('/api/register', signedIn('github', { [NAMEID]: '1', name: '<script>alert(1)</script>' })), deps);
  const html = body(res);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('Registered as &lt;script&gt;alert(1)&lt;/script&gt; (GitHub)'));
});

test('a people table that always conflicts: 503 with what to do next, and no event', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const table = memoryTable();
  const deps = fakeDeps({ people: { ...table, commit: async () => false } });
  const res = await route(get('/api/register', GOOGLE), deps);
  assert.equal(res.status, 503);
  assert.equal(res.headers['cache-control'], 'no-store');
  const html = body(res);
  assert.ok(
    html.includes("Registering didn&#39;t work just now. Try again in a minute; if it keeps failing, write to support@example.com."),
  );
  assert.ok(!html.includes('sourcelegend register'));
  assert.deepEqual(deps.recorded, []);
  assert.equal(error.mock.callCount(), 1);
});

test('a table error is logged as its status and code only, never the row it names', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const table = memoryTable();
  const deps = fakeDeps({ people: { ...table, get: (key) => Promise.reject(serviceError(key)) } });
  const res = await route(get('/api/register', GOOGLE), deps);
  assert.equal(res.status, 503);
  assert.deepEqual(
    error.mock.calls.map((call) => call.arguments),
    [['registration not saved (status 500, code InternalError)']],
  );
});

test('a header that is not a sign-in is 401', async () => {
  const res = await route(get('/api/register', { 'x-ms-client-principal': 'garbage' }), fakeDeps());
  assert.equal(res.status, 401);
  assert.equal(count(body(res), 'Sign in first.'), 1);
});

test('POST /api/register is 405; another /api/ address is 404', async () => {
  const deps = fakeDeps();
  const res = await route(post('/api/register', {}, GOOGLE), deps);
  assert.equal(res.status, 405);
  assert.equal(res.headers['allow'], 'GET, HEAD');
  assert.equal((await route(get('/api/registerx', GOOGLE), deps)).status, 404);
  assert.equal((await route(get('/api/register/', GOOGLE), deps)).status, 404);
  assert.deepEqual(deps.recorded, []);
});

test('label: the email, else the name with the provider, else the provider account', () => {
  const reg: Registration = {
    tag: 'k7f3q2',
    email: 'jan@example.com',
    name: 'Jan Novák',
    aliases: [],
    providers: [],
    news: false,
    newsAt: null,
    created: '2026-11-21T10:00:00.000Z',
  };
  assert.equal(label(reg, 'google'), 'jan@example.com');
  assert.equal(label({ ...reg, email: null }, 'github'), 'Jan Novák (GitHub)');
  assert.equal(label({ ...reg, email: null }, 'aad'), 'Jan Novák (Microsoft)');
  assert.equal(label({ ...reg, email: null }, 'google'), 'Jan Novák (Google)');
  assert.equal(label({ ...reg, email: null, name: null }, 'github'), 'your GitHub account');
});
