import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { HttpRequest } from '@azure/functions';
import { fakeDeps, memoryTable, serviceError } from './fakes.ts';

// Outside Azure the package says, on import, that it can't register the functions; that is expected here.
const warn = console.warn;
console.warn = () => {};
const { ROOT, answer, buildDeps, sweep } = await import('../src/index.ts');
console.warn = warn;

const ENV = {
  SITE_BASE: 'https://site.test',
  SUPPORT_EMAIL: 'support@example.com',
  PROVIDERS: 'github',
  STORAGE_ACCOUNT: 'csreleases',
  CONTAINER: 'releases',
  MAIL_ENDPOINT: 'https://cs-mail.europe.communication.azure.com',
  MAIL_SENDER: 'DoNotReply@example.azurecomm.net',
  APPLICATIONINSIGHTS_CONNECTION_STRING: 'InstrumentationKey=00000000-0000-0000-0000-000000000000',
};

function request(method: string, url: string, headers: Record<string, string> = {}): HttpRequest {
  return new HttpRequest({ method, url, headers });
}

test('the pages are found next to the entry, from the sources as from dist/', () => {
  assert.ok(existsSync(join(ROOT, 'pages/_frame.html')));
  assert.ok(existsSync(join(ROOT, 'assets/site.css')));
});

test('a request goes through the router, its query and headers read', async () => {
  const deps = fakeDeps();
  deps.blobs.set('latest.json', '{"version":"0.1.0"}');
  const res = await answer(request('GET', 'https://site.test/latest.json?v=0.1.0&id=abc', { 'X-Other': '1' }), () => deps, () => {});
  assert.equal(res.status, 200);
  assert.equal(res.body, '{"version":"0.1.0"}');
  assert.deepEqual(deps.recorded, [{ kind: 'check', props: { v: '0.1.0', id: 'abc', channel: 'latest' } }]);
});

test('HEAD answers without a body', async () => {
  const res = await answer(request('HEAD', 'https://site.test/'), () => fakeDeps(), () => {});
  assert.equal(res.status, 200);
  assert.equal(res.body, undefined);
});

test('an exception is logged and answered with a plain 500', async () => {
  const logged: unknown[][] = [];
  const failing = fakeDeps({ files: { text: () => Promise.reject(new Error('storage down')), signed: async () => null } });
  for (const getDeps of [() => failing, () => buildDeps({})]) {
    const res = await answer(request('GET', 'https://site.test/latest.json'), getDeps, (...args) => logged.push(args));
    assert.equal(res.status, 500);
    assert.equal(res.body, 'Something went wrong. Try again in a few minutes.');
    assert.equal((res.headers as Record<string, string>)['content-type'], 'text/plain; charset=utf-8');
  }
  assert.match(String(logged[0]?.[1]), /storage down/);
  assert.match(String(logged[1]?.[1]), /SITE_BASE/);
});

test("an Azure service's error is logged as its status and code only, never the row it names", async () => {
  const logged: unknown[][] = [];
  const deps = fakeDeps({ pending: { ...memoryTable(), get: (key) => Promise.reject(serviceError(key)) } });
  const res = await answer(request('GET', `https://site.test/api/confirm?t=${'0'.repeat(32)}`), () => deps, (...args) => logged.push(args));
  assert.equal(res.status, 500);
  assert.deepEqual(logged, [['route failed (status 500, code InternalError)']]);
});

test("the sweep's Azure error goes on as its status and code only; another error as it is", async () => {
  const key = 'e:amFuQGV4YW1wbGUuY29t:-';
  const table = memoryTable();
  await table.commit([{ put: { key, token: 'x', created: '2026-01-01T00:00:00.000Z' } }]);
  const now = () => new Date('2026-11-21T10:00:00Z');
  const failing = (err: Error) => ({ pending: { ...table, commit: () => Promise.reject(err) }, now });
  await assert.rejects(sweep(failing(serviceError(key))), (err: Error) => err.message === 'sweep failed (status 500, code InternalError)');
  await assert.rejects(sweep(failing(new Error('boom'))), /boom/);
  assert.equal(await sweep({ pending: table, now }), 1);
});

test('the dependencies are built from the settings, without calling Azure', () => {
  const deps = buildDeps(ENV);
  assert.deepEqual(deps.config, { base: 'https://site.test', support: 'support@example.com', providers: ['github'], mailPerHour: 10 });
  assert.ok(deps.pages.bodies.has('home'));
  assert.match(deps.token(), /^[0-9a-f]{32}$/);
  assert.notEqual(deps.token(), deps.token());
});
