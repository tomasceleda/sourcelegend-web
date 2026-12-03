import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { toReq } from '../src/http.ts';
import { route } from '../src/router.ts';
import { fakeDeps } from './fakes.ts';

const RUNNER = join(import.meta.dirname, '../scripts/local.ts');
const PACKAGE = 'sourcelegend-0.1.0-linux-x64.tar.gz';
const INSTALL_SH = '#!/bin/sh\necho "installing SourceLegend"\n';

interface Runner { base: string; lines: string[]; waitFor(match: (line: string) => boolean): Promise<string>; stop(): void }

// A release folder: the install script, the two version files and a 1 kB package.
function releaseDir(): { dir: string; sha256: string } {
  const dir = mkdtempSync(join(tmpdir(), 'sourcelegend-local-'));
  const pkg = randomBytes(1024);
  const sha256 = createHash('sha256').update(pkg).digest('hex');
  writeFileSync(join(dir, PACKAGE), pkg);
  writeFileSync(join(dir, 'install.sh'), INSTALL_SH);
  writeFileSync(join(dir, 'latest.json'), JSON.stringify({ version: '0.1.0', file: PACKAGE, sha256 }));
  writeFileSync(join(dir, 'early.json'), JSON.stringify({ version: '0.1.0', file: PACKAGE, sha256 }));
  return { dir, sha256 };
}

// Starts the runner on any free port and reads its address from the first line.
async function start(dir: string, ...args: string[]): Promise<Runner> {
  const child: ChildProcess = spawn(process.execPath, [RUNNER, '--dir', dir, '--port', '0', ...args], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines: string[] = [];
  const waiting = new Set<() => void>();
  const rl = createInterface({ input: child.stdout! });
  rl.on('line', (line) => {
    lines.push(line);
    for (const wake of waiting) wake();
  });
  const waitFor = (match: (line: string) => boolean) =>
    new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(check);
        reject(new Error(`no such line within 5 s; got:\n${lines.join('\n')}`));
      }, 5000);
      function check() {
        const found = lines.find(match);
        if (found === undefined) return;
        clearTimeout(timer);
        waiting.delete(check);
        resolve(found);
      }
      waiting.add(check);
      check();
    });
  const exited = new Promise<never>((_, reject) => child.on('exit', (code) => reject(new Error(`the runner exited with ${code}`))));
  try {
    const base = await Promise.race([waitFor(() => true), exited]);
    return { base, lines, waitFor, stop: () => child.kill() };
  } catch (err) {
    // No runner is handed back, so nobody else would stop it.
    child.kill();
    throw err;
  }
}

function events(lines: string[]): { event: string; props: Record<string, string> }[] {
  return lines.slice(1).map((line) => JSON.parse(line)).filter((line) => 'event' in line);
}

// fetch can't set Host, so this goes through node:http.
function rawRequest(url: string, method: string, headers: Record<string, string>, body = ''): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request(url, { method, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode!, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

describe('the local runner, signed out', () => {
  let release: { dir: string; sha256: string };
  let runner: Runner;
  before(async () => {
    release = releaseDir();
    runner = await start(release.dir);
  });
  after(() => {
    runner?.stop();
    rmSync(release.dir, { recursive: true, force: true });
  });

  test('prints its address first, on 127.0.0.1', () => {
    assert.match(runner.base, /^http:\/\/127\.0\.0\.1:\d+$/);
  });

  test("the installer's sequence: install.sh, latest.json, then the package with the json's sha256", async () => {
    const script = await fetch(`${runner.base}/install.sh?id=x&os=linux-x64`);
    assert.equal(script.status, 200);
    assert.ok(script.redirected, 'install.sh goes through a redirect');
    assert.equal(await script.text(), INSTALL_SH);

    const latest = await fetch(`${runner.base}/latest.json?id=x`);
    assert.equal(latest.status, 200);
    const version = (await latest.json()) as { file: string; sha256: string };
    assert.equal(version.file, PACKAGE);

    const pkg = await fetch(`${runner.base}/d/${version.file}?id=x`);
    assert.equal(pkg.status, 200);
    assert.ok(pkg.redirected, 'the package goes through a redirect');
    const bytes = new Uint8Array(await pkg.arrayBuffer());
    assert.equal(bytes.length, 1024);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), version.sha256);
    assert.equal(version.sha256, release.sha256);

    await runner.waitFor((line) => line.includes('"download"'));
    const seen = events(runner.lines).filter((e) => ['install', 'check', 'download'].includes(e.event));
    assert.deepEqual(seen.map((e) => e.event), ['install', 'check', 'download']);
    for (const e of seen) assert.equal(e.props.id, 'x');
    assert.equal(seen[0]!.props.os, 'linux-x64');
    assert.equal(seen[1]!.props.channel, 'latest');
    assert.equal(seen[2]!.props.file, PACKAGE);
  });

  test('a blob address without its signature or outside the folder is refused', async () => {
    assert.equal((await fetch(`${runner.base}/_blob/${PACKAGE}`)).status, 403);
    assert.equal((await fetch(`${runner.base}/_blob/..%2F..%2Fetc%2Fpasswd?sig=local`)).status, 404);
    assert.equal((await fetch(`${runner.base}/_blob/missing.tar.gz?sig=local`)).status, 404);
  });

  test('/d/a%2Fb is refused', async () => {
    assert.equal((await fetch(`${runner.base}/d/a%2Fb`)).status, 404);
  });

  test('without --as, /.auth/… is 404 and a sign-in header sent by the client is dropped', async () => {
    assert.equal((await fetch(`${runner.base}/.auth/login/github?post_login_redirect_uri=%2Fapi%2Fregister`)).status, 404);
    const claims = [{ typ: 'sub', val: '1' }, { typ: 'email', val: 'jan@example.com' }, { typ: 'email_verified', val: 'true' }];
    const forged = Buffer.from(JSON.stringify({ auth_typ: 'google', claims })).toString('base64');
    const res = await fetch(`${runner.base}/api/register`, { headers: { 'x-ms-client-principal': forged } });
    assert.equal(res.status, 401);
  });

  test('a request with Host: evil.example gets pages and mails naming the configured base; the link registers', async () => {
    const page = await rawRequest(`${runner.base}/`, 'GET', { host: 'evil.example' });
    assert.equal(page.status, 200);
    assert.ok(page.body.includes(`curl -fsSL ${runner.base}/install.sh | sh`));
    assert.ok(!page.body.includes('evil.example'));

    const form = new URLSearchParams({ email: 'jan@example.com' }).toString();
    const sent = await rawRequest(`${runner.base}/api/register/email`, 'POST', {
      host: 'evil.example',
      'content-type': 'application/x-www-form-urlencoded',
      'content-length': String(Buffer.byteLength(form)),
    }, form);
    assert.equal(sent.status, 200);
    assert.ok(sent.body.includes('We sent a link to jan@example.com'));
    assert.ok(!sent.body.includes('evil.example'));

    const line = await runner.waitFor((l) => l.includes('"mail"'));
    const { mail } = JSON.parse(line) as { mail: { to: string; subject: string; body: string } };
    assert.equal(mail.to, 'jan@example.com');
    assert.match(mail.body, new RegExp(`${runner.base.replace(/\./g, '\\.')}/api/confirm\\?t=[0-9a-f]{32}`));
    assert.ok(!mail.body.includes('evil.example'));

    // The mail's link registers the address.
    const link = /http:\S+\/api\/confirm\?t=[0-9a-f]{32}/.exec(mail.body)![0];
    const confirmed = await fetch(link);
    assert.equal(confirmed.status, 200);
    assert.ok((await confirmed.text()).includes('Registered as jan@example.com'));
  });
});

describe('the local runner, signed in with --as', () => {
  let release: { dir: string; sha256: string };
  let runner: Runner;
  before(async () => {
    release = releaseDir();
    runner = await start(release.dir, '--as', 'github:42:jan@example.com');
  });
  after(() => {
    runner?.stop();
    rmSync(release.dir, { recursive: true, force: true });
  });

  test('signing in with GitHub, followed through, gives the registered page', async () => {
    const res = await fetch(`${runner.base}/.auth/login/github?post_login_redirect_uri=%2Fapi%2Fregister%3Fnews%3D1`);
    assert.equal(res.status, 200);
    assert.ok(res.redirected);
    assert.equal(new URL(res.url).pathname, '/api/register');
    const html = await res.text();
    assert.ok(html.includes('Registered as jan@example.com'));
    assert.match(html, new RegExp(`curl -fsSL &#39;${runner.base.replace(/\./g, '\\.')}/install.sh\\?ref=[a-z0-9]+&#39;`));
    const registered = await runner.waitFor((l) => l.includes('"registered"'));
    assert.equal(JSON.parse(registered).props.provider, 'github');
  });

  test('a redirect target that leaves the site goes home instead', async () => {
    for (const target of ['https://evil.example/', '//evil.example/', '/\\evil.example/']) {
      const res = await fetch(`${runner.base}/.auth/login/github?post_login_redirect_uri=${encodeURIComponent(target)}`, { redirect: 'manual' });
      assert.equal(res.status, 302);
      assert.equal(res.headers.get('location'), '/');
    }
  });

  test('another provider than --as says how to sign in with it', async () => {
    const res = await fetch(`${runner.base}/.auth/login/google?post_login_redirect_uri=%2Fapi%2Fregister`);
    assert.equal(res.status, 404);
    assert.match(await res.text(), /--as google:/);
    const unknown = await fetch(`${runner.base}/.auth/login/twitter`);
    assert.equal(unknown.status, 404);
    assert.ok(!(await unknown.text()).includes('twitter'));
  });
});

describe('toReq', () => {
  test('decodes the path once, so /d/a%2Fb becomes a path the router refuses', async () => {
    const req = toReq('GET', '/d/a%2Fb?id=x', {}, '');
    assert.equal(req.path, '/d/a/b');
    assert.equal(req.query.get('id'), 'x');
    const deps = fakeDeps();
    deps.blobs.set('a/b', 'nope');
    assert.equal((await route(req, deps)).status, 404);
  });

  test('takes an absolute address as well, ignoring its host', () => {
    const req = toReq('GET', 'https://evil.example/latest.json?v=1', {}, '');
    assert.equal(req.path, '/latest.json');
    assert.equal(req.query.get('v'), '1');
  });

  test('a path starting with // stays a path', () => {
    assert.equal(toReq('GET', '//evil.example/x', {}, '').path, '//evil.example/x');
  });

  test('a malformed escape stays as it came', () => {
    assert.equal(toReq('GET', '/d/%E0%A4%A', {}, '').path, '/d/%E0%A4%A');
  });

  test('lowercases header names, joins a repeated header with ", " and drops missing ones', () => {
    const headers = { 'Content-Type': 'text/plain', 'X-Forwarded-For': ['1.2.3.4', '5.6.7.8'], Origin: undefined };
    const req = toReq('POST', '/api/register/email', headers, 'a=1');
    assert.deepEqual(req.headers, { 'content-type': 'text/plain', 'x-forwarded-for': '1.2.3.4, 5.6.7.8' });
    assert.equal(req.method, 'POST');
    assert.equal(req.body, 'a=1');
  });
});
