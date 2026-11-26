import type { Provider } from './deps.ts';
import { normalEmail } from './registrations.ts';
import type { Identity } from './registrations.ts';

export interface Principal { provider: Provider; id: string; name: string | null; claims: Map<string, string> }

const HEADER = 'x-ms-client-principal';
const GITHUB_TOKEN = 'x-ms-token-github-access-token';
const MAX_HEADER = 64 * 1024;
const MAX_NAME = 100;
const PROVIDERS: readonly string[] = ['github', 'google', 'aad'] satisfies Provider[];
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

const XML = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/';
const ID_CLAIMS = [`${XML}nameidentifier`, 'sub', 'oid'];
const NAME_CLAIMS = ['name', `${XML}name`];
const EMAIL_CLAIMS = ['email', `${XML}emailaddress`];
const TENANT_CLAIMS = ['tid', 'http://schemas.microsoft.com/identity/claims/tenantid'];
// Microsoft's tenant of personal accounts, whose addresses Microsoft has confirmed.
const CONSUMER_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';

// The signed-in person from App Service Authentication's header (base64 of { auth_typ, claims: [{ typ, val }] }), or null.
export function principal(headers: Record<string, string>): Principal | null {
  const header = headers[HEADER];
  if (!header || header.length > MAX_HEADER || !BASE64.test(header)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const { auth_typ: provider, claims: list } = parsed as { auth_typ?: unknown; claims?: unknown };
  if (typeof provider !== 'string' || !PROVIDERS.includes(provider) || !Array.isArray(list)) return null;

  // A claim named twice keeps its first value.
  const claims = new Map<string, string>();
  for (const claim of list) {
    const { typ, val } = (claim ?? {}) as { typ?: unknown; val?: unknown };
    if (typeof typ === 'string' && typeof val === 'string' && !claims.has(typ)) claims.set(typ, val);
  }
  const id = first(claims, ID_CLAIMS);
  if (!id) return null;
  const name = first(claims, NAME_CLAIMS);
  return { provider: provider as Provider, id, name: name ? [...name].slice(0, MAX_NAME).join('') : null, claims };
}

// The identity to register, with an email only when the provider has verified it.
export async function identityOf(
  p: Principal,
  headers: Record<string, string>,
  githubEmail: (token: string) => Promise<string | null>,
): Promise<Identity> {
  const email = await verifiedEmail(p, headers, githubEmail);
  return { provider: p.provider, id: p.id, email: email === null ? null : normalEmail(email), name: p.name };
}

async function verifiedEmail(
  p: Principal,
  headers: Record<string, string>,
  githubEmail: (token: string) => Promise<string | null>,
): Promise<string | null> {
  const claim = (names: string[]) => first(p.claims, names);
  switch (p.provider) {
    case 'google':
      return claim(['email_verified'])?.toLowerCase() === 'true' ? claim(EMAIL_CLAIMS) : null;
    case 'github': {
      const token = headers[GITHUB_TOKEN];
      if (!token) return null;
      try {
        return await githubEmail(token);
      } catch {
        // A fixed message only: nothing the adapter put in its error, so the token can't reach the log.
        console.error('github email not read: the call to GitHub failed');
        return null;
      }
    }
    case 'aad': {
      const edov = claim(['xms_edov'])?.toLowerCase();
      const personal = claim(TENANT_CLAIMS)?.toLowerCase() === CONSUMER_TENANT;
      return edov === 'true' || edov === '1' || personal ? claim(EMAIL_CLAIMS) : null;
    }
  }
}

function first(claims: Map<string, string>, names: string[]): string | null {
  for (const name of names) {
    const value = claims.get(name);
    if (value) return value;
  }
  return null;
}
