import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/router.ts';
import { fakeDeps, get, post } from './fakes.ts';

const PATH = '/.well-known/microsoft-identity-association.json';

for (const path of [PATH, '/.well-known/microsoft-identity-association']) {
  test(`the Microsoft publisher-domain file names the Entra app, as JSON, at ${path}`, async () => {
    const res = await route(get(path), fakeDeps());
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'application/json');
    assert.deepEqual(JSON.parse(String(res.body)), {
      associatedApplications: [{ applicationId: 'a5578f00-e86a-4cbd-9525-5c071473e0ba' }],
    });
  });
}

test('the file answers GET only, and another .well-known name is 404', async () => {
  assert.equal((await route(post(PATH, {}), fakeDeps())).status, 405);
  assert.equal((await route(get('/.well-known/other.json'), fakeDeps())).status, 404);
});
