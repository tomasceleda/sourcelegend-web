import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../src/config.ts';

const FULL = {
  SITE_BASE: 'https://site.test',
  SUPPORT_EMAIL: 'support@example.com',
  PROVIDERS: 'github,google,aad',
  STORAGE_ACCOUNT: 'csreleases',
  CONTAINER: 'releases',
  MAIL_ENDPOINT: 'https://cs-mail.europe.communication.azure.com',
  MAIL_SENDER: 'DoNotReply@example.azurecomm.net',
  MAIL_PER_HOUR: '12',
  APPLICATIONINSIGHTS_CONNECTION_STRING: 'InstrumentationKey=00000000-0000-0000-0000-000000000000',
};

const REQUIRED = ['SITE_BASE', 'SUPPORT_EMAIL', 'STORAGE_ACCOUNT', 'CONTAINER', 'MAIL_ENDPOINT', 'MAIL_SENDER', 'APPLICATIONINSIGHTS_CONNECTION_STRING'];

test('a full environment gives the whole configuration', () => {
  assert.deepEqual(readConfig(FULL), {
    base: 'https://site.test',
    support: 'support@example.com',
    providers: ['github', 'google', 'aad'],
    mailPerHour: 12,
    account: 'csreleases',
    container: 'releases',
    mailEndpoint: 'https://cs-mail.europe.communication.azure.com',
    mailSender: 'DoNotReply@example.azurecomm.net',
  });
});

for (const name of REQUIRED) {
  test(`a missing ${name} is named`, () => {
    assert.throws(() => readConfig({ ...FULL, [name]: undefined }), (err: Error) => err.message.includes(name));
    assert.throws(() => readConfig({ ...FULL, [name]: '' }), (err: Error) => err.message.includes(name));
  });
}

test('MAIL_PER_HOUR defaults to 10, and must be a whole number above 0', () => {
  assert.equal(readConfig({ ...FULL, MAIL_PER_HOUR: undefined }).mailPerHour, 10);
  assert.equal(readConfig({ ...FULL, MAIL_PER_HOUR: '' }).mailPerHour, 10);
  for (const bad of ['0', '-1', '2.5', 'ten']) {
    assert.throws(() => readConfig({ ...FULL, MAIL_PER_HOUR: bad }), /MAIL_PER_HOUR/);
  }
});

test('SITE_BASE must be an https address without a trailing slash', () => {
  assert.throws(() => readConfig({ ...FULL, SITE_BASE: 'http://site.test' }), /SITE_BASE/);
  assert.throws(() => readConfig({ ...FULL, SITE_BASE: 'https://site.test/' }), /SITE_BASE/);
  assert.throws(() => readConfig({ ...FULL, SITE_BASE: 'https://' }), /SITE_BASE/);
});

test('PROVIDERS empty or missing means no providers', () => {
  assert.deepEqual(readConfig({ ...FULL, PROVIDERS: '' }).providers, []);
  assert.deepEqual(readConfig({ ...FULL, PROVIDERS: undefined }).providers, []);
});

test('PROVIDERS naming an unknown provider throws, naming it', () => {
  assert.throws(() => readConfig({ ...FULL, PROVIDERS: 'github,twitter' }), (err: Error) => /PROVIDERS/.test(err.message) && /twitter/.test(err.message));
});
