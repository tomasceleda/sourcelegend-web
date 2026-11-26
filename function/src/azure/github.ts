const WAIT_MS = 5000;

// The address GitHub has as primary and verified for this token's user, else null. The token goes in the
// header only; an error names the status, never the token.
export async function githubEmail(token: string): Promise<string | null> {
  const res = await fetch('https://api.github.com/user/emails', {
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'sourcelegend-site' },
    signal: AbortSignal.timeout(WAIT_MS),
  });
  if (!res.ok) throw new Error(`github: /user/emails answered ${res.status}`);
  const emails: unknown = await res.json();
  if (!Array.isArray(emails)) throw new Error('github: /user/emails answered something other than a list');
  const found = emails.find((e) => e?.primary === true && e?.verified === true && typeof e?.email === 'string');
  return found ? found.email : null;
}
