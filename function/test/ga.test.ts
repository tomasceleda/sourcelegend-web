import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measurementProtocol } from '../src/azure/ga.ts';

function fakeFetch(status = 204) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(null, { status });
  }) as typeof globalThis.fetch;
  return { calls, fetch };
}

test('an event is posted to the EU Measurement Protocol endpoint with a fresh random client id each time', async () => {
  const { calls, fetch } = fakeFetch();
  const ga = measurementProtocol('G-QBX396QR4R', 'secret1', fetch);
  await ga.send('sourcelegend_install', { version: '0.1.0', os: 'linux-x64' });
  await ga.send('sourcelegend_install', { version: '0.1.0' });
  assert.equal(calls.length, 2);
  const url = new URL(calls[0].url);
  assert.equal(url.origin + url.pathname, 'https://region1.google-analytics.com/mp/collect');
  assert.equal(url.searchParams.get('measurement_id'), 'G-QBX396QR4R');
  assert.equal(url.searchParams.get('api_secret'), 'secret1');
  assert.equal(calls[0].init.method, 'POST');
  const [a, b] = calls.map((c) => JSON.parse(String(c.init.body)));
  assert.deepEqual(Object.keys(a).sort(), ['client_id', 'events']);
  assert.deepEqual(a.events, [{ name: 'sourcelegend_install', params: { version: '0.1.0', os: 'linux-x64' } }]);
  assert.match(a.client_id, /^\d{1,10}\.\d{1,10}$/);
  assert.notEqual(a.client_id, b.client_id);
});

test('a refused post throws with its status only, never the secret', async () => {
  const { fetch } = fakeFetch(500);
  const ga = measurementProtocol('G-QBX396QR4R', 'secret1', fetch);
  await assert.rejects(ga.send('x', {}), (err: Error) => err.message.includes('500') && !err.message.includes('secret1'));
});
