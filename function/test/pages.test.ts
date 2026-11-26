import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { route } from '../src/router.ts';
import { loadPages, renderPage } from '../src/pages.ts';
import { registerBlock } from '../src/register-block.ts';
import type { Config, Provider } from '../src/deps.ts';
import type { Req, Res } from '../src/http.ts';
import { fakeDeps, get, post } from './fakes.ts';

const PAGES = join(import.meta.dirname, '../pages');
const ASSETS = join(import.meta.dirname, '../assets');
const CONFIG: Config = { base: 'https://site.test', support: 'support@example.com', providers: ['github', 'google', 'aad'], mailPerHour: 20 };

function body(res: Res): string {
  return typeof res.body === 'string' ? res.body : new TextDecoder().decode(res.body);
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function withProviders(providers: Provider[]) {
  return fakeDeps({ config: { ...CONFIG, providers } });
}

const tempDirs: string[] = [];
after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

// The real frame and home, plus whatever the test adds.
function tempSite(pages: Record<string, string> = {}, assets: Record<string, Uint8Array> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'site-pages-'));
  tempDirs.push(dir);
  const pagesDir = join(dir, 'pages');
  const assetsDir = join(dir, 'assets');
  mkdirSync(pagesDir);
  mkdirSync(assetsDir);
  copyFileSync(join(PAGES, '_frame.html'), join(pagesDir, '_frame.html'));
  copyFileSync(join(PAGES, 'home.html'), join(pagesDir, 'home.html'));
  copyFileSync(join(ASSETS, 'site.css'), join(assetsDir, 'site.css'));
  for (const [name, html] of Object.entries(pages)) writeFileSync(join(pagesDir, name), html);
  for (const [name, data] of Object.entries(assets)) writeFileSync(join(assetsDir, name), data);
  return loadPages(pagesDir, assetsDir);
}

test('GET / is the home page with the install line, the support address and the security headers', async () => {
  const deps = fakeDeps();
  const res = await route(get('/'), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
  assert.equal(
    res.headers['content-security-policy'],
    "default-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['referrer-policy'], 'same-origin');
  const html = body(res);
  assert.ok(html.includes('curl -fsSL https://site.test/install.sh | sh'));
  assert.ok(html.includes('Needs Linux, macOS or WSL, git and Claude Code.'));
  assert.ok(html.includes('support@example.com'));
  assert.ok(html.includes('<title>SourceLegend</title>'));
  assert.ok(!html.includes('{{'), 'no placeholder is left');
  assert.deepEqual(deps.recorded, [{ kind: 'page', props: { page: 'home' } }]);
});

test('a page view records the page name and nothing from the query', async () => {
  const deps = fakeDeps();
  await route(get('/?v=0.1.0&id=abc&ref=k7f3q2&src=x&os=linux-x64'), deps);
  assert.deepEqual(deps.recorded, [{ kind: 'page', props: { page: 'home' } }]);
});

test('HEAD / answers as GET; POST / is 405', async () => {
  const deps = fakeDeps();
  const head: Req = { ...get('/'), method: 'HEAD' };
  assert.equal((await route(head, deps)).status, 200);
  const res = await route(post('/', {}), deps);
  assert.equal(res.status, 405);
});

test('the home page says what is sent and stored', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  for (const words of [
    'random installation id',
    'Settings',
    '30 days',
    'page view',
    'rough location (country and city)',
    'It keeps no IP address',
    'kept for a year',
    'cookie',
    'mailto:support@example.com',
    'removes your registration',
    'under a tag no longer tied to you',
    'It sends Aitee Creative s.r.o., which runs this site,',
    'Aitee Creative s.r.o., IČO 28872738, Voskovcova 1075/51, 152 00 Praha 5',
    'href="/license"',
  ]) {
    assert.ok(html.includes(words), words);
  }
});

test('one configured provider shows one sign-in button', async () => {
  const html = body(await route(get('/'), withProviders(['github'])));
  assert.equal(count(html, 'href="/.auth/login/'), 1);
  assert.ok(html.includes('href="/.auth/login/github?post_login_redirect_uri=%2Fapi%2Fregister"'));
  assert.ok(html.includes('Sign in with GitHub'));
  assert.ok(html.includes('class="or"'));
});

test('no configured provider shows no button and no "or"', async () => {
  const html = body(await route(get('/'), withProviders([])));
  assert.equal(count(html, '/.auth/login/'), 0);
  assert.ok(!html.includes('class="or"'));
  assert.ok(html.includes('action="/api/register/email"'));
});

test('three providers show three buttons in the order GitHub, Google, Microsoft', async () => {
  const html = body(await route(get('/'), withProviders(['aad', 'google', 'github'])));
  assert.equal(count(html, 'href="/.auth/login/'), 3);
  const at = ['Sign in with GitHub', 'Sign in with Google', 'Sign in with Microsoft'].map((t) => html.indexOf(t));
  assert.ok(at.every((i) => i >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.ok(html.includes('href="/.auth/login/aad?post_login_redirect_uri=%2Fapi%2Fregister"'));
});

test('the first build shows no navigation', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  assert.ok(!html.includes('<nav'));
  assert.ok(!html.includes('data-page='));
});

test('a second page is served inside the frame with its title, and the navigation shows its one link', async () => {
  const pages = tempSite({ 'features.html': '<!-- title: Features · SourceLegend -->\n<h1>Features</h1>\n<p>Write to {{support}}.</p>\n' });
  const deps = fakeDeps({ pages });
  const res = await route(get('/features'), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-security-policy'], "default-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  const html = body(res);
  assert.ok(html.includes('<title>Features · SourceLegend</title>'));
  assert.ok(html.includes('<h1>Features</h1>'));
  assert.ok(html.includes('<p>Write to support@example.com.</p>'));
  assert.ok(html.includes('<link rel="stylesheet" href="/assets/site.css">'), 'inside the frame');
  assert.equal(count(html, '<nav'), 1);
  assert.equal(count(html, 'data-page='), 1);
  assert.ok(html.includes('href="/features"'));
  assert.ok(!html.includes('<!-- title:'));
  assert.deepEqual(deps.recorded, [{ kind: 'page', props: { page: 'features' } }]);
  assert.equal(count(body(await route(get('/'), deps)), 'data-page='), 1, 'home shows the navigation too');
});

test('renderPage answers null for a name with no body', () => {
  assert.equal(renderPage(fakeDeps(), 'nosuch'), null);
});

test('a body file whose name is not a page name, or starts with _, is never a page', () => {
  const pages = tempSite({ 'Upper.html': '<!-- title: U -->\n', '_draft.html': '<!-- title: D -->\n', 'notes.txt': 'x' });
  assert.deepEqual([...pages.bodies.keys()], ['home']);
});

for (const path of ['/nosuch', '/home', '/_frame', '/d', '/api', '/assets', '/admin', '/Features', '/features/', '/home.html']) {
  test(`${path} is 404 and records nothing`, async () => {
    const pages = tempSite({ 'features.html': '<!-- title: Features -->\n<h1>Features</h1>\n' });
    const deps = fakeDeps({ pages });
    const res = await route(get(path), deps);
    assert.equal(res.status, 404);
    assert.deepEqual(deps.recorded, []);
  });
}

test('a body named like a reserved address is never served', async () => {
  const pages = tempSite({ 'admin.html': '<!-- title: Admin -->\n', 'runtime.html': '<!-- title: R -->\n', 'api.html': '<!-- title: A -->\n' });
  const deps = fakeDeps({ pages });
  for (const path of ['/admin', '/runtime', '/api']) assert.equal((await route(get(path), deps)).status, 404, path);
  assert.deepEqual(deps.recorded, []);
});

test('GET /assets/site.css is the stylesheet, cached for an hour', async () => {
  const deps = fakeDeps();
  const res = await route(get('/assets/site.css'), deps);
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type']!, /^text\/css\b/);
  assert.equal(res.headers['cache-control'], 'public, max-age=3600');
  assert.equal(body(res), readFileSync(join(ASSETS, 'site.css'), 'utf8'));
  assert.deepEqual(deps.recorded, []);
});

test('GET /assets/site.js is the script', async () => {
  const res = await route(get('/assets/site.js'), fakeDeps());
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type']!, /^text\/javascript\b/);
});

test('a gif asset is served as image/gif', async () => {
  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0, 0, 0, 0x3b]);
  const deps = fakeDeps({ pages: tempSite({}, { 'clip-main.gif': gif }) });
  const res = await route(get('/assets/clip-main.gif'), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'image/gif');
  assert.equal(res.headers['cache-control'], 'public, max-age=3600');
  assert.deepEqual(new Uint8Array(res.body as Uint8Array), gif);
});

for (const path of ['/assets/../pages/_frame.html', '/assets/..%2Fpages%2F_frame.html', '/assets/nosuch.css', '/assets/', '/assets/.hidden.css', '/assets/a/site.css']) {
  test(`${path} is 404`, async () => {
    const res = await route(get(path), fakeDeps());
    assert.equal(res.status, 404);
  });
}

test('an asset of an unknown type is not served', async () => {
  const deps = fakeDeps({ pages: tempSite({}, { 'notes.txt': new TextEncoder().encode('x') }) });
  assert.equal((await route(get('/assets/notes.txt'), deps)).status, 404);
});

test('registerBlock, anonymous: the news box unticked, the sign-in links and the email form', () => {
  const html = registerBlock(CONFIG, { kind: 'anonymous' });
  assert.ok(html.includes("Subscribe to news about new versions. We won&#39;t spam you, don&#39;t worry."));
  assert.match(html, /<input type="checkbox" name="news" value="1"[^>]*>/);
  assert.doesNotMatch(html, /<input type="checkbox"[^>]*checked/);
  assert.match(html, /<form [^>]*method="post" action="\/api\/register\/email"/);
  assert.match(html, /<input type="email" name="email"/);
  assert.match(html, /<input type="text" name="website"/);
  assert.equal(count(html, 'href="/.auth/login/'), 3);
});

test('registerBlock, anonymous with a message shows it escaped', () => {
  const html = registerBlock(CONFIG, { kind: 'anonymous', message: 'Sign in first. <b>' });
  assert.ok(html.includes('Sign in first. &lt;b&gt;'));
});

test('registerBlock, sent: the sentence with the address, escaped', () => {
  assert.ok(registerBlock(CONFIG, { kind: 'sent', email: 'jan@example.com' }).includes(
    'We sent a link to jan@example.com. Open it to get your install line.',
  ));
  const html = registerBlock(CONFIG, { kind: 'sent', email: '"><img src=x>' });
  assert.ok(html.includes('We sent a link to &quot;&gt;&lt;img src=x&gt;. Open it'));
  assert.ok(!html.includes('<img'));
});

test('registerBlock, registered: the label, the install line with the tag and codestory register', () => {
  const html = registerBlock(CONFIG, { kind: 'registered', label: 'jan@example.com', tag: 'k7f3q2', needsEmail: false });
  assert.ok(html.includes('Registered as jan@example.com'));
  assert.ok(html.includes('curl -fsSL &#39;https://site.test/install.sh?ref=k7f3q2&#39; | sh -s -- k7f3q2'));
  assert.ok(html.includes('Copy'));
  assert.ok(html.includes('Already installed?'));
  assert.ok(html.includes('codestory register k7f3q2'));
  assert.ok(!html.includes('Add an email address'));
  assert.ok(!html.includes('/.auth/login/'));
});

test('registerBlock, registered with needsEmail: the email form under its sentence', () => {
  const html = registerBlock(CONFIG, { kind: 'registered', label: 'Jan Novák (GitHub)', tag: 'k7f3q2', needsEmail: true, message: 'Saved.' });
  const sentence = html.indexOf('Add an email address so support can reach you.');
  assert.ok(sentence >= 0);
  assert.ok(html.indexOf('action="/api/register/email"') > sentence);
  assert.match(html, /<input type="text" name="website"/);
  assert.ok(html.includes('Saved.'));
});

test('registerBlock, registered: a label of "><img src=x> comes out escaped', () => {
  const html = registerBlock(CONFIG, { kind: 'registered', label: '"><img src=x>', tag: 'k7f3q2', needsEmail: false });
  assert.ok(html.includes('Registered as &quot;&gt;&lt;img src=x&gt;'));
  assert.ok(!html.includes('<img'));
});

test('registerBlock, expired: the sentence, then the anonymous block', () => {
  const html = registerBlock(CONFIG, { kind: 'expired' });
  const sentence = html.indexOf('That link has expired. Ask for a new one below.');
  assert.ok(sentence >= 0);
  assert.ok(html.indexOf('action="/api/register/email"') > sentence);
  assert.equal(count(html, 'href="/.auth/login/'), 3);
});

for (const file of ['home.html', '_frame.html']) {
  test(`${file} holds nothing the content security policy forbids`, () => {
    const html = readFileSync(join(PAGES, file), 'utf8');
    assert.ok(!html.includes('http://'), 'http://');
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'a script without src');
    assert.doesNotMatch(html, /<script[^>]*>[^<]+<\/script>/, 'inline script code');
    assert.doesNotMatch(html, /\sstyle=/, 'a style attribute');
    assert.doesNotMatch(html, /<style/, 'a style element');
    assert.doesNotMatch(html, /\son[a-z]+=/, 'an inline event handler');
  });
}

test('GET /license is the license inside the frame, with the site address filled in', async () => {
  const deps = fakeDeps();
  const res = await route(get('/license'), deps);
  assert.equal(res.status, 200);
  const html = body(res);
  assert.ok(html.includes('<title>License · SourceLegend</title>'));
  for (const words of [
    'Copyright (c) 2026 Tomáš Čeleda',
    'free of charge, for any purpose',
    'Aitee Creative s.r.o.',
    'at least 30 days before',
    'transfer the rights under this license to a successor',
    'as far as the law allows',
    'THIRD_PARTY_LICENSES',
    'https://site.test',
  ]) {
    assert.ok(html.includes(words), words);
  }
  assert.ok(!html.includes('<site>') && !html.includes('&lt;site&gt;'));
  assert.ok(!html.includes('<nav'), 'no navigation');
  assert.deepEqual(deps.recorded, [{ kind: 'page', props: { page: 'license' } }]);
});

test('/license.html, /LICENSE and /license/ are not pages', async () => {
  for (const path of ['/license.html', '/LICENSE', '/license/']) {
    assert.equal((await route(get(path), fakeDeps())).status, 404, path);
  }
});

test('every page\'s footer links the license', async () => {
  for (const path of ['/', '/license']) {
    assert.ok(body(await route(get(path), fakeDeps())).includes('<a href="/license">License</a>'), path);
  }
});
