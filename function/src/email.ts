import { failure } from './deps.ts';
import type { Deps, Op, Row, Table } from './deps.ts';
import { notFound, text } from './http.ts';
import type { Req, Res } from './http.ts';
import { principal } from './identity.ts';
import { homePage } from './pages.ts';
import { noStore, notRegistered, registered } from './register.ts';
import { attachEmail, encodeKey, normalEmail, signIn } from './registrations.ts';
import type { Done } from './registrations.ts';

export const PENDING_DAYS = 30, RESEND_MINUTES = 10;

// t:<token>: what the link does, fixed when it is made. e:<address>:<link>: the latest token asked for that address by that
// link (or by nobody signed in), and when it was mailed; one requester's asking never holds back another's.
interface Entry { email: string; news: boolean; link: string | null; created: string }
interface Latest { token: string; created: string; sentAt: string | null }
type Prepared = { kind: 'recent' } | { kind: 'capped' } | { kind: 'mail'; token: string };

const MAX_BODY = 2048;
const TRIES = 5;
const TOKEN = /^[0-9a-f]{32}$/;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const COUNTER_DAYS = 2;
const SUBJECT = 'Your SourceLegend install line';

const latestKey = (email: string, link: string | null) => `e:${encodeKey(email)}:${link === null ? '-' : encodeKey(link)}`;
const tokenKey = (token: string) => `t:${token}`;
const counterKey = (now: Date) => `c:${now.toISOString().slice(0, 13)}`;

// POST /api/register/email: keeps a pending entry and mails its link. The answer never tells whether the address is registered.
export async function requestEmail(req: Req, deps: Deps): Promise<Res> {
  const { base, support } = deps.config;
  const origin = req.headers['origin'];
  if (origin !== undefined && origin !== base) {
    return noStore(text(403, `This form works only on ${base}. Send it from the home page there.`));
  }
  if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY) return anonymous(deps, 400, 'That form was too long. Type your email address again.');

  const form = new URLSearchParams(req.body);
  const typed = form.get('email') ?? '';
  if (form.get('website')) return sent(deps, typed.trim());
  const email = normalEmail(typed);
  if (!email) return anonymous(deps, 400, "That doesn't look like an email address.");
  const p = principal(req.headers);
  const link = p ? `${p.provider}:${p.id}` : null;

  const failed = () => anonymous(deps, 503, `We couldn't send the mail. Try again in a minute; if it keeps failing, write to ${support}.`);
  let prepared: Prepared;
  try {
    prepared = await prepare(deps, email, form.get('news') === '1', link);
  } catch (err) {
    console.error(`pending entry not saved (${failure(err)})`);
    return failed();
  }
  if (prepared.kind === 'capped') {
    return anonymous(deps, 429, "We can't send mail right now. Try again in an hour, or sign in with one of the buttons.");
  }
  if (prepared.kind === 'mail') {
    try {
      await deps.mail.send(email, SUBJECT, mailBody(base, prepared.token));
    } catch (err) {
      console.error('confirmation mail not sent:', err);
      return failed();
    }
    await markSent(deps, latestKey(email, link), prepared.token);
  }
  return sent(deps, email);
}

// GET /api/confirm?t=<token>: the link in the mail. It works any number of times until it expires.
export async function confirm(req: Req, deps: Deps): Promise<Res> {
  const token = req.query.get('t') ?? '';
  if (!TOKEN.test(token)) return notFound();
  const row = await deps.pending.get(tokenKey(token));
  const entry = row && toEntry(row);
  if (!entry) return notFound();
  if (expired(entry.created, deps.now())) return noStore(homePage(deps, { kind: 'expired' }, 410));

  let done: Done;
  try {
    // A link: the signed-in person who asked; a link whose row is gone falls back to the address alone.
    // attachEmail never makes a row, and its row has an email afterwards, so 'email' labels it right.
    const linked = entry.link ? await attachEmail(deps, entry.link, entry.email, entry.news) : null;
    done = linked
      ? { reg: linked, made: false }
      : await signIn(deps, { provider: 'email', id: entry.email, email: entry.email, name: null }, entry.news);
  } catch (err) {
    return notRegistered(deps, err);
  }
  return registered(req, deps, done, 'email');
}

// Removes tokens and latest-token rows past PENDING_DAYS (or unreadable), and counters older than two days.
export async function sweepPending(deps: Pick<Deps, 'pending' | 'now'>): Promise<number> {
  const { pending } = deps;
  const now = deps.now();
  const gone: string[] = [];
  for (const row of await pending.list('t:')) {
    const entry = toEntry(row);
    if (!entry || expired(entry.created, now)) gone.push(row.key);
  }
  for (const row of await pending.list('e:')) {
    const latest = toLatest(row);
    if (!latest || expired(latest.created, now)) gone.push(row.key);
  }
  for (const row of await pending.list('c:')) {
    const hour = Date.parse(`${row.key.slice('c:'.length)}:00:00Z`);
    if (!(now.getTime() - hour <= COUNTER_DAYS * DAY_MS)) gone.push(row.key);
  }
  let removed = 0;
  for (const key of gone) if (await pending.commit([{ del: key }])) removed++;
  return removed;
}

// For the same address and link: the same token again when news matches too, otherwise a new token; one mail per
// RESEND_MINUTES either way. Every mail takes a place under the hour's cap; a conflict starts over, counted once.
async function prepare(deps: Deps, email: string, news: boolean, link: string | null): Promise<Prepared> {
  const { pending } = deps;
  const key = latestKey(email, link);
  let counted = false;
  for (let i = 0; i < TRIES; i++) {
    const now = deps.now();
    const row = await pending.get(key);
    const latest = row && toLatest(row);
    if (latest?.sentAt && now.getTime() - Date.parse(latest.sentAt) < RESEND_MINUTES * MINUTE_MS) return { kind: 'recent' };
    const tokenRow = latest ? await pending.get(tokenKey(latest.token)) : null;
    const entry = tokenRow && toEntry(tokenRow);
    const same = latest && entry && !expired(entry.created, now) && entry.email === email && entry.news === news && entry.link === link;
    if (!counted) {
      if (!(await countMail(pending, now, deps.config.mailPerHour))) return { kind: 'capped' };
      counted = true;
    }
    if (same) return { kind: 'mail', token: latest.token };

    const token = deps.token();
    const created = now.toISOString();
    const fresh: Latest = { token, created, sentAt: null };
    const made: Entry = { email, news, link, created };
    const ops: Op[] = [
      row ? { set: { key, etag: row.etag, ...fresh } } : { put: { key, ...fresh } },
      { put: { key: tokenKey(token), ...made } },
    ];
    if (await pending.commit(ops)) return { kind: 'mail', token };
  }
  throw new Error(`pending: ${TRIES} writes in a row met a conflict`);
}

// One more mail this hour, or false at the cap. The etag keeps two requests from both taking the last place.
async function countMail(pending: Table, now: Date, cap: number): Promise<boolean> {
  const key = counterKey(now);
  for (let i = 0; i < TRIES; i++) {
    const row = await pending.get(key);
    const count = typeof row?.count === 'number' ? row.count : 0;
    if (count >= cap) return false;
    const op: Op = row ? { set: { key, etag: row.etag, count: count + 1 } } : { put: { key, count: 1 } };
    if (await pending.commit([op])) return true;
  }
  throw new Error(`pending: the mail counter met a conflict ${TRIES} times in a row`);
}

// The mail went out; a failure here only lets the next request mail again sooner, so it is logged, not answered.
async function markSent(deps: Deps, key: string, token: string): Promise<void> {
  try {
    for (let i = 0; i < TRIES; i++) {
      const row = await deps.pending.get(key);
      const latest = row && toLatest(row);
      if (!latest || latest.token !== token) return;
      const op: Op = { set: { key, etag: row.etag, ...latest, sentAt: deps.now().toISOString() } };
      if (await deps.pending.commit([op])) return;
    }
    console.error(`pending: sentAt not saved, ${TRIES} writes in a row met a conflict`);
  } catch (err) {
    console.error(`pending: sentAt not saved (${failure(err)})`);
  }
}

function mailBody(base: string, token: string): string {
  return [
    'Someone asked for a SourceLegend install line for this address.',
    'Open this link to get it:',
    '',
    `${base}/api/confirm?t=${token}`,
    '',
    "If it wasn't you, ignore this mail; nothing happens.",
  ].join('\n');
}

// Stored rows, or null when a field is missing or of the wrong shape (the table drops nulls, so those read as null).
function toEntry(row: Row): Entry | null {
  const { email, news, link, created } = row;
  if (typeof email !== 'string' || typeof created !== 'string') return null;
  return { email, news: news === true, link: typeof link === 'string' ? link : null, created };
}

function toLatest(row: Row): Latest | null {
  const { token, created, sentAt } = row;
  if (typeof token !== 'string' || !TOKEN.test(token) || typeof created !== 'string') return null;
  return { token, created, sentAt: typeof sentAt === 'string' ? sentAt : null };
}

// Also true for a created time that can't be read.
function expired(created: string, now: Date): boolean {
  return !(now.getTime() - Date.parse(created) <= PENDING_DAYS * DAY_MS);
}

function sent(deps: Deps, email: string): Res {
  return noStore(homePage(deps, { kind: 'sent', email }));
}

function anonymous(deps: Deps, status: number, message: string): Res {
  return noStore(homePage(deps, { kind: 'anonymous', message }, status));
}
