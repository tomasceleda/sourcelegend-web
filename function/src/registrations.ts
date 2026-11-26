import type { Deps, Op, Provider, Row, Table } from './deps.ts';

// email: verified, trimmed, lowercased, or null
export interface Identity { provider: Provider | 'email'; id: string; email: string | null; name: string | null }
export interface Registration {
  tag: string;
  email: string | null;
  name: string | null;
  aliases: string[];
  providers: { provider: string; id: string }[];
  news: boolean;
  newsAt: string | null;
  created: string;
}

type People = Pick<Deps, 'people' | 'now' | 'token'>;
type Found = { reg: Registration; etag: string | undefined };
// found: the registration an index row leads to; dangling: an index row that leads to none, which counts as absent
type Lookup = { found: Found | null; dangling: Row | null };
export type Done = { reg: Registration; made: boolean };

const TRIES = 5;
const TAG_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const TAG_LENGTH = 6;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalEmail(s: string): string | null {
  const email = s.trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

// Table keys can't hold '/', '#', '?' and others, so the text goes in as base64url.
export function encodeKey(s: string): string {
  return Buffer.from(s, 'utf8').toString('base64url');
}

export function newTag(hex: string): string {
  if (!/^[0-9a-f]{32}$/i.test(hex)) throw new Error('newTag: needs 32 hex characters');
  const base = BigInt(TAG_LETTERS.length);
  let n = BigInt(`0x${hex}`);
  let tag = '';
  for (let i = 0; i < TAG_LENGTH; i++) {
    tag += TAG_LETTERS[Number(n % base)];
    n /= base;
  }
  return tag;
}

const tagKey = (tag: string) => `t:${tag}`;
const emailKey = (email: string) => `e:${encodeKey(email)}`;
const identityKey = (provider: string, id: string) => `i:${encodeKey(`${provider}:${id}`)}`;

// Finds a registration by an email or an identity, else makes one; one tag per person.
export async function signIn(deps: People, who: Identity, news: boolean): Promise<Done> {
  for (let i = 0; i < TRIES; i++) {
    const done = await attempt(deps, who, news);
    if (done) return done;
  }
  throw new Error(`people: ${TRIES} writes in a row met a conflict`);
}

// link: '<provider>:<id>'; null: no such row
export async function attachEmail(deps: People, link: string, email: string, news: boolean): Promise<Registration | null> {
  const colon = link.indexOf(':');
  if (colon < 1) return null;
  const provider = link.slice(0, colon) as Provider;
  const id = link.slice(colon + 1);
  if (!(await deps.people.get(identityKey(provider, id)))) return null;
  return (await signIn(deps, { provider, id, email, name: null }, news)).reg;
}

// One pass: the reads, then one commit. null: the commit met a conflict, start over.
async function attempt(deps: People, who: Identity, news: boolean): Promise<Done | null> {
  const { people } = deps;
  const now = deps.now().toISOString();
  const email = who.email?.trim().toLowerCase() || null;
  const id = who.provider === 'email' ? (email ?? who.id) : who.id;
  const ownKey = who.provider === 'email' ? null : identityKey(who.provider, id);
  const emailLookup = email ? await find(people, emailKey(email)) : NOTHING;
  const identityLookup = ownKey ? await find(people, ownKey) : NOTHING;
  const byEmail = emailLookup.found, byIdentity = identityLookup.found;

  if (!byEmail && !byIdentity) {
    const reg: Registration = {
      tag: newTag(deps.token()),
      email,
      name: who.name,
      aliases: [],
      providers: [{ provider: who.provider, id }],
      news,
      newsAt: news ? now : null,
      created: now,
    };
    const ops: Op[] = [{ put: { key: tagKey(reg.tag), ...reg } }];
    if (email) ops.push(pointer(emailKey(email), reg.tag, emailLookup.dangling));
    if (ownKey) ops.push(pointer(ownKey, reg.tag, identityLookup.dangling));
    return (await people.commit(ops)) ? { reg, made: true } : null;
  }

  if (byEmail && byIdentity && byEmail.reg.tag !== byIdentity.reg.tag && byIdentity.reg.email === null) {
    return merge(people, byIdentity, byEmail, who, news, now);
  }

  const found = (byEmail ?? byIdentity)!;
  const reg = structuredClone(found.reg);
  const ops: Op[] = [];
  // An identity another row holds stays with it; the email decides.
  const elsewhere = byIdentity !== null && byIdentity.reg.tag !== reg.tag;
  if (!elsewhere && !reg.providers.some((p) => p.provider === who.provider && p.id === id)) {
    reg.providers.push({ provider: who.provider, id });
    if (ownKey && !byIdentity) ops.push(pointer(ownKey, reg.tag, identityLookup.dangling));
  }
  if (!reg.email && email) {
    reg.email = email;
    ops.push(pointer(emailKey(email), reg.tag, emailLookup.dangling));
  }
  fill(reg, who.name, news, now);
  if (JSON.stringify(reg) === JSON.stringify(found.reg)) return { reg, made: false };
  ops.unshift({ set: { key: tagKey(reg.tag), etag: found.etag, ...reg } });
  return (await people.commit(ops)) ? { reg, made: false } : null;
}

// The older row stays and takes the other's identities, news, tag and aliases; the other's tag points at it.
async function merge(people: Table, byIdentity: Found, byEmail: Found, who: Identity, news: boolean, now: string): Promise<Done | null> {
  const [keep, gone] = byIdentity.reg.created < byEmail.reg.created ? [byIdentity, byEmail] : [byEmail, byIdentity];
  const reg = structuredClone(keep.reg);
  reg.email = byEmail.reg.email;
  for (const p of gone.reg.providers) {
    if (!reg.providers.some((q) => q.provider === p.provider && q.id === p.id)) reg.providers.push(p);
  }
  if (gone.reg.news && !reg.news) {
    reg.news = true;
    reg.newsAt = gone.reg.newsAt;
  }
  reg.aliases.push(gone.reg.tag, ...gone.reg.aliases);
  fill(reg, gone.reg.name ?? who.name, news, now);

  const ops: Op[] = [
    { set: { key: tagKey(reg.tag), etag: keep.etag, ...reg } },
    { set: { key: tagKey(gone.reg.tag), etag: gone.etag, aliasOf: reg.tag } },
  ];
  const pointers = [
    ...(gone.reg.email ? [{ key: emailKey(gone.reg.email), row: { tag: reg.tag } }] : []),
    ...gone.reg.providers
      .filter((p) => p.provider !== 'email')
      .map((p) => ({ key: identityKey(p.provider, p.id), row: { tag: reg.tag } })),
    ...gone.reg.aliases.map((alias) => ({ key: tagKey(alias), row: { aliasOf: reg.tag } })),
  ];
  for (const { key, row } of pointers) {
    const current = await people.get(key);
    ops.push(current ? { set: { key, etag: current.etag, ...row } } : { put: { key, ...row } });
  }
  return (await people.commit(ops)) ? { reg, made: false } : null;
}

function fill(reg: Registration, name: string | null, news: boolean, now: string): void {
  if (!reg.name && name) reg.name = name;
  if (news && !reg.news) {
    reg.news = true;
    reg.newsAt = now;
  }
}

const NOTHING: Lookup = { found: null, dangling: null };

// A new index row, or one replacing a dangling row under the etag read, so that a writer who changed it since wins.
function pointer(key: string, tag: string, dangling: Row | null): Op {
  return dangling ? { set: { key, etag: dangling.etag, tag } } : { put: { key, tag } };
}

// An index row → its registration, through a tag merged away. A row whose registration is gone (removed by hand)
// leads nowhere: it comes back as dangling, to be replaced.
async function find(people: Table, indexKey: string): Promise<Lookup> {
  const index = await people.get(indexKey);
  if (!index) return NOTHING;
  let tag = index.tag;
  for (let hop = 0; hop < TRIES && typeof tag === 'string'; hop++) {
    const row = await people.get(tagKey(tag));
    if (!row) break;
    if (typeof row.aliasOf !== 'string') return { found: { reg: toRegistration(tag, row), etag: row.etag }, dangling: null };
    tag = row.aliasOf;
  }
  return { found: null, dangling: index };
}

// A stored row may lack a field the table dropped (a null, an empty list, a false); a field of the wrong shape
// is refused, so that a later write can't store the loss.
function toRegistration(tag: string, row: Row): Registration {
  const malformed = (field: string): never => {
    throw new Error(`people: the row ${row.key} is malformed (${field})`);
  };
  const absent = (value: unknown) => value === undefined || value === null;
  const text = (field: string): string | null => {
    const value = row[field];
    if (absent(value)) return null;
    return typeof value === 'string' ? value : malformed(field);
  };
  const list = <T>(field: string, valid: (item: unknown) => item is T): T[] => {
    const value = row[field];
    if (absent(value)) return [];
    return Array.isArray(value) && value.every(valid) ? value : malformed(field);
  };
  const isText = (item: unknown): item is string => typeof item === 'string';
  const isProvider = (item: unknown): item is Registration['providers'][number] =>
    typeof item === 'object' && item !== null && isText((item as Row).provider) && isText((item as Row).id);
  if (!absent(row.news) && typeof row.news !== 'boolean') malformed('news');
  return {
    tag,
    email: text('email'),
    name: text('name'),
    aliases: list('aliases', isText),
    providers: list('providers', isProvider),
    news: row.news === true,
    newsAt: text('newsAt'),
    created: text('created') ?? malformed('created'),
  };
}
