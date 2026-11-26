import { record } from './deps.ts';
import type { Deps } from './deps.ts';
import type { Req, Res } from './http.ts';
import { identityOf, principal } from './identity.ts';
import { homePage } from './pages.ts';
import { signIn } from './registrations.ts';
import type { Registration } from './registrations.ts';

const PROVIDER_NAMES: Record<string, string> = { github: 'GitHub', google: 'Google', aad: 'Microsoft' };

// GET /api/register: where a sign-in comes back to. Every answer is personal or passing, so none is cached.
export async function register(req: Req, deps: Deps): Promise<Res> {
  const p = principal(req.headers);
  if (!p) return noStore(homePage(deps, { kind: 'anonymous', message: 'Sign in first.' }, 401));

  const who = await identityOf(p, req.headers, deps.githubEmail);
  let done: Awaited<ReturnType<typeof signIn>>;
  try {
    done = await signIn(deps, who, req.query.get('news') === '1');
  } catch (err) {
    console.error('registration not saved:', err);
    const message = `Registering didn't work just now. Try again in a minute; if it keeps failing, write to ${deps.config.support}.`;
    return noStore(homePage(deps, { kind: 'anonymous', message }, 503));
  }

  const { reg, made } = done;
  // Nothing from the query: the event says which tag was made, and through which provider.
  if (made) await record(deps, 'registered', { ...req, query: new URLSearchParams() }, { ref: reg.tag, provider: p.provider });
  const state = { kind: 'registered', label: label(reg, p.provider), tag: reg.tag, needsEmail: reg.email === null } as const;
  return noStore(homePage(deps, state));
}

// 'jan@example.com', or 'Jan Novák (GitHub)' for a registration with no email.
export function label(reg: Registration, provider: string): string {
  if (reg.email) return reg.email;
  const name = PROVIDER_NAMES[provider] ?? provider;
  return reg.name ? `${reg.name} (${name})` : `your ${name} account`;
}

function noStore(res: Res): Res {
  res.headers['cache-control'] = 'no-store';
  return res;
}
