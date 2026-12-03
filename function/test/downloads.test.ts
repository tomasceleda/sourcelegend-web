import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/router.ts';
import { fakeDeps, get, post } from './fakes.ts';
import type { Req } from '../src/http.ts';

function withRelease() {
  const deps = fakeDeps();
  deps.blobs.set('install.sh', '#!/bin/sh\n');
  deps.blobs.set('latest.json', '{"version":"0.1.0","file":"sourcelegend-0.1.0.tar.gz","sha256":"aa"}');
  deps.blobs.set('early.json', '{"version":"0.2.0-rc.1","file":"sourcelegend-0.2.0-rc.1.tar.gz","sha256":"bb"}');
  deps.blobs.set('sourcelegend-0.1.0.tar.gz', 'package');
  return deps;
}

test('/install.sh redirects to the signed file and records the install with the five query values', async () => {
  const deps = withRelease();
  const res = await route(get('/install.sh?v=0.1.0&id=abc&ref=k7f3q2&src=claude-directory&os=linux-x64'), deps);
  assert.equal(res.status, 302);
  assert.equal(res.headers['location'], 'https://blob.test/install.sh?sig=1');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.deepEqual(deps.recorded, [
    { kind: 'install', props: { v: '0.1.0', id: 'abc', ref: 'k7f3q2', src: 'claude-directory', os: 'linux-x64' } },
  ]);
});

for (const channel of ['latest', 'early']) {
  test(`/${channel}.json answers the version file itself and records a check`, async () => {
    const deps = withRelease();
    const res = await route(get(`/${channel}.json?id=abc`), deps);
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'application/json');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.body, deps.blobs.get(`${channel}.json`));
    assert.deepEqual(deps.recorded, [{ kind: 'check', props: { id: 'abc', channel } }]);
  });
}

test('/d/<file> redirects to the signed package and records the download', async () => {
  const deps = withRelease();
  const res = await route(get('/d/sourcelegend-0.1.0.tar.gz'), deps);
  assert.equal(res.status, 302);
  assert.equal(res.headers['location'], 'https://blob.test/sourcelegend-0.1.0.tar.gz?sig=1');
  assert.deepEqual(deps.recorded, [{ kind: 'download', props: { file: 'sourcelegend-0.1.0.tar.gz' } }]);
});

test('an unknown package is 404 and records nothing', async () => {
  const deps = withRelease();
  const res = await route(get('/d/nosuch.tar.gz'), deps);
  assert.equal(res.status, 404);
  assert.deepEqual(deps.recorded, []);
});

test('a missing version file is 404 and records nothing', async () => {
  const deps = fakeDeps();
  const res = await route(get('/latest.json'), deps);
  assert.equal(res.status, 404);
  assert.deepEqual(deps.recorded, []);
});

for (const path of ['/d/..%2Finstall.sh', '/d/a/b', '/d/.hidden', '/d/', `/d/${'a'.repeat(300)}`]) {
  test(`${path.slice(0, 40)} is not a file name: 404 without asking the store`, async (t) => {
    const deps = withRelease();
    const signed = t.mock.method(deps.files, 'signed');
    const res = await route(get(path), deps);
    assert.equal(res.status, 404);
    assert.equal(signed.mock.callCount(), 0);
    assert.deepEqual(deps.recorded, []);
  });
}

test('a request with no query records no query properties', async () => {
  const deps = withRelease();
  await route(get('/install.sh'), deps);
  assert.deepEqual(deps.recorded, [{ kind: 'install', props: {} }]);
});

test('a key outside the contract is not recorded', async () => {
  const deps = withRelease();
  await route(get('/install.sh?x=1&v=0.1.0'), deps);
  assert.deepEqual(deps.recorded, [{ kind: 'install', props: { v: '0.1.0' } }]);
});

test('a value is cut to 64 characters and loses its control characters', async () => {
  const deps = withRelease();
  const long = 'a'.repeat(100);
  await route(get(`/install.sh?id=${long}&os=linux%0A-x64%00%1B%7F`), deps);
  assert.deepEqual(deps.recorded, [{ kind: 'install', props: { id: 'a'.repeat(64), os: 'linux-x64' } }]);
});

test('an event sink that throws does not stop the redirect', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const deps = withRelease();
  deps.events.record = async () => {
    throw new Error('sink down');
  };
  const res = await route(get('/install.sh'), deps);
  assert.equal(res.status, 302);
  assert.equal(error.mock.callCount(), 1);
});

test('an event sink that never answers does not hold the redirect past 3 seconds', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const deps = withRelease();
  deps.events.record = () => new Promise(() => {});
  const started = Date.now();
  const res = await route(get('/d/sourcelegend-0.1.0.tar.gz'), deps);
  assert.equal(res.status, 302);
  assert.ok(Date.now() - started < 3000);
  assert.equal(error.mock.callCount(), 1);
});

test('HEAD answers as GET', async () => {
  const deps = withRelease();
  const head: Req = { ...get('/install.sh'), method: 'HEAD' };
  const res = await route(head, deps);
  assert.equal(res.status, 302);
  assert.equal(res.headers['location'], 'https://blob.test/install.sh?sig=1');
});

test('POST to a recording route is 405', async () => {
  const deps = withRelease();
  const res = await route(post('/install.sh', {}), deps);
  assert.equal(res.status, 405);
  assert.equal(res.headers['allow'], 'GET, HEAD');
  assert.deepEqual(deps.recorded, []);
});

test('an unknown address is 404', async () => {
  const res = await route(get('/nosuch/thing'), withRelease());
  assert.equal(res.status, 404);
});

// Installs, updates and update checks also go to Google Analytics, anonymous (user decision, 2026-12-02): the download
// tells an install (v is the package's version) from an update (v is the version being replaced). Never the installation
// id or the tag.
test('a download whose v is the package version is reported as an install', async () => {
  const deps = withRelease();
  await route(get('/d/sourcelegend-0.1.0.tar.gz?v=0.1.0&id=abc&ref=k7f3q2&src=claude-directory&os=linux-x64'), deps);
  assert.deepEqual(deps.reported, [{ name: 'sourcelegend_install', params: { version: '0.1.0', os: 'linux-x64', store: 'claude-directory' } }]);
});

test('a download from an older version is reported as an update, with the version it replaces', async () => {
  const deps = withRelease();
  await route(get('/d/sourcelegend-0.1.0.tar.gz?v=0.0.9&id=abc&ref=k7f3q2&os=darwin-arm64'), deps);
  assert.deepEqual(deps.reported, [{ name: 'sourcelegend_update', params: { version: '0.1.0', from_version: '0.0.9', os: 'darwin-arm64' } }]);
});

test('a download without v is reported as an install', async () => {
  const deps = withRelease();
  await route(get('/d/sourcelegend-0.1.0.tar.gz'), deps);
  assert.deepEqual(deps.reported, [{ name: 'sourcelegend_install', params: { version: '0.1.0' } }]);
});

test('a download of a file that is not a package is not reported', async () => {
  const deps = withRelease();
  deps.blobs.set('notes.txt', 'x');
  await route(get('/d/notes.txt?v=0.1.0'), deps);
  assert.equal(deps.recorded.length, 1);
  assert.deepEqual(deps.reported, []);
});

test('a check from an installed app is reported with its version and channel; the check inside an install is not', async () => {
  const deps = withRelease();
  await route(get('/early.json?v=0.1.0&id=abc&ref=k7f3q2&os=linux-x64'), deps);
  await route(get('/latest.json?id=abc&os=linux-x64'), deps);
  assert.deepEqual(deps.reported, [{ name: 'sourcelegend_check', params: { version: '0.1.0', os: 'linux-x64', channel: 'early' } }]);
  assert.equal(deps.recorded.length, 2);
});

test('the install script request is not reported', async () => {
  const deps = withRelease();
  await route(get('/install.sh?ref=k7f3q2'), deps);
  assert.deepEqual(deps.reported, []);
});

test('no report carries the installation id or the tag', async () => {
  const deps = withRelease();
  const q = 'id=abc123id&ref=k7f3q2&src=s&os=linux-x64';
  await route(get(`/d/sourcelegend-0.1.0.tar.gz?v=0.1.0&${q}`), deps);
  await route(get(`/d/sourcelegend-0.1.0.tar.gz?v=0.0.1&${q}`), deps);
  await route(get(`/latest.json?v=0.1.0&${q}`), deps);
  assert.equal(deps.reported.length, 3);
  const all = JSON.stringify(deps.reported);
  assert.ok(!all.includes('abc123id') && !all.includes('k7f3q2'), all);
});

test('reported values are cleaned like the recorded ones', async () => {
  const deps = withRelease();
  await route(get(`/latest.json?v=0.1.0%0A&os=${'x'.repeat(100)}`), deps);
  assert.deepEqual(deps.reported, [{ name: 'sourcelegend_check', params: { version: '0.1.0', os: 'x'.repeat(64), channel: 'latest' } }]);
});

test('analytics that throw or never answer do not stop the answer or the record', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  for (const send of [async () => { throw new Error('ga down'); }, () => new Promise<void>(() => {})]) {
    const deps = withRelease();
    deps.analytics.send = send;
    const started = Date.now();
    const res = await route(get('/d/sourcelegend-0.1.0.tar.gz?v=0.1.0'), deps);
    assert.equal(res.status, 302);
    assert.ok(Date.now() - started < 3000);
    assert.equal(deps.recorded.length, 1);
  }
  assert.equal(error.mock.callCount(), 2);
});
