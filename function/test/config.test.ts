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
    insights: 'InstrumentationKey=00000000-0000-0000-0000-000000000000',
    ga: null,
  });
});

// Google Analytics' Measurement Protocol (user decision, 2026-12-02): on only when its API secret is set.
test('GA_API_SECRET with GA_MEASUREMENT_ID turns the reports to Google Analytics on', () => {
  const config = readConfig({ ...FULL, GA_MEASUREMENT_ID: 'G-QBX396QR4R', GA_API_SECRET: 'secret1' });
  assert.deepEqual(config.ga, { measurementId: 'G-QBX396QR4R', apiSecret: 'secret1' });
  assert.equal(readConfig({ ...FULL, GA_MEASUREMENT_ID: 'G-QBX396QR4R', GA_API_SECRET: ' ' }).ga, null);
});

test('GA_API_SECRET without a valid GA_MEASUREMENT_ID is named', () => {
  for (const id of [undefined, '', 'UA-123', 'G-qbx']) {
    assert.throws(() => readConfig({ ...FULL, GA_MEASUREMENT_ID: id, GA_API_SECRET: 'secret1' }), (err: Error) => err.message.includes('GA_MEASUREMENT_ID') && !err.message.includes('secret1'));
  }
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

test('SITE_BASE must be an https address without a trailing slash, a query or a fragment', () => {
  for (const bad of ['http://site.test', 'https://site.test/', 'https://', 'https://site.test?x', 'https://site.test#y', 'https://site.test/a?x=1', 'https://site.test/a#y']) {
    assert.throws(() => readConfig({ ...FULL, SITE_BASE: bad }), /SITE_BASE/, bad);
  }
  assert.equal(readConfig({ ...FULL, SITE_BASE: 'https://site.test/sub' }).base, 'https://site.test/sub');
});

test('the settings are read trimmed', () => {
  const config = readConfig({ ...FULL, SITE_BASE: ' https://site.test ', APPLICATIONINSIGHTS_CONNECTION_STRING: ' InstrumentationKey=1\n' });
  assert.equal(config.base, 'https://site.test');
  assert.equal(config.insights, 'InstrumentationKey=1');
});

test('PROVIDERS empty or missing means no providers', () => {
  assert.deepEqual(readConfig({ ...FULL, PROVIDERS: '' }).providers, []);
  assert.deepEqual(readConfig({ ...FULL, PROVIDERS: undefined }).providers, []);
});

test('PROVIDERS naming an unknown provider throws, naming it', () => {
  assert.throws(() => readConfig({ ...FULL, PROVIDERS: 'github,twitter' }), (err: Error) => /PROVIDERS/.test(err.message) && /twitter/.test(err.message));
});
