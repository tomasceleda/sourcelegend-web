import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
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

// The real frame, a home that names no clip or still (so `missing` lists only what the test adds), plus whatever the
// test adds.
function tempSite(pages: Record<string, string> = {}, assets: Record<string, Uint8Array> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'site-pages-'));
  tempDirs.push(dir);
  const pagesDir = join(dir, 'pages');
  const assetsDir = join(dir, 'assets');
  mkdirSync(pagesDir);
  mkdirSync(assetsDir);
  copyFileSync(join(PAGES, '_frame.html'), join(pagesDir, '_frame.html'));
  writeFileSync(join(pagesDir, 'home.html'), '<!-- title: SourceLegend -->\n<h1>SourceLegend</h1>\n');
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
    "default-src 'self'; script-src 'self' https://www.googletagmanager.com; img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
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

test('/privacy says what is sent and stored', async () => {
  const res = await route(get('/privacy'), fakeDeps());
  assert.equal(res.status, 200);
  const html = body(res);
  assert.ok(html.includes('<title>Privacy policy · SourceLegend</title>'));
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1]!.trim());
  assert.deepEqual(h1, ['Privacy policy']);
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

test('Home opens with the motto, the four lines and the main clip', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  assert.equal(count(html, '<h1'), 1, 'one <h1>');
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!;
  assert.ok(h1.includes('Agents write the code.'), h1);
  assert.ok(h1.includes('You read the legend.'), h1);
  const lines = [
    'Agents write, test and review code fast.',
    'People are there to make the decisions.',
    'To decide, you need to understand.',
    'Understanding is now the bottleneck.',
  ];
  const text = html.replace(/<\/?strong>/g, '');
  const at = lines.map((line) => text.indexOf(line));
  assert.ok(at.every((i) => i >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  for (const line of [
    '<strong>Agents</strong> write, test and review code <strong>fast</strong>.',
    '<strong>People</strong> are there to make the <strong>decisions</strong>.',
    '<strong>To decide</strong>, you need to <strong>understand</strong>.',
  ]) {
    assert.ok(html.includes(line), line);
  }
  assert.match(html, /<p class="[^"]*\bargument-last\b[^"]*">Understanding is now the bottleneck\.<\/p>/);
  const clip = html.search(/clip-main\.gif|aria-label="SourceLegend explaining a pull request/);
  assert.ok(clip > html.indexOf('Understanding is now the bottleneck.'), 'the main clip, after the four lines');
  assert.ok(clip < html.indexOf('The slow part'), 'the main clip, before The slow part');
  assert.ok(html.includes('<a href="https://github.com/App-vNext/Polly/pull/1579">a pull request of Polly</a>'));
});

test('Home has its sections in order', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1]!.replace(/<[^>]*>/g, '').trim());
  assert.deepEqual(headings, [
    'The slow part',
    'A legend explains the map',
    'Explain a change, understand the code, review it',
    'Free, on your machine, with your own Claude',
    'Install',
    'Register support, and new versions first (optional)',
    'Contact',
  ]);
});

// Contact closes Home: feedback and support, by mail to the support address (user decision, 2026-12-03).
test('Home ends with Contact, which asks for feedback and gives the support address', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  const section = /<section id="contact">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
  assert.ok(section.includes('<h2>Contact</h2>'), section);
  assert.ok(section.includes('<a href="mailto:support@example.com">support@example.com</a>'), section);
  assert.ok(html.indexOf('<section id="contact">') > html.indexOf('<section class="install" id="install">'));
});

test('every page\'s footer links to the privacy policy, the license and the support address', async () => {
  const deps = fakeDeps();
  for (const name of loadPages(PAGES, ASSETS).bodies.keys()) {
    const html = body(await route(get(name === 'home' ? '/' : `/${name}`), deps));
    const footer = /<footer class="site-footer">([\s\S]*?)<\/footer>/.exec(html)?.[1] ?? '';
    const links = [...footer.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(links, [['/privacy', 'Privacy policy'], ['/license', 'License'], ['mailto:support@example.com', 'support@example.com']], name);
  }
});

test('Home never says the work is solved', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  assert.doesNotMatch(html, /solved/i);
});

// The products in the product's research notes (docs/research/2026-10-18-prior-art.md and 2026-10-22-market-and-name.md),
// spelled as their makers do; the generic words among them (Factory, Driver) only with what makes them a name.
const COMPETITORS = [
  'Codemaps', 'Windsurf', 'Devin', 'Cognition', 'DeepWiki', 'Understand-Anything', 'Archify', 'PR Lens', 'archloom',
  'Code Wiki', 'Cursor', 'Copilot', 'CodeRabbit', 'Greptile', 'CodeSee', 'Swimm', 'CodeTour', 'AppMap', 'Navie',
  'Sourcetrail', 'NumbatUI', 'Query2Diagram', 'Factory AutoWiki', 'AutoWiki', 'Driver AI', 'Eraser', 'GitDiagram',
  'CodeBoarding', 'Swark', 'Sourcegraph', 'Cody', 'Qodo', 'Unblocked', 'Kiro', 'Graphite', 'Augment', 'Tabnine', 'Junie',
  'CodeCanvas', 'NDepend', 'Bloop', 'CodeScene', 'GitKraken', 'repowise', 'Mintlify', 'Amp', 'deepwiki-open',
];

test('no page names a competitor', async () => {
  const deps = fakeDeps();
  const names = [...loadPages(PAGES, ASSETS).bodies.keys()];
  assert.ok(names.length >= 9, 'home, features, the five articles, the license and the privacy policy');
  for (const name of names) {
    const html = body(await route(get(name === 'home' ? '/' : `/${name}`), deps));
    for (const competitor of COMPETITORS) {
      assert.ok(!new RegExp(`\\b${competitor}\\b`).test(html), `${name} names ${competitor}`);
    }
  }
});

test('Home shows the recorded ask clip in its first use', async () => {
  const html = body(await route(get('/'), fakeDeps()));
  const firstUse = html.split(/<div class="use(?: flip)?">/)[1] ?? '';
  assert.ok(firstUse.includes('/assets/clip-ask.gif'), firstUse);
  assert.ok(!html.includes('Most used'), 'no "Most used" label');
});

test('GET /features lists the five features in the owner\'s order, each linked to its article', async () => {
  const res = await route(get('/features'), fakeDeps());
  assert.equal(res.status, 200);
  const html = body(res);
  assert.match(html, /<title>Features · SourceLegend<\/title>/);
  const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1]!.trim());
  assert.deepEqual(headings, ['Sessions and the main chat', 'Pull requests and git diffs', 'How it works', 'Issues', 'MCP']);
  const more = [...html.matchAll(/<a\b(?=[^>]*\bclass="more")[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(more, ['/feature-sessions', '/feature-diffs', '/how-it-works', '/feature-issues', '/feature-mcp']);
  assert.ok(html.includes('It reads C# and TypeScript.'));
  // The left panel, as on the articles: Features marked as the open page, then each feature's section, in the same order.
  const contents = /<nav class="article-contents" aria-label="Features">[\s\S]*?<\/nav>/.exec(html)![0];
  assert.ok(contents.includes('<a aria-current="page" href="/features">Features</a>'), contents);
  const anchors = [...contents.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(anchors, ['sessions', 'diffs', 'how-it-works', 'issues', 'mcp']);
  for (const id of anchors) assert.match(html, new RegExp(`<section class="teaser(?: flip)?" id="${id}">`));
  assert.match(navOf(html), /<a aria-current="page" href="\/features"/);
});

// The five articles in the owner's order: address, title and the sections (<h2>) of each.
const ARTICLES = [
  ['feature-sessions', 'Sessions and the main chat', ['Organised into sessions', '1. Start a session by asking a question', '2. See the diagrams', '3. Ask follow-up questions']],
  ['feature-diffs', 'Pull requests and git diffs', ['Start a session: select a pull request, or prompt it', 'Git: select a branch or a pull request', 'Configure branches and diffs', 'Update on new changes']],
  ['how-it-works', 'How it works', ['The server', 'How it uses your local Claude', 'It runs Claude in your project', 'No extra setup', 'A local database stores the sessions', 'Git diff highlights the changes', 'A language server is optional']],
  ['feature-issues', 'Issues', ['Start with a code review', 'Issues are displayed', 'Ask AI follow-up questions', 'Answer them', 'Decide the fix, let Claude make it']],
  ['feature-mcp', 'MCP', ['How to use it from Claude', 'Starting a session', 'Fixing issues']],
] as const;

test('each article has its title, its sections in the owner\'s order, and its neighbours', async () => {
  for (const [i, [name, title, sections]] of ARTICLES.entries()) {
    const res = await route(get(`/${name}`), fakeDeps());
    assert.equal(res.status, 200, name);
    const html = body(res);
    assert.ok(html.includes(`<title>${title} · SourceLegend</title>`), name);
    const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1]!.trim());
    assert.deepEqual(h1, [title], name);
    const h2 = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1]!.trim());
    assert.deepEqual(h2, sections, name);
    assert.ok(html.includes('<a class="article-back" href="/features">All features</a>'), name);
    const nav = /<nav class="article-nav" aria-label="Articles">([\s\S]*?)<\/nav>/.exec(html);
    assert.ok(nav, `${name}: the links to the neighbours`);
    const link = /<a rel="([^"]*)" href="([^"]*)">([^<]*)<\/a>/g;     // rel puts Next on the right, also alone
    const links = [...nav[1]!.matchAll(link)].map((m) => [m[1], m[2], m[3]]);
    const previous = ARTICLES[i - 1];
    const next = ARTICLES[i + 1];
    assert.deepEqual(links, [
      ...(previous ? [['prev', `/${previous[0]}`, `Previous: ${previous[1]}`]] : []),
      ...(next ? [['next', `/${next[0]}`, `Next: ${next[1]}`]] : []),
    ], name);
    assert.equal(nav[1]!.replace(link, '').trim(), '', `${name}: nothing else in the links to the neighbours`);
  }
});

// The left panel of each article: the five features in order, the open one marked, with links to its own sections.
test('each article has the panel of the five features, with its own sections under it', async () => {
  for (const [name, , sections] of ARTICLES) {
    const html = body(await route(get(`/${name}`), fakeDeps()));
    const panel = /<nav class="article-contents" aria-label="Features">([\s\S]*?)<\/nav>/.exec(html);
    assert.ok(panel, `${name}: the panel`);
    const top = [...panel[1]!.matchAll(/<li><a (?:aria-current="page" )?href="\/([^"#]+)">([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(top, ARTICLES.map(([n, t]) => [n, t]), name);
    assert.equal(count(panel[1]!, 'aria-current="page"'), 1, name);
    assert.ok(panel[1]!.includes(`<a aria-current="page" href="/${name}">`), name);
    const own = [...panel[1]!.matchAll(/<a href="#([^"]+)">([^<]*)<\/a>/g)];
    assert.deepEqual(own.map((m) => m[2]), sections, `${name}: the sections under it`);
    for (const [, id] of own) assert.ok(html.includes(`<section class="section" id="${id}">`), `${name}: #${id}`);
  }
});

test('each article shows its clips in order', () => {
  const clips: Record<string, string[]> = {
    'feature-sessions': ['ask', 'walk-through', 'ask-ai', 'real-diff', 'code', 'follow-up'],
    'feature-diffs': ['real-diff'],
    'how-it-works': [],
    'feature-issues': ['review', 'issue', 'code-review'],
    'feature-mcp': ['mcp'],
  };
  for (const [name, wanted] of Object.entries(clips)) {
    const source = readFileSync(join(PAGES, `${name}.html`), 'utf8');
    assert.deepEqual([...source.matchAll(/<!-- clip: ([a-z0-9-]+) \|/g)].map((m) => m[1]), wanted, name);
  }
});

test('the articles carry nothing of the mockup\'s scaffolding', async () => {
  for (const [name] of ARTICLES) {
    const html = body(await route(get(`/${name}`), fakeDeps()));
    for (const scaffolding of ['screenplay', 'Draft text', 'To write', '.dc.html', 'Image:', 'Clip:', 'Picture:', 'Main clip']) {
      assert.ok(!html.includes(scaffolding), `${name}: ${scaffolding}`);
    }
  }
});

test('the articles name the product\'s command and files', async () => {
  const mcp = body(await route(get('/feature-mcp'), fakeDeps()));
  assert.ok(mcp.includes('<code>sourcelegend plugin install</code>'));
  assert.ok(mcp.includes('<code>.claude/sourcelegend-sources.md</code>'));
  const how = body(await route(get('/how-it-works'), fakeDeps()));
  assert.ok(how.includes('127.0.0.1, port 4320'));
  assert.ok(how.includes('<code>sourcelegend</code> command'));
});

// The register block's sign-in links (/.auth/…) are answered by the Azure host's sign-in, not by route().
test('every link on every page leads somewhere', async () => {
  const deps = fakeDeps();
  const pathOf = (name: string) => (name === 'home' ? '/' : `/${name}`);
  const pages = new Map<string, string>();
  for (const name of loadPages(PAGES, ASSETS).bodies.keys()) {
    const res = await route(get(pathOf(name)), deps);
    assert.equal(res.status, 200, name);
    pages.set(pathOf(name), body(res));
  }
  assert.ok(pages.size >= 9, 'home, features, the five articles, the license and the privacy policy');
  for (const [from, html] of pages) {
    for (const [, attribute, url] of html.matchAll(/\s(href|src|srcset)="([^"]*)"/g)) {
      const where = `${from}: ${attribute}="${url}"`;
      // Nothing loads from outside the site: every src and srcset is an asset. A link may lead out, or to the sign-in.
      if (attribute !== 'href') {
        assert.ok(url!.startsWith('/assets/'), where);
      } else if (url!.startsWith('https://') || url!.startsWith('mailto:') || url!.startsWith('/.auth/')) {
        continue;
      }
      assert.ok(url!.startsWith('/') || url!.startsWith('#'), where);
      const [path = '', id] = url!.split('#');
      let target = html;
      if (path) {
        const res = await route(get(path), deps);
        assert.equal(res.status, 200, where);
        target = body(res);
      }
      if (id !== undefined) assert.ok(target.includes(` id="${id}"`), `${where}: no id="${id}"`);
    }
  }
});

test('every clip and still the pages name is recorded', () => {
  assert.deepEqual(loadPages(PAGES, ASSETS).missing, []);
});

test('every clip is within its budget and has its still', () => {
  const MB = 1024 * 1024;
  const clips = readdirSync(ASSETS).filter((file) => /^clip-.+\.gif$/.test(file));
  assert.ok(clips.length > 0, 'at least one clip is recorded');
  let total = 0;
  for (const clip of clips) {
    const size = statSync(join(ASSETS, clip)).size;
    assert.ok(size <= (clip === 'clip-main.gif' ? 4 : 2) * MB, `${clip}: ${size} bytes`);
    assert.ok(existsSync(join(ASSETS, clip.replace(/\.gif$/, '.png'))), `${clip} has its still`);
    total += size;
  }
  assert.ok(total < 30 * MB, `all clips: ${total} bytes`);
});

// Install and the register block, as they were before Home's presentation.
const INSTALL_TO_END = `<section class="install" id="install">
<h2>Install</h2>
<div class="command"><code>curl -fsSL {{base}}/install.sh | sh</code><button type="button" class="copy" hidden>Copy</button></div>
<p class="note">Needs Linux, macOS or WSL, git and Claude Code.</p>
</section>

{{register}}
`;

// What is sent and stored, as it was on Home before it moved to /privacy (user decision, 2026-11-27). It is promised in
// four places: it changes only when the owner says so.
const SENT_AND_STORED = `<h2>What SourceLegend sends and stores</h2>
<p>An installed SourceLegend looks for updates once a day, and when it is installed or updated. It sends Aitee Creative s.r.o., which runs this site, its version, a random installation id, your system's type, the store it was installed from and, if you registered, your registration's tag, which is tied to the name and email you registered with. You can turn the daily check off in Settings.</p>
<p>Registering stores your name, your email, the user id of the provider you signed in with and your answer about news. An address typed into the form and not yet confirmed is kept for up to 30 days. They are used for support, for news about new versions if you asked for it, and to match installs to the person who registered.</p>
<p>This site records each install, download, update check and page view: what was asked for, when, the details above, and a rough location (country and city). It keeps no IP address. Records are kept for a year. The sign-in sets a cookie when you sign in; Google Analytics sets its own only if you accept them (below).</p>
<p>A mail to <a href="mailto:{{support}}">{{support}}</a> removes your registration. The install records stay until they expire, under a tag no longer tied to you.</p>
<p>This site is run by Aitee Creative s.r.o., IČO 28872738, Voskovcova 1075/51, 152 00 Praha 5, which keeps the data above. SourceLegend's use is governed by its <a href="/license">license</a>.</p>
</section>
`;

test('the install line and the text on what is sent are as before', () => {
  const home = readFileSync(join(PAGES, 'home.html'), 'utf8');
  const at = home.indexOf('<section class="install" id="install">');
  assert.ok(at > 0, 'Install comes after the presentation');
  assert.equal(home.slice(at, home.indexOf('<section id="contact">')), `${INSTALL_TO_END}\n`);
  const privacy = readFileSync(join(PAGES, 'privacy.html'), 'utf8');
  assert.ok(privacy.includes(`<h1>Privacy policy</h1>\n${SENT_AND_STORED}`), privacy);
});

// Google Analytics through Google Tag Manager, loaded only after the visitor accepts in the cookie bar (user decision,
// 2026-12-02).
test('the privacy policy says Google Analytics runs only with consent, and how to withdraw it', () => {
  const privacy = readFileSync(join(PAGES, 'privacy.html'), 'utf8');
  const section = /<section class="prose" id="analytics">([\s\S]*?)<\/section>/.exec(privacy)?.[1] ?? '';
  assert.ok(section.includes('<h2>Google Analytics</h2>'), privacy);
  for (const words of ['Google Tag Manager', '_ga', 'only if you accept', 'Without your consent', 'Cookie settings', 'https://policies.google.com/privacy', 'copy the install line', 'counts of installs, updates and update checks', 'without the installation id or the tag']) {
    assert.ok(section.includes(words), words);
  }
});

// The legal basis, who else handles the data and the visitor's rights (user decision, 2026-12-03).
test('the privacy policy gives the legal basis, who else handles the data and your rights', () => {
  const privacy = readFileSync(join(PAGES, 'privacy.html'), 'utf8');
  const sections: Record<string, string[]> = {
    'legal-basis': ['<h2>Why we may keep it</h2>', 'legitimate interest', 'because you asked for it', 'only with your consent'],
    processors: ['<h2>Who else handles it</h2>', 'Microsoft Azure', 'GitHub', 'standard contractual clauses'],
    rights: ['<h2>Your rights</h2>', 'object', 'withdraw a consent', 'Úřad pro ochranu osobních údajů', 'mailto:{{support}}'],
  };
  for (const [id, words] of Object.entries(sections)) {
    const section = new RegExp(`<section class="prose" id="${id}">([\\s\\S]*?)</section>`).exec(privacy)?.[1] ?? '';
    for (const w of words) assert.ok(section.includes(w), `${id}: ${w}`);
  }
});

test('every page has the cookie bar, hidden until the script shows it, and a hidden Cookie settings button', async () => {
  const deps = fakeDeps();
  for (const name of loadPages(PAGES, ASSETS).bodies.keys()) {
    const html = body(await route(get(name === 'home' ? '/' : `/${name}`), deps));
    assert.match(html, /<div class="cookie-bar" role="region" aria-label="Cookies" hidden>/, name);
    assert.match(html, /<button type="button" class="cookie-accept">Accept<\/button>/, name);
    assert.match(html, /<button type="button" class="cookie-decline">Decline<\/button>/, name);
    const footer = /<footer class="site-footer">([\s\S]*?)<\/footer>/.exec(html)?.[1] ?? '';
    assert.match(footer, /<span class="cookie-settings" hidden>[\s\S]*<button type="button">Cookie settings<\/button><\/span>/, name);
    assert.doesNotMatch(html, /googletagmanager/, `${name}: the page itself never loads Google`);
  }
});

test('the script loads Google Tag Manager only from the consent path', () => {
  const js = readFileSync(join(ASSETS, 'site.js'), 'utf8');
  assert.equal(count(js, 'https://www.googletagmanager.com/gtm.js?id='), 1);
  assert.ok(js.includes("const GTM_ID = 'GTM-KKG9C6T9';"));
  assert.match(js, /function loadAnalytics\(\)/);
  assert.equal(count(js, 'loadAnalytics()'), 3, 'declared once, called on a stored yes and on Accept');
});

// A copied install line is a Google Analytics event, sent only once the visitor has accepted (user decision, 2026-12-02).
// It says which line was copied, never the line: a registered line carries the visitor's tag.
test('the script reports a copied install line to Google Analytics only after consent, without the line', () => {
  const js = readFileSync(join(ASSETS, 'site.js'), 'utf8');
  assert.equal(count(js, "'install_line_copied'"), 1);
  assert.match(js, /function reportCopy\(line\) \{\n  if \(!analyticsLoaded\) return;/);
  assert.match(js, /install_line: line\.includes\('\?ref='\) \? 'registered' : 'plain'/);
  assert.equal(count(js, 'reportCopy('), 2, 'declared once, called after a successful copy');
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

// The navigation of a rendered page: the one site navigation (a page may have its own contents <nav> besides).
function navOf(html: string): string {
  assert.equal(count(html, '<nav class="site-nav"'), 1, 'one navigation');
  return /<nav class="site-nav"[\s\S]*?<\/nav>/.exec(html)![0];
}

test('a site with only home shows the navigation with Install alone', async () => {
  const html = body(await route(get('/'), fakeDeps({ pages: tempSite() })));
  const nav = navOf(html);
  assert.ok(nav.includes('<a class="nav-install" href="/#install">Install</a>'));
  assert.ok(!nav.includes('data-page='));
  assert.equal(count(nav, '<a '), 1);
});

test('the navigation is Features, How it works and Install', async () => {
  const deps = fakeDeps({ pages: tempSite({
    'features.html': '<!-- title: F -->\n<p>f</p>\n',
    'how-it-works.html': '<!-- title: H -->\n<p>h</p>\n',
  }) });
  const home = navOf(body(await route(get('/'), deps)));
  const at = ['href="/features"', 'href="/how-it-works"', 'href="/#install"'].map((href) => home.indexOf(href));
  assert.ok(at.every((i) => i >= 0), String(at));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.equal(count(home, '<a '), 3);
  for (const gone of ['/docs', '/videos']) assert.ok(!home.includes(gone), gone);
  assert.ok(!home.includes('aria-current'));
  const features = navOf(body(await route(get('/features'), deps)));
  assert.match(features, /<a aria-current="page" href="\/features"/);
  const install = /<a\b[^>]*href="\/#install"[^>]*>/.exec(features)![0];
  assert.ok(!install.includes('aria-current'), install);
});

test('no page and no frame carries inline style or script', () => {
  const pages = loadPages(PAGES, ASSETS);
  const files: [string, string][] = [['_frame.html', pages.frame], ...[...pages.bodies].map(([name, page]): [string, string] => [name, page.html])];
  assert.ok(files.length >= 3, 'the frame, home and the license at least');
  for (const [name, html] of files) {
    assert.doesNotMatch(html, /\sstyle\s*=/i, `${name}: a style attribute`);
    assert.doesNotMatch(html, /<style/i, `${name}: a style element`);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `${name}: an inline event handler`);
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length, count(html.toLowerCase(), '<script'), `${name}: every script is closed`);
    for (const [, attributes, code] of scripts) {
      assert.match(attributes!, /\ssrc="\/assets\/[^"]+"/, `${name}: a script without src`);
      assert.equal(code, '', `${name}: a script with a body`);
    }
  }
});

const FONTS = ['plex-sans-400.woff2', 'plex-sans-500.woff2', 'plex-sans-600.woff2', 'plex-condensed-700.woff2', 'plex-mono-400.woff2'];

test('the stylesheet asks for nothing outside /assets and every font it names is there', () => {
  const css = readFileSync(join(ASSETS, 'site.css'), 'utf8');
  assert.ok(!css.includes('@import'), '@import');
  assert.ok(!css.includes('http'), 'http');
  const urls = [...css.matchAll(/url\(\s*['"]?([^'")\s]*)/g)].map((m) => m[1]!);
  for (const url of urls) {
    assert.match(url, /^\/assets\/[a-z0-9][a-z0-9._-]*$/, url);
    assert.ok(existsSync(join(ASSETS, url.slice('/assets/'.length))), `${url} is in function/assets`);
  }
  for (const font of FONTS) assert.ok(urls.includes(`/assets/${font}`), font);
});

test('the stylesheet has both themes', () => {
  const css = readFileSync(join(ASSETS, 'site.css'), 'utf8');
  assert.ok(css.includes('prefers-color-scheme: dark'));
  const light = /(?:^|\n):root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  const dark = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  for (const token of ['--bg', '--surface', '--lane', '--ink', '--ink-2', '--ink-3', '--line', '--accent', '--band']) {
    const defined = new RegExp(`(^|[\\s;{])${token}\\s*:`);
    assert.match(light, defined, `${token} in :root`);
    assert.match(dark, defined, `${token} in the dark block`);
  }
});

test('the fonts together stay under 400 kB', () => {
  const fonts = readdirSync(ASSETS).filter((file) => file.endsWith('.woff2'));
  assert.deepEqual(fonts.sort(), [...FONTS].sort());
  const total = fonts.reduce((sum, file) => sum + statSync(join(ASSETS, file)).size, 0);
  assert.ok(total < 400_000, `${total} bytes`);
});

test('a second page is served inside the frame with its title, and the navigation shows its one link', async () => {
  const pages = tempSite({ 'features.html': '<!-- title: Features · SourceLegend -->\n<h1>Features</h1>\n<p>Write to {{support}}.</p>\n' });
  const deps = fakeDeps({ pages });
  const res = await route(get('/features'), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-security-policy'], "default-src 'self'; script-src 'self' https://www.googletagmanager.com; img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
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

const GIF = new Uint8Array([71, 73, 70]);
const PNG = new Uint8Array([137, 80, 78, 71]);

test('a clip marker becomes the clip with its still for reduced motion', () => {
  const pages = tempSite({ 'a.html': '<!-- title: A -->\n<!-- clip: ask | A question typed -->\n' }, { 'clip-ask.gif': GIF, 'clip-ask.png': PNG });
  assert.equal(pages.bodies.get('a')!.html.trim(), '<a class="clip" href="/assets/clip-ask.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/clip-ask.png"><img src="/assets/clip-ask.gif" alt="A question typed" width="1280" height="800" loading="lazy"></picture></a>');
  assert.deepEqual(pages.missing, []);
});

test('an eager clip has no loading attribute; a clip without its still has no source', () => {
  const pages = tempSite({ 'a.html': '<!-- title: A -->\n<!-- clip: ask | x | eager -->\n' }, { 'clip-ask.gif': GIF });
  assert.equal(pages.bodies.get('a')!.html.trim(), '<a class="clip" href="/assets/clip-ask.gif"><picture><img src="/assets/clip-ask.gif" alt="x" width="1280" height="800"></picture></a>');
  assert.deepEqual(pages.missing, []);
});

test('a clip that is not recorded is a placeholder and is listed as missing', () => {
  const pages = tempSite({ 'a.html': '<!-- title: A -->\n<!-- clip: main | x -->\n' });
  const html = pages.bodies.get('a')!.html;
  assert.equal(html.trim(), '<div class="clip clip-missing" role="img" aria-label="x">Clip to come</div>');
  assert.deepEqual(pages.missing, ['clip-main.gif']);
});

test('a still marker becomes the image, or its placeholder', () => {
  const pages = tempSite(
    { 'a.html': '<!-- title: A -->\n<!-- still: story | A step -->\n<!-- still: map | The diagram -->\n' },
    { 'still-story.png': PNG },
  );
  assert.equal(
    pages.bodies.get('a')!.html,
    '<img class="still" src="/assets/still-story.png" alt="A step" width="1280" height="800" loading="lazy">\n'
      + '<div class="still still-missing" role="img" aria-label="The diagram">Image to come</div>\n',
  );
  assert.deepEqual(pages.missing, ['still-map.png']);
});

test('a marker\'s alt text comes out escaped', () => {
  const alt = '"><img src=x> & co';
  const pages = tempSite(
    { 'a.html': `<!-- title: A -->\n<!-- clip: ask | ${alt} -->\n<!-- clip: main | ${alt} -->\n<!-- still: map | ${alt} -->\n` },
    { 'clip-ask.gif': GIF },
  );
  const html = pages.bodies.get('a')!.html;
  assert.equal(count(html, '&quot;&gt;&lt;img src=x&gt; &amp; co'), 3);
  assert.ok(html.includes('alt="&quot;&gt;&lt;img src=x&gt; &amp; co"'));
  assert.ok(html.includes('aria-label="&quot;&gt;&lt;img src=x&gt; &amp; co"'));
  assert.ok(!html.includes('<img src=x>'));
});

test('a marker with a bad name stops the load', () => {
  assert.throws(() => tempSite({ 'a.html': '<!-- title: A -->\n<!-- clip: Ask_1 | x -->\n' }), /a\.html.*clip/);
  assert.throws(() => tempSite({ 'a.html': '<!-- title: A -->\n<!-- still: ../map | x -->\n' }), /a\.html.*still/);
});

test('a marker with no alt text stops the load', () => {
  for (const marker of ['<!-- clip: ask -->', '<!-- clip: ask |  -->', '<!-- still: map | -->']) {
    assert.throws(() => tempSite({ 'a.html': `<!-- title: A -->\n${marker}\n` }, { 'clip-ask.gif': GIF }), /a\.html: bad (clip|still) marker/, marker);
  }
});

test('a marker the loader cannot read stops the load instead of being served as a comment', () => {
  for (const marker of ['<!-- clip ask | x -->', '<!-- clip: ask | x | soon -->', '<!-- still: map | x | eager -->', '<!-- clip: ask | x']) {
    assert.throws(() => tempSite({ 'a.html': `<!-- title: A -->\n${marker}\n` }, { 'clip-ask.gif': GIF }), /a\.html: bad (clip|still) marker/, marker);
  }
});

test('a marker with a placeholder in it stops the load, so the page never fills it in', () => {
  for (const marker of ['<!-- clip: ask | {{base}} -->', '<!-- still: map | The {{support}} map -->', '<!-- clip: ask | x {{ y -->']) {
    assert.throws(() => tempSite({ 'a.html': `<!-- title: A -->\n${marker}\n` }, { 'clip-ask.gif': GIF }), /a\.html: bad (clip|still) marker/, marker);
  }
});

test('missing lists each file once, sorted, across pages', () => {
  const pages = tempSite({
    'a.html': '<!-- title: A -->\n<!-- still: map | x -->\n<!-- clip: main | x -->\n',
    'b.html': '<!-- title: B -->\n<!-- clip: main | x -->\n<!-- clip: follow-up | x -->\n<!-- clip: ask | x -->\n',
  }, { 'clip-ask.gif': GIF });
  assert.deepEqual(pages.missing, ['clip-follow-up.gif', 'clip-main.gif', 'still-map.png']);
});

test('a woff2 asset is served as font/woff2', async () => {
  const font = new Uint8Array([0x77, 0x4f, 0x46, 0x32]);
  const deps = fakeDeps({ pages: tempSite({}, { 'inter.woff2': font }) });
  const res = await route(get('/assets/inter.woff2'), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'font/woff2');
  assert.deepEqual(new Uint8Array(res.body as Uint8Array), font);
});

test('a navigation link without data-page is kept on every page', () => {
  const frame = '<title>{{title}}</title>\n<!-- nav -->\n<nav>\n<a href="/a" data-page="a">A</a>\n<a href="/nosuch" data-page="nosuch">No such</a>\n<a href="/#install">Install</a>\n</nav>\n<!-- /nav -->\n<main>{{body}}</main>\n';
  const deps = fakeDeps({ pages: tempSite({ '_frame.html': frame, 'a.html': '<!-- title: A -->\n<h1>A</h1>\n' }) });
  const onA = renderPage(deps, 'a')!;
  assert.ok(onA.includes('<a aria-current="page" href="/a" data-page="a">A</a>'));
  assert.ok(onA.includes('<a href="/#install">Install</a>'));
  assert.ok(!onA.includes('data-page="nosuch"'));
  const onHome = renderPage(deps, 'home')!;
  assert.ok(onHome.includes('<nav>'));
  assert.ok(onHome.includes('<a href="/#install">Install</a>'));
  assert.ok(!onHome.includes('aria-current'));
  const noPageLeft = fakeDeps({ pages: tempSite({ '_frame.html': frame }) });
  assert.ok(renderPage(noPageLeft, 'home')!.includes('<nav>\n<a href="/#install">Install</a>\n</nav>'), 'kept with no page link left');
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

test('registerBlock, registered: the label, the install line with the tag and sourcelegend register', () => {
  const html = registerBlock(CONFIG, { kind: 'registered', label: 'jan@example.com', tag: 'k7f3q2', needsEmail: false });
  assert.ok(html.includes('Registered as jan@example.com'));
  assert.ok(html.includes('curl -fsSL &#39;https://site.test/install.sh?ref=k7f3q2&#39; | sh -s -- k7f3q2'));
  assert.ok(html.includes('Copy'));
  assert.ok(html.includes('Already installed?'));
  assert.ok(html.includes('sourcelegend register k7f3q2'));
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
    'IBM Plex',
    'SIL OPEN FONT LICENSE Version 1.1',
    'Copyright © 2017 IBM Corp.',
  ]) {
    assert.ok(html.includes(words), words);
  }
  assert.ok(!html.includes('<site>') && !html.includes('&lt;site&gt;'));
  assert.ok(navOf(html).includes('href="/#install"'), 'the navigation, with Install');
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
