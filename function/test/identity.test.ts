import { test } from 'node:test';
import assert from 'node:assert/strict';
import { identityOf, principal } from '../src/identity.ts';
import type { Principal } from '../src/identity.ts';

const NAMEID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const NAME = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const EMAILADDRESS = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';
const TENANT = 'http://schemas.microsoft.com/identity/claims/tenantid';
const CONSUMERS = '9188040d-6c67-4c5b-b112-36a304b66dad';

type Claims = Record<string, string>;

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64');
}

function headers(auth_typ: string, claims: Claims, extra: Record<string, string> = {}): Record<string, string> {
  const list = Object.entries(claims).map(([typ, val]) => ({ typ, val }));
  return { 'x-ms-client-principal': encode({ auth_typ, claims: list }), ...extra };
}

const noGithub = async () => {
  throw new Error('githubEmail must not be called');
};

async function emailOf(h: Record<string, string>, githubEmail: (token: string) => Promise<string | null> = noGithub) {
  const p = principal(h);
  assert.ok(p, 'a principal');
  return (await identityOf(p, h, githubEmail)).email;
}

test('a principal from each provider: its id, its name and its claims', () => {
  const github = principal(headers('github', { [NAMEID]: '1234', [NAME]: 'jan-novak' }))!;
  assert.equal(github.provider, 'github');
  assert.equal(github.id, '1234');
  assert.equal(github.name, 'jan-novak');
  assert.equal(github.claims.get(NAMEID), '1234');

  const google = principal(headers('google', { sub: '1098', name: 'Jan Novák', email: 'jan@example.com' }))!;
  assert.deepEqual([google.provider, google.id, google.name], ['google', '1098', 'Jan Novák']);

  const aad = principal(headers('aad', { oid: '00000000-aaaa', name: 'Jan Novák' }))!;
  assert.deepEqual([aad.provider, aad.id, aad.name], ['aad', '00000000-aaaa', 'Jan Novák']);
});

test('the id is nameidentifier, else sub, else oid; the name is name, else the long name claim', () => {
  assert.equal(principal(headers('aad', { oid: 'o', sub: 's', [NAMEID]: 'n' }))!.id, 'n');
  assert.equal(principal(headers('aad', { oid: 'o', sub: 's' }))!.id, 's');
  assert.equal(principal(headers('google', { sub: 's', name: 'short', [NAME]: 'long' }))!.name, 'short');
  assert.equal(principal(headers('google', { sub: 's', [NAME]: 'long' }))!.name, 'long');
  assert.equal(principal(headers('google', { sub: 's' }))!.name, null);
});

test('no id claim is no principal', () => {
  assert.equal(principal(headers('google', { name: 'Jan Novák', email: 'jan@example.com' })), null);
  assert.equal(principal(headers('google', { sub: '' })), null);
});

test('the name is cut to 100 characters', () => {
  const p = principal(headers('google', { sub: 's', name: 'é'.repeat(150) }))!;
  assert.equal(p.name, 'é'.repeat(100));
});

test('a header that is missing, not base64, not JSON, without claims, of another provider or over 64 kB is no principal', () => {
  assert.equal(principal({}), null);
  assert.equal(principal({ 'x-ms-client-principal': 'not base64 at all!' }), null);
  assert.equal(principal({ 'x-ms-client-principal': Buffer.from('{not json').toString('base64') }), null);
  assert.equal(principal({ 'x-ms-client-principal': encode({ auth_typ: 'google' }) }), null);
  assert.equal(principal({ 'x-ms-client-principal': encode({ auth_typ: 'google', claims: 'sub' }) }), null);
  assert.equal(principal({ 'x-ms-client-principal': encode(null) }), null);
  assert.equal(principal(headers('twitter', { sub: '1' })), null);
  assert.equal(principal(headers('google', { sub: '1', name: 'x'.repeat(100 * 1024) })), null);
});

test('google: the email only when email_verified is true, trimmed and lowercased', async () => {
  assert.equal(await emailOf(headers('google', { sub: 's', email: ' Jan@Example.com ', email_verified: 'true' })), 'jan@example.com');
  assert.equal(await emailOf(headers('google', { sub: 's', [EMAILADDRESS]: 'jan@example.com', email_verified: 'true' })), 'jan@example.com');
  assert.equal(await emailOf(headers('google', { sub: 's', email: 'jan@example.com', email_verified: 'false' })), null);
  assert.equal(await emailOf(headers('google', { sub: 's', email: 'jan@example.com' })), null);
  assert.equal(await emailOf(headers('google', { sub: 's', email: 'not an address', email_verified: 'true' })), null);
});

test('google: the identity carries the provider, the id and the name', async () => {
  const h = headers('google', { sub: '1098', name: 'Jan Novák', email: 'jan@example.com', email_verified: 'true' });
  assert.deepEqual(await identityOf(principal(h)!, h, noGithub), {
    provider: 'google',
    id: '1098',
    email: 'jan@example.com',
    name: 'Jan Novák',
  });
});

test("github: the email is GitHub's answer for the sign-in's token, lowercased", async () => {
  const tokens: string[] = [];
  const githubEmail = async (token: string) => {
    tokens.push(token);
    return 'Jan@Example.com';
  };
  const h = headers('github', { [NAMEID]: '1234' }, { 'x-ms-token-github-access-token': 'gho_abc' });
  assert.equal(await emailOf(h, githubEmail), 'jan@example.com');
  assert.deepEqual(tokens, ['gho_abc']);
});

test('github: no token is no email, and GitHub is not asked', async () => {
  assert.equal(await emailOf(headers('github', { [NAMEID]: '1234', email: 'jan@example.com' })), null);
});

test('github: an answer of none, or a failing call, is no email', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const h = headers('github', { [NAMEID]: '1234' }, { 'x-ms-token-github-access-token': 'gho_abc' });
  assert.equal(await emailOf(h, async () => null), null);
  assert.equal(
    await emailOf(h, async () => {
      throw new Error('GitHub answered 502');
    }),
    null,
  );
  assert.equal(error.mock.callCount(), 1);
  assert.deepEqual(error.mock.calls[0]!.arguments, ['github email not read: the call to GitHub failed']);
});

test('aad: the email when xms_edov is true or 1', async () => {
  const other = { tid: '11111111-2222-3333-4444-555555555555' };
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'Jan@Example.com', xms_edov: 'true', ...other })), 'jan@example.com');
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'jan@example.com', xms_edov: '1', ...other })), 'jan@example.com');
});

test('aad: the email under the long emailaddress claim, with the same rule', async () => {
  const tid = '11111111-2222-3333-4444-555555555555';
  assert.equal(await emailOf(headers('aad', { oid: 'o', [EMAILADDRESS]: 'Jan@Example.com', xms_edov: 'true', tid })), 'jan@example.com');
  assert.equal(await emailOf(headers('aad', { oid: 'o', [EMAILADDRESS]: 'jan@example.com', tid: CONSUMERS })), 'jan@example.com');
  assert.equal(await emailOf(headers('aad', { oid: 'o', [EMAILADDRESS]: 'jan@example.com', tid })), null);
});

test('aad: the email of a personal account (the consumer tenant)', async () => {
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'jan@example.com', tid: CONSUMERS })), 'jan@example.com');
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'jan@example.com', [TENANT]: CONSUMERS })), 'jan@example.com');
});

test('aad: another tenant without xms_edov is no email', async () => {
  const tid = '11111111-2222-3333-4444-555555555555';
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'jan@example.com', tid })), null);
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'jan@example.com', tid, xms_edov: 'false' })), null);
  assert.equal(await emailOf(headers('aad', { oid: 'o', email: 'jan@example.com' })), null);
});

test('identityOf takes the principal as it is', async () => {
  const p: Principal = { provider: 'aad', id: 'o', name: null, claims: new Map([['email', 'jan@example.com'], ['xms_edov', '1']]) };
  assert.deepEqual(await identityOf(p, {}, noGithub), { provider: 'aad', id: 'o', email: 'jan@example.com', name: null });
});
